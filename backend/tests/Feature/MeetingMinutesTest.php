<?php

namespace Tests\Feature;

use App\Enums\MeetingStatus;
use App\Enums\TeamStatus;
use App\Enums\UserRoleScope;
use App\Models\AcademicTerm;
use App\Models\Department;
use App\Models\Faculty;
use App\Models\Meeting;
use App\Models\MeetingMinutes;
use App\Models\Notification;
use App\Models\Role;
use App\Models\SupervisorProfile;
use App\Models\Team;
use App\Models\TeamMember;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Feature tests for Phase 1.2.3: Meeting Minutes Management (FR-29, FR-29a, FR-29b, FR-29c, US-034, US-035, US-036).
 */
class MeetingMinutesTest extends TestCase
{
    use RefreshDatabase;

    protected User $leader;

    protected User $member;

    protected User $otherStudent;

    protected User $supervisorUser;

    protected User $otherSupervisorUser;

    protected SupervisorProfile $supervisorProfile;

    protected SupervisorProfile $otherSupervisorProfile;

    protected Team $team;

    protected Meeting $meeting;

    protected function setUp(): void
    {
        parent::setUp();

        // 1. Roles
        $studentRole = Role::firstOrCreate(['name' => UserRoleScope::Student->value], ['display_name' => 'Student']);
        $supervisorRole = Role::firstOrCreate(['name' => UserRoleScope::Supervisor->value], ['display_name' => 'Supervisor']);

        // 2. Academic Hierarchy
        $faculty = Faculty::create(['name' => 'كلية الهندسة والحاسوب', 'code' => 'ENG', 'is_active' => true]);
        $department = Department::create(['faculty_id' => $faculty->id, 'name' => 'هندسة البرمجيات', 'code' => 'SE', 'is_active' => true]);

        $term = AcademicTerm::create([
            'faculty_id' => $faculty->id,
            'name' => 'خريف 2026',
            'code' => 'FALL2026',
            'starts_at' => Carbon::now()->subMonth(),
            'ends_at' => Carbon::now()->addMonths(4),
            'is_active' => true,
        ]);

        // 3. Supervisor 1
        $this->supervisorUser = User::create([
            'role_id' => $supervisorRole->id,
            'department_id' => $department->id,
            'faculty_id' => $faculty->id,
            'name' => 'د. حسام الدين',
            'university_email' => 'h.eldin@university.edu',
            'password' => bcrypt('Password123!'),
            'status' => 'active',
        ]);
        $this->supervisorProfile = SupervisorProfile::create([
            'user_id' => $this->supervisorUser->id,
            'capacity' => 10,
        ]);

        // 4. Supervisor 2
        $this->otherSupervisorUser = User::create([
            'role_id' => $supervisorRole->id,
            'department_id' => $department->id,
            'faculty_id' => $faculty->id,
            'name' => 'د. سمير كمال',
            'university_email' => 's.kamal@university.edu',
            'password' => bcrypt('Password123!'),
            'status' => 'active',
        ]);
        $this->otherSupervisorProfile = SupervisorProfile::create([
            'user_id' => $this->otherSupervisorUser->id,
            'capacity' => 5,
        ]);

        // 5. Students
        $this->leader = User::create([
            'role_id' => $studentRole->id,
            'department_id' => $department->id,
            'faculty_id' => $faculty->id,
            'name' => 'عمر قائد الفريق',
            'university_email' => 'omar.leader@student.edu',
            'password' => bcrypt('Password123!'),
            'status' => 'active',
        ]);

        $this->member = User::create([
            'role_id' => $studentRole->id,
            'department_id' => $department->id,
            'faculty_id' => $faculty->id,
            'name' => 'سارة عضو الفريق',
            'university_email' => 'sara.member@student.edu',
            'password' => bcrypt('Password123!'),
            'status' => 'active',
        ]);

        $this->otherStudent = User::create([
            'role_id' => $studentRole->id,
            'department_id' => $department->id,
            'faculty_id' => $faculty->id,
            'name' => 'طارق طالب خارجي',
            'university_email' => 'tariq.other@student.edu',
            'password' => bcrypt('Password123!'),
            'status' => 'active',
        ]);

        // 6. Team
        $this->team = Team::create([
            'academic_term_id' => $term->id,
            'supervisor_id' => $this->supervisorProfile->id,
            'leader_id' => $this->leader->id,
            'name' => 'فريق الذكاء الاصطناعي',
            'team_size_limit' => 5,
            'status' => TeamStatus::Locked->value,
            'locked_at' => Carbon::now()->subWeek(),
        ]);

        TeamMember::create([
            'team_id' => $this->team->id,
            'student_id' => $this->leader->id,
            'joined_at' => Carbon::now()->subWeek(),
        ]);

        TeamMember::create([
            'team_id' => $this->team->id,
            'student_id' => $this->member->id,
            'joined_at' => Carbon::now()->subWeek(),
        ]);

        // 7. Meeting
        $this->meeting = Meeting::create([
            'team_id' => $this->team->id,
            'supervisor_id' => $this->supervisorProfile->id,
            'title' => 'اجتماع مناقشة نموذج المتطلبات الأولية',
            'starts_at' => Carbon::now()->subDay()->setHour(10),
            'ends_at' => Carbon::now()->subDay()->setHour(11),
            'status' => MeetingStatus::Completed,
        ]);
    }

    /**
     * FR-29: Team leader only writes meeting minutes after the meeting.
     * FR-29c: Content is text-only.
     * US-034: As a team leader, write meeting minutes to document agreements.
     */
    public function test_team_leader_can_write_meeting_minutes_and_audit_log_is_recorded(): void
    {
        $response = $this->actingAs($this->leader)
            ->postJson("/api/v1/meetings/{$this->meeting->id}/minutes", [
                'content' => 'تم الاتفاق في الاجتماع على اعتماد مكتبة Tailwind وLaravel 12، وتقسيم العمل على 5 مراحل.',
            ]);

        $response->assertStatus(201)
            ->assertJsonPath('data.content', 'تم الاتفاق في الاجتماع على اعتماد مكتبة Tailwind وLaravel 12، وتقسيم العمل على 5 مراحل.')
            ->assertJsonPath('data.author_id', $this->leader->id)
            ->assertJsonPath('data.meeting_id', $this->meeting->id);

        $this->assertDatabaseHas('meeting_minutes', [
            'meeting_id' => $this->meeting->id,
            'author_id' => $this->leader->id,
        ]);

        // FR-29b / FR-40: Check audit log entry
        $this->assertDatabaseHas('audit_logs', [
            'actor_id' => $this->leader->id,
            'action' => 'meeting_minutes_created',
            'entity_type' => 'meeting_minutes',
        ]);

        // Notification sent to supervisor
        $this->assertDatabaseHas('notifications', [
            'user_id' => $this->supervisorUser->id,
            'translation_key' => 'meeting_minutes_published',
        ]);
    }

    /**
     * FR-29: Regular team member (not leader) cannot write meeting minutes.
     */
    public function test_non_leader_team_member_cannot_write_meeting_minutes(): void
    {
        $response = $this->actingAs($this->member)
            ->postJson("/api/v1/meetings/{$this->meeting->id}/minutes", [
                'content' => 'محاولة عضو عادي لكتابة المحضر',
            ]);

        $response->assertStatus(403);
    }

    /**
     * FR-29: Supervisor cannot write meeting minutes (leader writes it).
     */
    public function test_supervisor_cannot_write_meeting_minutes(): void
    {
        $response = $this->actingAs($this->supervisorUser)
            ->postJson("/api/v1/meetings/{$this->meeting->id}/minutes", [
                'content' => 'محاولة مشرف لكتابة المحضر بدلاً عن القائد',
            ]);

        $response->assertStatus(403);
    }

    /**
     * FR-29b: Minutes are editable only by the author, always.
     * Every edit is logged in audit_logs.
     * US-035: Author edits minutes, change is saved and logged in audit log.
     */
    public function test_minutes_author_can_edit_minutes_and_audit_log_records_diff(): void
    {
        $minutes = MeetingMinutes::create([
            'meeting_id' => $this->meeting->id,
            'author_id' => $this->leader->id,
            'content' => 'المحتوى الأصلي الأولي للمحضر.',
        ]);

        $response = $this->actingAs($this->leader)
            ->putJson("/api/v1/meeting-minutes/{$minutes->id}", [
                'content' => 'المحتوى المنقح والمعدل بعد استدراك الملاحظات.',
            ]);

        $response->assertStatus(200)
            ->assertJsonPath('data.content', 'المحتوى المنقح والمعدل بعد استدراك الملاحظات.');

        $this->assertDatabaseHas('meeting_minutes', [
            'id' => $minutes->id,
            'content' => 'المحتوى المنقح والمعدل بعد استدراك الملاحظات.',
        ]);

        // FR-29b: Verify audit log recorded update
        $this->assertDatabaseHas('audit_logs', [
            'actor_id' => $this->leader->id,
            'action' => 'meeting_minutes_updated',
            'entity_type' => 'meeting_minutes',
            'entity_id' => (string) $minutes->id,
        ]);
    }

    /**
     * FR-29b / US-035: Non-author cannot edit meeting minutes.
     */
    public function test_non_author_cannot_edit_meeting_minutes(): void
    {
        $minutes = MeetingMinutes::create([
            'meeting_id' => $this->meeting->id,
            'author_id' => $this->leader->id,
            'content' => 'المحتوى المحمي للكاتب الأصلي.',
        ]);

        // Member tries to edit
        $this->actingAs($this->member)
            ->putJson("/api/v1/meeting-minutes/{$minutes->id}", [
                'content' => 'محاولة تعديل غير مصرح بها',
            ])
            ->assertStatus(403);

        // Supervisor tries to edit content
        $this->actingAs($this->supervisorUser)
            ->putJson("/api/v1/meeting-minutes/{$minutes->id}", [
                'content' => 'محاولة تعديل من المشرف',
            ])
            ->assertStatus(403);
    }

    /**
     * FR-29a / US-036: Supervisor can view the minutes and add notes.
     */
    public function test_supervisor_can_add_note_to_meeting_minutes(): void
    {
        $minutes = MeetingMinutes::create([
            'meeting_id' => $this->meeting->id,
            'author_id' => $this->leader->id,
            'content' => 'محضر بحاجة لملاحظات توجيهية.',
        ]);

        $response = $this->actingAs($this->supervisorUser)
            ->postJson("/api/v1/meeting-minutes/{$minutes->id}/supervisor-note", [
                'supervisor_note' => 'تم الاطلاع، يرجى التركيز في المرحلة القادمة على تصميم واجهة برمجة التطبيقات RESTful بدقة.',
            ]);

        $response->assertStatus(200)
            ->assertJsonPath('data.supervisor_note', 'تم الاطلاع، يرجى التركيز في المرحلة القادمة على تصميم واجهة برمجة التطبيقات RESTful بدقة.');

        $this->assertDatabaseHas('meeting_minutes', [
            'id' => $minutes->id,
            'supervisor_note' => 'تم الاطلاع، يرجى التركيز في المرحلة القادمة على تصميم واجهة برمجة التطبيقات RESTful بدقة.',
        ]);

        // Audit log
        $this->assertDatabaseHas('audit_logs', [
            'actor_id' => $this->supervisorUser->id,
            'action' => 'meeting_minutes_supervisor_note_added',
            'entity_type' => 'meeting_minutes',
        ]);
    }

    /**
     * FR-29a: Unassigned supervisor or student cannot add supervisor note.
     */
    public function test_unassigned_supervisor_or_student_cannot_add_supervisor_note(): void
    {
        $minutes = MeetingMinutes::create([
            'meeting_id' => $this->meeting->id,
            'author_id' => $this->leader->id,
            'content' => 'محضر الاجتماع.',
        ]);

        // Other supervisor
        $this->actingAs($this->otherSupervisorUser)
            ->postJson("/api/v1/meeting-minutes/{$minutes->id}/supervisor-note", [
                'supervisor_note' => 'ملاحظة غير مصرح بها',
            ])
            ->assertStatus(403);

        // Student leader cannot add supervisor note
        $this->actingAs($this->leader)
            ->postJson("/api/v1/meeting-minutes/{$minutes->id}/supervisor-note", [
                'supervisor_note' => 'ملاحظة من طالب',
            ])
            ->assertStatus(403);
    }

    /**
     * Validation: Meeting minutes content cannot be empty.
     */
    public function test_minutes_content_cannot_be_empty(): void
    {
        $this->actingAs($this->leader)
            ->postJson("/api/v1/meetings/{$this->meeting->id}/minutes", [
                'content' => '',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['content']);
    }

    /**
     * Integrity: Cannot create duplicate minutes for same meeting (unique meeting_id).
     */
    public function test_cannot_create_duplicate_minutes_for_same_meeting(): void
    {
        MeetingMinutes::create([
            'meeting_id' => $this->meeting->id,
            'author_id' => $this->leader->id,
            'content' => 'المحضر الأول.',
        ]);

        $this->actingAs($this->leader)
            ->postJson("/api/v1/meetings/{$this->meeting->id}/minutes", [
                'content' => 'محاولة كتابة محضر ثان لنفس الاجتماع',
            ])
            ->assertStatus(403);
    }

    /**
     * Viewing authorization: Team members and supervisor can view minutes.
     */
    public function test_meeting_minutes_view_authorization(): void
    {
        $minutes = MeetingMinutes::create([
            'meeting_id' => $this->meeting->id,
            'author_id' => $this->leader->id,
            'content' => 'محضر متاح للفريق والمشرف.',
        ]);

        // Leader can view
        $this->actingAs($this->leader)
            ->getJson("/api/v1/meetings/{$this->meeting->id}/minutes")
            ->assertStatus(200)
            ->assertJsonPath('data.content', 'محضر متاح للفريق والمشرف.');

        // Member can view
        $this->actingAs($this->member)
            ->getJson("/api/v1/meetings/{$this->meeting->id}/minutes")
            ->assertStatus(200)
            ->assertJsonPath('data.content', 'محضر متاح للفريق والمشرف.');

        // Supervisor can view
        $this->actingAs($this->supervisorUser)
            ->getJson("/api/v1/meetings/{$this->meeting->id}/minutes")
            ->assertStatus(200)
            ->assertJsonPath('data.content', 'محضر متاح للفريق والمشرف.');

        // External student cannot view
        $this->actingAs($this->otherStudent)
            ->getJson("/api/v1/meetings/{$this->meeting->id}/minutes")
            ->assertStatus(403);
    }
}
