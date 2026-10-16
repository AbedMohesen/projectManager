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
use App\Models\IncompleteLockRequest;
use App\Models\SupervisorProfile;
use App\Models\SupervisorRegistration;
use App\Models\Team;
use App\Models\TeamInvitation;
use App\Models\TeamMember;
use App\Models\User;
use App\Services\AuditLogService;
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

            app(NotificationService::class)->send(
                $invitedStudentId,
                'notifications.team_invitation',
                [
                    'team_name'    => $team->name ?? ('فريق #' . $team->id),
                    'inviter_name' => $leader->name,
                    'team_id'      => $team->id,
                ]
            );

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

            if ($team->leader_id && $team->leader_id !== $student->id) {
                app(NotificationService::class)->send(
                    $team->leader_id,
                    'notifications.team_invitation_accepted',
                    [
                        'student_name' => $student->name,
                        'team_name'    => $team->name ?? ('فريق #' . $team->id),
                    ]
                );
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
            $invitation = TeamInvitation::with('team')
                ->where('id', $invitationId)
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

            if ($invitation->team && $invitation->team->leader_id) {
                app(NotificationService::class)->send(
                    $invitation->team->leader_id,
                    'notifications.team_invitation_rejected',
                    [
                        'student_name' => $student->name,
                        'team_name'    => $invitation->team->name ?? ('فريق #' . $invitation->team->id),
                    ]
                );
            }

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

    /**
     * Supervisor requests incomplete lock for a team (FR-16أ, US-012).
     */
    public function requestIncompleteLock(User $supervisorUser, int $teamId, ?string $reason = null): IncompleteLockRequest
    {
        return DB::transaction(function () use ($supervisorUser, $teamId, $reason) {
            $team = Team::where('id', $teamId)->lockForUpdate()->firstOrFail();

            $profile = SupervisorProfile::where('user_id', $supervisorUser->id)->first();
            if (! $profile || $team->supervisor_id !== $profile->id) {
                throw new InvalidArgumentException('لا يمكنك تقديم طلب قفل لفريق لا تشرف عليه.');
            }

            if ($team->status !== TeamStatus::Forming->value) {
                throw new TeamLockedException('الفريق ليس في مرحلة التشكيل.');
            }

            $existing = IncompleteLockRequest::where('team_id', $team->id)
                ->where('status', 'pending')
                ->first();

            if ($existing) {
                throw new InvalidArgumentException('يوجد طلب قفل معلّق بالفعل لهذا الفريق.');
            }

            $request = IncompleteLockRequest::create([
                'team_id'       => $team->id,
                'supervisor_id' => $profile->id,
                'requested_by'  => $supervisorUser->id,
                'reason'        => $reason,
                'status'        => 'pending',
            ]);

            AuditLogService::log(
                actorId: $supervisorUser->id,
                action: 'teams.incomplete_lock_request',
                entityType: 'incomplete_lock_request',
                entityId: $request->id,
                oldValue: null,
                newValue: ['team_id' => $team->id, 'reason' => $reason]
            );

            return $request->load(['team.members.student', 'supervisor.user', 'requester']);
        });
    }

    /**
     * Coordinator approves incomplete lock request (FR-16أ, US-013, BR-11).
     * Locks the team with fewer members and records in audit log.
     */
    public function approveIncompleteLock(User $coordinator, int $requestId, ?string $notes = null): Team
    {
        return DB::transaction(function () use ($coordinator, $requestId, $notes) {
            $request = IncompleteLockRequest::where('id', $requestId)
                ->lockForUpdate()
                ->firstOrFail();

            if ($request->status !== 'pending') {
                throw new InvalidArgumentException('تمت مراجعة هذا الطلب مسبقاً.');
            }

            $team = Team::where('id', $request->team_id)->lockForUpdate()->firstOrFail();

            $oldStatus = $team->status;

            $team->update([
                'status'    => TeamStatus::Locked->value,
                'locked_at' => now(),
            ]);

            TeamInvitation::where('team_id', $team->id)
                ->where('status', TeamInvitationStatus::Pending->value)
                ->update([
                    'status'       => TeamInvitationStatus::Cancelled->value,
                    'responded_at' => now(),
                ]);

            $request->update([
                'status'      => 'approved',
                'reviewed_by' => $coordinator->id,
                'reviewed_at' => now(),
                'notes'       => $notes,
            ]);

            AuditLogService::log(
                actorId: $coordinator->id,
                action: 'teams.approve_incomplete_lock',
                entityType: 'team',
                entityId: $team->id,
                oldValue: ['status' => $oldStatus],
                newValue: ['status' => TeamStatus::Locked->value, 'notes' => $notes, 'request_id' => $requestId]
            );

            return $team->load(['members.student', 'supervisor.user', 'leader']);
        });
    }

    /**
     * Coordinator rejects incomplete lock request (US-013, US-067, BR-11).
     * The team remains forming without forced timeout or automatic distribution.
     */
    public function rejectIncompleteLock(User $coordinator, int $requestId, ?string $notes = null): IncompleteLockRequest
    {
        return DB::transaction(function () use ($coordinator, $requestId, $notes) {
            $request = IncompleteLockRequest::where('id', $requestId)
                ->lockForUpdate()
                ->firstOrFail();

            if ($request->status !== 'pending') {
                throw new InvalidArgumentException('تمت مراجعة هذا الطلب مسبقاً.');
            }

            $request->update([
                'status'      => 'rejected',
                'reviewed_by' => $coordinator->id,
                'reviewed_at' => now(),
                'notes'       => $notes,
            ]);

            AuditLogService::log(
                actorId: $coordinator->id,
                action: 'teams.reject_incomplete_lock',
                entityType: 'incomplete_lock_request',
                entityId: $request->id,
                oldValue: ['status' => 'pending'],
                newValue: ['status' => 'rejected', 'notes' => $notes]
            );

            return $request->load(['team.members.student', 'supervisor.user', 'requester', 'reviewer']);
        });
    }

    /**
     * Exceptional team unlock by coordinator or admin (FR-17أ, US-017).
     */
    public function unlockTeam(User $actor, int $teamId, ?string $reason = null): Team
    {
        return DB::transaction(function () use ($actor, $teamId, $reason) {
            $team = Team::where('id', $teamId)->lockForUpdate()->firstOrFail();

            if ($team->status !== TeamStatus::Locked->value) {
                throw new InvalidArgumentException('الفريق ليس في حالة قفل ليتم فك قفله.');
            }

            $oldStatus = $team->status;

            $team->update([
                'status'    => TeamStatus::Forming->value,
                'locked_at' => null,
            ]);

            AuditLogService::log(
                actorId: $actor->id,
                action: 'teams.unlock',
                entityType: 'team',
                entityId: $team->id,
                oldValue: ['status' => $oldStatus],
                newValue: ['status' => TeamStatus::Forming->value, 'reason' => $reason]
            );

            return $team->load(['members.student', 'supervisor.user', 'leader']);
        });
    }

    /**
     * Coordinator locks all forming teams of a supervisor in one batch (FR-17ج, US-019).
     */
    public function bulkLockSupervisorTeams(User $coordinator, int $supervisorProfileId): array
    {
        return DB::transaction(function () use ($coordinator, $supervisorProfileId) {
            $teams = Team::where('supervisor_id', $supervisorProfileId)
                ->where('status', TeamStatus::Forming->value)
                ->lockForUpdate()
                ->get();

            $lockedCount = 0;
            $lockedTeamIds = [];

            foreach ($teams as $team) {
                $memberCount = TeamMember::where('team_id', $team->id)->whereNull('left_at')->count();
                if ($memberCount > 0) {
                    $team->update([
                        'status'    => TeamStatus::Locked->value,
                        'locked_at' => now(),
                    ]);

                    TeamInvitation::where('team_id', $team->id)
                        ->where('status', TeamInvitationStatus::Pending->value)
                        ->update([
                            'status'       => TeamInvitationStatus::Cancelled->value,
                            'responded_at' => now(),
                        ]);

                    AuditLogService::log(
                        actorId: $coordinator->id,
                        action: 'teams.bulk_lock',
                        entityType: 'team',
                        entityId: $team->id,
                        oldValue: ['status' => TeamStatus::Forming->value],
                        newValue: ['status' => TeamStatus::Locked->value, 'supervisor_id' => $supervisorProfileId]
                    );

                    $lockedCount++;
                    $lockedTeamIds[] = $team->id;
                }
            }

            return [
                'supervisor_id' => $supervisorProfileId,
                'locked_count'  => $lockedCount,
                'team_ids'      => $lockedTeamIds,
            ];
        });
    }

    /**
     * Coordinator manually assigns an unassigned student to a team (FR-15, US-014).
     * Enforces BR-01 (same supervisor) and team size limit (FR-15أ).
     */
    public function manualAssignStudent(User $coordinator, int $teamId, int $studentId): TeamMember
    {
        return DB::transaction(function () use ($coordinator, $teamId, $studentId) {
            $team = Team::where('id', $teamId)->lockForUpdate()->firstOrFail();

            if ($team->status === TeamStatus::Closed->value) {
                throw new InvalidArgumentException('لا يمكن إضافة عضو إلى فريق مغلق.');
            }

            $activeCount = TeamMember::where('team_id', $team->id)->whereNull('left_at')->lockForUpdate()->count();
            if ($activeCount >= $team->team_size_limit) {
                throw new TeamFullException('اكتمل الحد الأقصى لحجم هذا الفريق.');
            }

            $reg = SupervisorRegistration::where('student_id', $studentId)
                ->where('academic_term_id', $team->academic_term_id)
                ->where('status', 'active')
                ->lockForUpdate()
                ->first();

            if (! $reg || $reg->supervisor_id !== $team->supervisor_id) {
                throw new DifferentSupervisorException('يجب أن يكون الطالب مسجلاً لدى نفس المشرف وفق BR-01.');
            }

            $existing = TeamMember::where('student_id', $studentId)
                ->whereNull('left_at')
                ->lockForUpdate()
                ->first();

            if ($existing) {
                throw new AlreadyInTeamException('الطالب منضم بالفعل إلى فريق نشط.');
            }

            $member = TeamMember::create([
                'team_id'    => $team->id,
                'student_id' => $studentId,
                'joined_at'  => now(),
            ]);

            TeamInvitation::where('invited_student_id', $studentId)
                ->where('status', TeamInvitationStatus::Pending->value)
                ->update([
                    'status'       => TeamInvitationStatus::Cancelled->value,
                    'responded_at' => now(),
                ]);

            if ($team->status === TeamStatus::Forming->value && ($activeCount + 1) >= $team->team_size_limit) {
                $team->update([
                    'status'    => TeamStatus::Locked->value,
                    'locked_at' => now(),
                ]);

                TeamInvitation::where('team_id', $team->id)
                    ->where('status', TeamInvitationStatus::Pending->value)
                    ->update([
                        'status'       => TeamInvitationStatus::Cancelled->value,
                        'responded_at' => now(),
                    ]);
            }

            AuditLogService::log(
                actorId: $coordinator->id,
                action: 'teams.manual_assign',
                entityType: 'team',
                entityId: $team->id,
                oldValue: null,
                newValue: ['student_id' => $studentId, 'assigned_by' => $coordinator->id]
            );

            return $member->load(['student', 'team']);
        });
    }

    /**
     * Coordinator transfers a team to a new supervisor (FR-17, US-018).
     */
    public function transferTeam(User $coordinator, int $teamId, int $newSupervisorProfileId, ?string $reason = null): Team
    {
        return DB::transaction(function () use ($coordinator, $teamId, $newSupervisorProfileId, $reason) {
            $team = Team::where('id', $teamId)->lockForUpdate()->firstOrFail();

            $newSupervisor = SupervisorProfile::with('user')->where('id', $newSupervisorProfileId)->lockForUpdate()->firstOrFail();

            $oldSupervisorId = $team->supervisor_id;
            if ($oldSupervisorId === $newSupervisorProfileId) {
                throw new InvalidArgumentException('الفريق مسجل بالفعل لدى هذا المشرف.');
            }

            $team->update([
                'supervisor_id' => $newSupervisorProfileId,
            ]);

            $activeMemberIds = TeamMember::where('team_id', $team->id)
                ->whereNull('left_at')
                ->pluck('student_id');

            SupervisorRegistration::whereIn('student_id', $activeMemberIds)
                ->where('academic_term_id', $team->academic_term_id)
                ->where('status', 'active')
                ->update([
                    'supervisor_id' => $newSupervisorProfileId,
                ]);

            AuditLogService::log(
                actorId: $coordinator->id,
                action: 'teams.transfer',
                entityType: 'team',
                entityId: $team->id,
                oldValue: ['supervisor_id' => $oldSupervisorId],
                newValue: ['supervisor_id' => $newSupervisorProfileId, 'reason' => $reason]
            );

            return $team->load(['members.student', 'supervisor.user', 'leader']);
        });
    }

    /**
     * Get unassigned students grouped by supervisor (FR-15, US-015, US-016, BR-11).
     */
    public function getUnassignedStudents(?int $termId = null): array
    {
        $term = $termId
            ? AcademicTerm::find($termId)
            : AcademicTerm::where('is_active', true)->first();

        if (! $term) {
            return [];
        }

        $studentsInTeams = TeamMember::whereNull('left_at')->pluck('student_id');

        $registrations = SupervisorRegistration::with(['student.department', 'student.faculty', 'supervisor.user'])
            ->where('academic_term_id', $term->id)
            ->where('status', 'active')
            ->whereNotIn('student_id', $studentsInTeams)
            ->get();

        $grouped = [];
        foreach ($registrations as $reg) {
            $supId = $reg->supervisor_id;
            if (! isset($grouped[$supId])) {
                $grouped[$supId] = [
                    'supervisor' => [
                        'id'         => $reg->supervisor?->id,
                        'name'       => $reg->supervisor?->user?->name,
                        'department' => $reg->supervisor?->user?->department?->name,
                    ],
                    'count'    => 0,
                    'students' => [],
                ];
            }

            $grouped[$supId]['count']++;
            $grouped[$supId]['students'][] = [
                'id'            => $reg->student->id,
                'name'          => $reg->student->name,
                'email'         => $reg->student->email,
                'university_id' => $reg->student->university_id,
                'department'    => $reg->student->department?->name,
                'registered_at' => $reg->registered_at,
                'status'        => 'unassigned',
                'status_label'  => 'معلّق — بلا فريق',
            ];
        }

        return array_values($grouped);
    }

    /**
     * Get incomplete lock requests.
     */
    public function getIncompleteLockRequests(?string $status = null): Collection
    {
        $query = IncompleteLockRequest::with([
            'team.members.student',
            'team.leader',
            'supervisor.user',
            'requester',
            'reviewer',
        ])->orderByDesc('created_at');

        if ($status) {
            $query->where('status', $status);
        }

        return $query->get();
    }

    /**
     * Get all teams for coordinator with filters.
     */
    public function getAllTeamsForCoordinator(?array $filters = null)
    {
        $query = Team::with([
            'supervisor.user',
            'leader',
            'members.student',
            'academicTerm',
            'latestIncompleteLockRequest',
        ])->withCount(['members' => function ($q) {
            $q->whereNull('left_at');
        }]);

        if (! empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        if (! empty($filters['supervisor_id'])) {
            $query->where('supervisor_id', $filters['supervisor_id']);
        }

        if (! empty($filters['term_id'])) {
            $query->where('academic_term_id', $filters['term_id']);
        }

        if (! empty($filters['search'])) {
            $search = $filters['search'];
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhereHas('leader', function ($lq) use ($search) {
                      $lq->where('name', 'like', "%{$search}%");
                  });
            });
        }

        return $query->orderByDesc('created_at')->get();
    }
}
