<?php

namespace Tests\Feature;

use App\Enums\MeetingStatus;
use App\Enums\TeamStatus;
use App\Enums\UserRoleScope;
use App\Models\AcademicTerm;
use App\Models\Department;
use App\Models\Faculty;
use App\Models\Meeting;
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
 * Feature tests for Phase 1.2.2: Meetings Scheduling & Management (FR-28, FR-28a, FR-28b, FR-28c).
 */
class MeetingManagementTest extends TestCase
{
    use RefreshDatabase;

    protected User $student;

    protected User $leader;

    protected User $otherStudent;

    protected User $supervisorUser;

    protected User $otherSupervisorUser;

    protected User $coordinator;

    protected User $admin;

    protected SupervisorProfile $supervisorProfile;

    protected SupervisorProfile $otherSupervisorProfile;

    protected Team $team;

    protected Team $otherTeam;

    protected function setUp(): void
    {
        parent::setUp();

        // 1. Roles
        $studentRole = Role::firstOrCreate(['name' => UserRoleScope::Student->value], ['display_name' => 'Student']);
        $supervisorRole = Role::firstOrCreate(['name' => UserRoleScope::Supervisor->value], ['display_name' => 'Supervisor']);
        $coordinatorRole = Role::firstOrCreate(['name' => UserRoleScope::Coordinator->value], ['display_name' => 'Coordinator']);
        $adminRole = Role::firstOrCreate(['name' => UserRoleScope::Admin->value], ['display_name' => 'Admin']);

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

        $this->student = User::create([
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

        // 6. Admin and Coordinator
        $this->coordinator = User::create([
            'role_id' => $coordinatorRole->id,
            'department_id' => $department->id,
            'faculty_id' => $faculty->id,
            'name' => 'منسق المشاريع',
            'university_email' => 'coord@university.edu',
            'password' => bcrypt('Password123!'),
            'status' => 'active',
        ]);

        $this->admin = User::create([
            'role_id' => $adminRole->id,
            'department_id' => $department->id,
            'faculty_id' => $faculty->id,
            'name' => 'مدير النظام',
            'university_email' => 'admin@university.edu',
            'password' => bcrypt('Password123!'),
            'status' => 'active',
        ]);

        // 7. Teams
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
            'student_id' => $this->student->id,
            'joined_at' => Carbon::now()->subWeek(),
        ]);

        $this->otherTeam = Team::create([
            'academic_term_id' => $term->id,
            'supervisor_id' => $this->otherSupervisorProfile->id,
            'leader_id' => $this->otherStudent->id,
            'name' => 'فريق الروبوتات',
            'team_size_limit' => 5,
            'status' => TeamStatus::Locked->value,
            'locked_at' => Carbon::now()->subWeek(),
        ]);

        TeamMember::create([
            'team_id' => $this->otherTeam->id,
            'student_id' => $this->otherStudent->id,
            'joined_at' => Carbon::now()->subWeek(),
        ]);
    }

    /**
     * FR-28: Supervisor only can schedule meetings without requiring prior approval.
     * FR-28a: Team receives instant in-platform notification upon scheduling.
     */
    public function test_supervisor_can_schedule_meeting_and_team_is_notified(): void
    {
        $startsAt = Carbon::now()->addDays(2)->setHour(10)->setMinute(0)->setSecond(0);
        $endsAt = (clone $startsAt)->addHours(1);

        $response = $this->actingAs($this->supervisorUser)
            ->postJson('/api/v1/meetings', [
                'team_id' => $this->team->id,
                'title' => 'اجتماع مناقشة المخططات المعمارية',
                'starts_at' => $startsAt->toIso8601String(),
                'ends_at' => $endsAt->toIso8601String(),
                'meeting_url' => 'https://meet.google.com/xyz-abc-def',
            ]);

        $response->assertStatus(201)
            ->assertJsonPath('data.title', 'اجتماع مناقشة المخططات المعمارية')
            ->assertJsonPath('data.status', 'scheduled')
            ->assertJsonPath('data.meeting_url', 'https://meet.google.com/xyz-abc-def')
            ->assertJsonPath('data.team_id', $this->team->id);

        $this->assertDatabaseHas('meetings', [
            'team_id' => $this->team->id,
            'supervisor_id' => $this->supervisorProfile->id,
            'title' => 'اجتماع مناقشة المخططات المعمارية',
            'status' => 'scheduled',
        ]);

        // FR-28a: Verify instant notification sent to team members
        $this->assertDatabaseHas('notifications', [
            'user_id' => $this->leader->id,
            'translation_key' => 'meeting_scheduled',
        ]);

        $this->assertDatabaseHas('notifications', [
            'user_id' => $this->student->id,
            'translation_key' => 'meeting_scheduled',
        ]);

        // External student should NOT receive notification
        $this->assertDatabaseMissing('notifications', [
            'user_id' => $this->otherStudent->id,
            'translation_key' => 'meeting_scheduled',
        ]);
    }

    /**
     * FR-28c: The meeting URL is manual, optional, and never automatically generated.
     */
    public function test_meeting_url_is_optional_and_not_auto_generated(): void
    {
        $startsAt = Carbon::now()->addDays(3)->setHour(14)->setMinute(0);
        $endsAt = (clone $startsAt)->addHours(1);

        $response = $this->actingAs($this->supervisorUser)
            ->postJson('/api/v1/meetings', [
                'team_id' => $this->team->id,
                'title' => 'اجتماع حضوري في المعمل',
                'starts_at' => $startsAt->toIso8601String(),
                'ends_at' => $endsAt->toIso8601String(),
                'meeting_url' => null,
            ]);

        $response->assertStatus(201)
            ->assertJsonPath('data.meeting_url', null);

        $this->assertDatabaseHas('meetings', [
            'title' => 'اجتماع حضوري في المعمل',
            'meeting_url' => null,
        ]);
    }

    /**
     * FR-28: Student cannot schedule meetings.
     */
    public function test_student_cannot_schedule_meeting(): void
    {
        $startsAt = Carbon::now()->addDays(2);
        $endsAt = (clone $startsAt)->addHour();

        $response = $this->actingAs($this->student)
            ->postJson('/api/v1/meetings', [
                'team_id' => $this->team->id,
                'title' => 'محاولة طالب لجدولة اجتماع',
                'starts_at' => $startsAt->toIso8601String(),
                'ends_at' => $endsAt->toIso8601String(),
            ]);

        $response->assertStatus(403);
    }

    /**
     * FR-28: Supervisor cannot schedule meetings for teams they do not supervise.
     */
    public function test_supervisor_cannot_schedule_meeting_for_unsupervised_team(): void
    {
        $startsAt = Carbon::now()->addDays(2);
        $endsAt = (clone $startsAt)->addHour();

        $response = $this->actingAs($this->otherSupervisorUser)
            ->postJson('/api/v1/meetings', [
                'team_id' => $this->team->id, // Supervised by supervisorUser
                'title' => 'محاولة جدولة لفريق مشرف آخر',
                'starts_at' => $startsAt->toIso8601String(),
                'ends_at' => $endsAt->toIso8601String(),
            ]);

        $response->assertStatus(403);
    }

    /**
     * Validation: ends_at must be strictly after starts_at.
     */
    public function test_scheduling_validates_ends_at_after_starts_at(): void
    {
        $startsAt = Carbon::now()->addDays(2)->setHour(12)->setMinute(0);
        $endsAt = Carbon::now()->addDays(2)->setHour(11)->setMinute(0); // Before starts_at

        $response = $this->actingAs($this->supervisorUser)
            ->postJson('/api/v1/meetings', [
                'team_id' => $this->team->id,
                'title' => 'اجتماع بوقت غير صحيح',
                'starts_at' => $startsAt->toIso8601String(),
                'ends_at' => $endsAt->toIso8601String(),
            ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['ends_at']);
    }

    /**
     * FR-28b: Supervisor only can update date/time.
     * FR-28a: Team receives instant in-platform notification upon update.
     */
    public function test_supervisor_can_update_meeting_and_team_is_notified(): void
    {
        $startsAt = Carbon::now()->addDays(2)->setHour(10)->setMinute(0);
        $endsAt = (clone $startsAt)->addHour();

        $meeting = Meeting::create([
            'team_id' => $this->team->id,
            'supervisor_id' => $this->supervisorProfile->id,
            'title' => 'الموعد الأولي',
            'starts_at' => $startsAt,
            'ends_at' => $endsAt,
            'status' => MeetingStatus::Scheduled,
        ]);

        $newStartsAt = Carbon::now()->addDays(3)->setHour(11)->setMinute(0);
        $newEndsAt = (clone $newStartsAt)->addHours(2);

        $response = $this->actingAs($this->supervisorUser)
            ->putJson("/api/v1/meetings/{$meeting->id}", [
                'title' => 'الموعد المعدل والمحدث',
                'starts_at' => $newStartsAt->toIso8601String(),
                'ends_at' => $newEndsAt->toIso8601String(),
                'meeting_url' => 'https://zoom.us/j/123456789',
            ]);

        $response->assertStatus(200)
            ->assertJsonPath('data.title', 'الموعد المعدل والمحدث')
            ->assertJsonPath('data.meeting_url', 'https://zoom.us/j/123456789');

        $this->assertDatabaseHas('meetings', [
            'id' => $meeting->id,
            'title' => 'الموعد المعدل والمحدث',
            'meeting_url' => 'https://zoom.us/j/123456789',
        ]);

        // FR-28a: Notifications for update
        $this->assertDatabaseHas('notifications', [
            'user_id' => $this->student->id,
            'translation_key' => 'meeting_updated',
        ]);
    }

    /**
     * FR-28b: Supervisor only can cancel meeting (sets status = 'cancelled', cancelled_at = now()).
     * FR-28a: Team receives instant in-platform notification upon cancellation.
     */
    public function test_supervisor_can_cancel_meeting_and_team_is_notified(): void
    {
        $startsAt = Carbon::now()->addDays(2)->setHour(10)->setMinute(0);
        $endsAt = (clone $startsAt)->addHour();

        $meeting = Meeting::create([
            'team_id' => $this->team->id,
            'supervisor_id' => $this->supervisorProfile->id,
            'title' => 'اجتماع سيتم إلغاؤه',
            'starts_at' => $startsAt,
            'ends_at' => $endsAt,
            'status' => MeetingStatus::Scheduled,
        ]);

        $response = $this->actingAs($this->supervisorUser)
            ->postJson("/api/v1/meetings/{$meeting->id}/cancel");

        $response->assertStatus(200)
            ->assertJsonPath('data.status', 'cancelled')
            ->assertJsonPath('data.is_cancelled', true);

        $this->assertDatabaseHas('meetings', [
            'id' => $meeting->id,
            'status' => 'cancelled',
        ]);

        $meeting->refresh();
        $this->assertNotNull($meeting->cancelled_at);

        // FR-28a: Cancellation notification
        $this->assertDatabaseHas('notifications', [
            'user_id' => $this->student->id,
            'translation_key' => 'meeting_cancelled',
        ]);
    }

    /**
     * FR-28b: Cannot modify a cancelled meeting.
     */
    public function test_cannot_update_a_cancelled_meeting(): void
    {
        $startsAt = Carbon::now()->addDays(2)->setHour(10)->setMinute(0);
        $endsAt = (clone $startsAt)->addHour();

        $meeting = Meeting::create([
            'team_id' => $this->team->id,
            'supervisor_id' => $this->supervisorProfile->id,
            'title' => 'اجتماع ملغي بالفعل',
            'starts_at' => $startsAt,
            'ends_at' => $endsAt,
            'status' => MeetingStatus::Cancelled,
            'cancelled_at' => Carbon::now(),
        ]);

        $response = $this->actingAs($this->supervisorUser)
            ->putJson("/api/v1/meetings/{$meeting->id}", [
                'title' => 'محاولة تعديل اجتماع ملغي',
            ]);

        $response->assertStatus(403);
    }

    /**
     * FR-28b: Direct database deletion is strictly prohibited.
     */
    public function test_direct_database_deletion_is_prohibited(): void
    {
        $startsAt = Carbon::now()->addDays(2)->setHour(10)->setMinute(0);
        $endsAt = (clone $startsAt)->addHour();

        $meeting = Meeting::create([
            'team_id' => $this->team->id,
            'supervisor_id' => $this->supervisorProfile->id,
            'title' => 'اجتماع محمي من الحذف',
            'starts_at' => $startsAt,
            'ends_at' => $endsAt,
            'status' => MeetingStatus::Scheduled,
        ]);

        $response = $this->actingAs($this->supervisorUser)
            ->deleteJson("/api/v1/meetings/{$meeting->id}");

        $response->assertStatus(403);

        // Verify still exists in database
        $this->assertDatabaseHas('meetings', [
            'id' => $meeting->id,
        ]);
    }

    /**
     * Authorization: Team members and supervisor can view meetings; unrelated users cannot.
     */
    public function test_meeting_view_authorization(): void
    {
        $startsAt = Carbon::now()->addDays(2)->setHour(10)->setMinute(0);
        $endsAt = (clone $startsAt)->addHour();

        $meeting = Meeting::create([
            'team_id' => $this->team->id,
            'supervisor_id' => $this->supervisorProfile->id,
            'title' => 'اجتماع للمعاينة',
            'starts_at' => $startsAt,
            'ends_at' => $endsAt,
            'status' => MeetingStatus::Scheduled,
        ]);

        // Supervisor can view
        $this->actingAs($this->supervisorUser)
            ->getJson("/api/v1/meetings/{$meeting->id}")
            ->assertStatus(200)
            ->assertJsonPath('data.title', 'اجتماع للمعاينة');

        // Team member can view
        $this->actingAs($this->student)
            ->getJson("/api/v1/meetings/{$meeting->id}")
            ->assertStatus(200)
            ->assertJsonPath('data.title', 'اجتماع للمعاينة');

        // Other team's student cannot view
        $this->actingAs($this->otherStudent)
            ->getJson("/api/v1/meetings/{$meeting->id}")
            ->assertStatus(403);

        // Other supervisor cannot view
        $this->actingAs($this->otherSupervisorUser)
            ->getJson("/api/v1/meetings/{$meeting->id}")
            ->assertStatus(403);
    }

    /**
     * List meetings filtered by role and status.
     */
    public function test_meetings_index_filtering(): void
    {
        $upcoming = Meeting::create([
            'team_id' => $this->team->id,
            'supervisor_id' => $this->supervisorProfile->id,
            'title' => 'اجتماع قادم',
            'starts_at' => Carbon::now()->addDays(2),
            'ends_at' => Carbon::now()->addDays(2)->addHour(),
            'status' => MeetingStatus::Scheduled,
        ]);

        $cancelled = Meeting::create([
            'team_id' => $this->team->id,
            'supervisor_id' => $this->supervisorProfile->id,
            'title' => 'اجتماع ملغي سابق',
            'starts_at' => Carbon::now()->subDays(1),
            'ends_at' => Carbon::now()->subDays(1)->addHour(),
            'status' => MeetingStatus::Cancelled,
            'cancelled_at' => Carbon::now()->subDays(1),
        ]);

        // Other team's meeting
        Meeting::create([
            'team_id' => $this->otherTeam->id,
            'supervisor_id' => $this->otherSupervisorProfile->id,
            'title' => 'اجتماع فريق آخر',
            'starts_at' => Carbon::now()->addDays(1),
            'ends_at' => Carbon::now()->addDays(1)->addHour(),
            'status' => MeetingStatus::Scheduled,
        ]);

        // Student lists meetings - only sees their team's meetings
        $studentResponse = $this->actingAs($this->student)
            ->getJson('/api/v1/meetings');

        $studentResponse->assertStatus(200);
        $studentData = $studentResponse->json('data');
        $this->assertCount(2, $studentData);
        $this->assertTrue(collect($studentData)->pluck('id')->contains($upcoming->id));
        $this->assertTrue(collect($studentData)->pluck('id')->contains($cancelled->id));

        // Filter upcoming
        $upcomingResponse = $this->actingAs($this->student)
            ->getJson('/api/v1/meetings?status=upcoming');

        $upcomingResponse->assertStatus(200);
        $upcomingData = $upcomingResponse->json('data');
        $this->assertCount(1, $upcomingData);
        $this->assertEquals($upcoming->id, $upcomingData[0]['id']);
    }
}
