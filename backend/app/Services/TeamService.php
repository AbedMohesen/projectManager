<?php

namespace App\Services;

use App\Enums\TeamInvitationStatus;
use App\Enums\TeamStatus;
use App\Exceptions\AlreadyInTeamException;
use App\Exceptions\DifferentSupervisorException;
use App\Exceptions\NotRegisteredWithSupervisorException;
use App\Exceptions\NotTeamLeaderException;
use App\Exceptions\TeamFullException;
use App\Exceptions\TeamLockedException;
use App\Models\AcademicTerm;
use App\Models\SupervisorRegistration;
use App\Models\Team;
use App\Models\TeamInvitation;
use App\Models\TeamMember;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

class TeamService
{
    /**
     * Create a new team with the requesting student as the leader (FR-11, US-006).
     * Enforces Row-Level Locking and FCFS within a transaction.
     */
    public function createTeam(User $student, ?string $name = null): Team
    {
        return DB::transaction(function () use ($student, $name) {
            // 1. Verify student has an active registration with a supervisor
            $activeReg = SupervisorRegistration::where('student_id', $student->id)
                ->where('status', 'active')
                ->lockForUpdate()
                ->first();

            if (! $activeReg) {
                throw new NotRegisteredWithSupervisorException();
            }

            // 2. Verify student is not already an active member of any team
            $existingMembership = TeamMember::where('student_id', $student->id)
                ->whereNull('left_at')
                ->lockForUpdate()
                ->first();

            if ($existingMembership) {
                throw new AlreadyInTeamException();
            }

            // 3. Resolve team_size_limit from active academic term settings
            $term = AcademicTerm::with('settings')->findOrFail($activeReg->academic_term_id);
            $teamSizeLimit = $term->settings?->team_size ?? 5;

            // 4. Create the team
            $defaultName = $name ? trim($name) : ('فريق ' . ($student->name ? explode(' ', trim($student->name))[0] : 'المشروع'));

            $team = Team::create([
                'academic_term_id' => $activeReg->academic_term_id,
                'supervisor_id'    => $activeReg->supervisor_id,
                'leader_id'        => $student->id,
                'name'             => $defaultName,
                'team_size_limit'  => $teamSizeLimit,
                'status'           => TeamStatus::Forming->value,
            ]);

            // 5. Add student as the founding team member
            TeamMember::create([
                'team_id'    => $team->id,
                'student_id' => $student->id,
                'joined_at'  => now(),
            ]);

            return $team->load([
                'leader',
                'supervisor.user',
                'academicTerm',
                'members.student',
                'pendingInvitations.invitedStudent',
            ]);
        });
    }

    /**
     * Retrieve the active team for the authenticated student.
     */
    public function getMyTeam(User $student): ?Team
    {
        $activeMembership = TeamMember::where('student_id', $student->id)
            ->whereNull('left_at')
            ->first();

        if (! $activeMembership) {
            return null;
        }

        return Team::with([
            'leader',
            'supervisor.user',
            'academicTerm',
            'members.student',
            'pendingInvitations.invitedStudent',
        ])->find($activeMembership->team_id);
    }

    /**
     * Send an invitation to another student (FR-12, US-007).
     * Enforces:
     * - Only team leader can invite.
     * - Team must be 'forming'.
     * - Team cannot exceed size limit.
     * - Invited student MUST be registered with the SAME supervisor and term (BR-01 / FR-12).
     * - Invited student must not be in a team already.
     * - No duplicate pending invitations.
     */
    public function sendInvitation(User $leader, int $teamId, int $invitedStudentId): TeamInvitation
    {
        return DB::transaction(function () use ($leader, $teamId, $invitedStudentId) {
            $team = Team::where('id', $teamId)->lockForUpdate()->firstOrFail();

            if ($team->leader_id !== $leader->id) {
                throw new NotTeamLeaderException();
            }

            if ($team->status !== TeamStatus::Forming->value) {
                throw new TeamLockedException();
            }

            if ($leader->id === $invitedStudentId) {
                throw new InvalidArgumentException('لا يمكن إرسال دعوة لنفسك.');
            }

            $currentMembersCount = TeamMember::where('team_id', $team->id)
                ->whereNull('left_at')
                ->lockForUpdate()
                ->count();

            if ($currentMembersCount >= $team->team_size_limit) {
                throw new TeamFullException('اكتمل نصاب الفريق بالحد الأقصى.');
            }

            // Check if invited student already belongs to a team
            $targetInTeam = TeamMember::where('student_id', $invitedStudentId)
                ->whereNull('left_at')
                ->lockForUpdate()
                ->exists();

            if ($targetInTeam) {
                throw new AlreadyInTeamException('الطالب المدعو منضم بالفعل إلى فريق آخر.');
            }

            // Check supervisor match (BR-01 / FR-12)
            $targetReg = SupervisorRegistration::where('student_id', $invitedStudentId)
                ->where('academic_term_id', $team->academic_term_id)
                ->where('status', 'active')
                ->first();

            if (! $targetReg || $targetReg->supervisor_id !== $team->supervisor_id) {
                throw new DifferentSupervisorException();
            }

            // Check duplicate pending invitation
            $existingPending = TeamInvitation::where('team_id', $team->id)
                ->where('invited_student_id', $invitedStudentId)
                ->where('status', TeamInvitationStatus::Pending->value)
                ->exists();

            if ($existingPending) {
                throw new InvalidArgumentException('توجد دعوة معلقة بالفعل لهذا الطالب.');
            }

            $invitation = TeamInvitation::create([
                'team_id'            => $team->id,
                'invited_student_id' => $invitedStudentId,
                'invited_by'         => $leader->id,
                'status'             => TeamInvitationStatus::Pending->value,
            ]);

            return $invitation->load(['invitedStudent', 'invitedBy', 'team']);
        });
    }

    /**
     * Accept a team invitation (FR-13, US-008).
     * Enforces:
     * - Row-Level Locking on Team.
     * - Team size limit never exceeded under concurrency.
     * - Auto-lock team when team_size_limit reached (ADR-012, FR-16).
     * - Cancel all other pending invitations for this student.
     */
    public function acceptInvitation(User $student, int $invitationId): TeamMember
    {
        return DB::transaction(function () use ($student, $invitationId) {
            $invitation = TeamInvitation::where('id', $invitationId)
                ->lockForUpdate()
                ->firstOrFail();

            if ($invitation->invited_student_id !== $student->id) {
                throw new InvalidArgumentException('هذه الدعوة ليست موجهة إليك.');
            }

            if ($invitation->status !== TeamInvitationStatus::Pending->value) {
                throw new InvalidArgumentException('هذه الدعوة لم تعد صالحة أو تم الرد عليها مسبقاً.');
            }

            // Check if student already in team
            $existingMembership = TeamMember::where('student_id', $student->id)
                ->whereNull('left_at')
                ->lockForUpdate()
                ->first();

            if ($existingMembership) {
                throw new AlreadyInTeamException('أنت منضم بالفعل إلى فريق نشط.');
            }

            // Lock team for update
            $team = Team::where('id', $invitation->team_id)->lockForUpdate()->firstOrFail();

            if ($team->status !== TeamStatus::Forming->value) {
                throw new TeamLockedException();
            }

            $activeCount = TeamMember::where('team_id', $team->id)
                ->whereNull('left_at')
                ->lockForUpdate()
                ->count();

            if ($activeCount >= $team->team_size_limit) {
                throw new TeamFullException('عذراً، اكتمل نصاب الفريق قبل قبول الدعوة.');
            }

            // Update invitation status
            $invitation->update([
                'status'       => TeamInvitationStatus::Accepted->value,
                'responded_at' => now(),
            ]);

            // Add student as active member
            $member = TeamMember::create([
                'team_id'    => $team->id,
                'student_id' => $student->id,
                'joined_at'  => now(),
            ]);

            // Cancel any other pending invitations for this student
            TeamInvitation::where('invited_student_id', $student->id)
                ->where('id', '!=', $invitation->id)
                ->where('status', TeamInvitationStatus::Pending->value)
                ->update([
                    'status'       => TeamInvitationStatus::Cancelled->value,
                    'responded_at' => now(),
                ]);

            // Auto-lock check (ADR-012, FR-16)
            $newCount = $activeCount + 1;
            if ($newCount >= $team->team_size_limit) {
                $team->update([
                    'status'    => TeamStatus::Locked->value,
                    'locked_at' => now(),
                ]);

                // Cancel all remaining pending invitations for this team
                TeamInvitation::where('team_id', $team->id)
                    ->where('status', TeamInvitationStatus::Pending->value)
                    ->update([
                        'status'       => TeamInvitationStatus::Cancelled->value,
                        'responded_at' => now(),
                    ]);
            }

            return $member->load(['student', 'team']);
        });
    }

    /**
     * Reject a team invitation (FR-13, US-009).
     */
    public function rejectInvitation(User $student, int $invitationId): TeamInvitation
    {
        return DB::transaction(function () use ($student, $invitationId) {
            $invitation = TeamInvitation::where('id', $invitationId)
                ->where('invited_student_id', $student->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($invitation->status !== TeamInvitationStatus::Pending->value) {
                throw new InvalidArgumentException('هذه الدعوة لم تعد معلقة.');
            }

            $invitation->update([
                'status'       => TeamInvitationStatus::Rejected->value,
                'responded_at' => now(),
            ]);

            return $invitation;
        });
    }

    /**
     * Cancel a pending invitation by the team leader.
     */
    public function cancelInvitation(User $leader, int $invitationId): TeamInvitation
    {
        return DB::transaction(function () use ($leader, $invitationId) {
            $invitation = TeamInvitation::with('team')
                ->where('id', $invitationId)
                ->lockForUpdate()
                ->firstOrFail();

            if ($invitation->team->leader_id !== $leader->id) {
                throw new NotTeamLeaderException();
            }

            if ($invitation->status !== TeamInvitationStatus::Pending->value) {
                throw new InvalidArgumentException('هذه الدعوة ليست معلقة.');
            }

            $invitation->update([
                'status'       => TeamInvitationStatus::Cancelled->value,
                'responded_at' => now(),
            ]);

            return $invitation;
        });
    }

    /**
     * Remove a member from the team by the leader (only when team is forming).
     */
    public function removeMember(User $leader, int $teamId, int $memberStudentId): void
    {
        DB::transaction(function () use ($leader, $teamId, $memberStudentId) {
            $team = Team::where('id', $teamId)->lockForUpdate()->firstOrFail();

            if ($team->leader_id !== $leader->id) {
                throw new NotTeamLeaderException();
            }

            if ($team->status !== TeamStatus::Forming->value) {
                throw new TeamLockedException();
            }

            if ($memberStudentId === $leader->id) {
                throw new InvalidArgumentException('لا يمكن لقائد الفريق إزالة نفسه، استخدم خيار مغادرة الفريق.');
            }

            $membership = TeamMember::where('team_id', $team->id)
                ->where('student_id', $memberStudentId)
                ->whereNull('left_at')
                ->lockForUpdate()
                ->firstOrFail();

            $membership->update(['left_at' => now()]);
        });
    }

    /**
     * Member leaves the team (FR-15 / US-010).
     */
    public function leaveTeam(User $student, int $teamId): void
    {
        DB::transaction(function () use ($student, $teamId) {
            $team = Team::where('id', $teamId)->lockForUpdate()->firstOrFail();

            if ($team->status !== TeamStatus::Forming->value) {
                throw new TeamLockedException('لا يمكن مغادرة الفريق بعد اكتمال النصاب وقفل التشكيل.');
            }

            $membership = TeamMember::where('team_id', $team->id)
                ->where('student_id', $student->id)
                ->whereNull('left_at')
                ->lockForUpdate()
                ->firstOrFail();

            $membership->update(['left_at' => now()]);

            // If the student was the leader, reassign leadership or close team if empty
            if ($team->leader_id === $student->id) {
                $nextMember = TeamMember::where('team_id', $team->id)
                    ->whereNull('left_at')
                    ->orderBy('joined_at')
                    ->first();

                if ($nextMember) {
                    $team->update(['leader_id' => $nextMember->student_id]);
                } else {
                    $team->update([
                        'leader_id' => null,
                        'status'    => TeamStatus::Closed->value,
                        'closed_at' => now(),
                    ]);
                }
            }
        });
    }

    /**
     * Get students registered with the same supervisor who do not belong to any active team
     * and do not have an active pending invitation from this team.
     */
    public function getAvailableStudentsForTeam(Team $team): Collection
    {
        // Active team members IDs
        $studentsInTeams = TeamMember::whereNull('left_at')->pluck('student_id');

        // Pending invitations IDs for this team
        $pendingInvitedIds = TeamInvitation::where('team_id', $team->id)
            ->where('status', TeamInvitationStatus::Pending->value)
            ->pluck('invited_student_id');

        // Students with active registration with this supervisor
        $registeredStudentIds = SupervisorRegistration::where('supervisor_id', $team->supervisor_id)
            ->where('academic_term_id', $team->academic_term_id)
            ->where('status', 'active')
            ->whereNotIn('student_id', $studentsInTeams)
            ->whereNotIn('student_id', $pendingInvitedIds)
            ->pluck('student_id');

        return User::whereIn('id', $registeredStudentIds)
            ->with(['faculty', 'department'])
            ->get();
    }
}
