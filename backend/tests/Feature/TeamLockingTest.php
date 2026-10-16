<?php

namespace Tests\Feature;

use App\Enums\TeamInvitationStatus;
use App\Enums\TeamStatus;
use App\Enums\UserRoleScope;
use App\Models\AcademicTerm;
use App\Models\AcademicTermSetting;
use App\Models\AuditLog;
use App\Models\Department;
use App\Models\Faculty;
use App\Models\IncompleteLockRequest;
use App\Models\Role;
use App\Models\SupervisorProfile;
use App\Models\SupervisorRegistration;
use App\Models\Team;
use App\Models\TeamInvitation;
use App\Models\TeamMember;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class TeamLockingTest extends TestCase
{
    use RefreshDatabase;

    protected Faculty $faculty;
    protected Department $department;
    protected AcademicTerm $term;
    protected User $coordinator;
    protected User $admin;
    protected User $supervisorUser1;
    protected SupervisorProfile $supervisorProfile1;
    protected User $supervisorUser2;
    protected SupervisorProfile $supervisorProfile2;

    protected function setUp(): void
    {
        parent::setUp();

        // Seed roles
        $this->seed(\Database\Seeders\RoleSeeder::class);

        $this->faculty = Faculty::create([
            'name'      => 'كلية تكنولوجيا المعلومات',
            'code'      => 'IT',
            'is_active' => true,
        ]);

        $this->department = Department::create([
            'faculty_id' => $this->faculty->id,
            'name'       => 'هندسة البرمجيات',
            'code'       => 'SWE',
            'is_active'  => true,
        ]);

        $this->term = AcademicTerm::create([
            'name'      => 'الفصل الأول 2026/2027',
            'code'      => '2026-FALL',
            'starts_at' => now()->subDays(5),
            'ends_at'   => now()->addMonths(4),
            'is_active' => true,
        ]);

        AcademicTermSetting::create([
            'academic_term_id'          => $this->term->id,
            'team_size'                 => 5,
            'registration_start_date'   => now()->subDays(5),
            'registration_end_date'     => now()->addDays(20),
            'team_formation_start_date' => now()->subDays(2),
            'team_formation_end_date'   => now()->addDays(30),
        ]);

        // Coordinator
        $coordinatorRole = Role::where('name', UserRoleScope::Coordinator->value)->first();
        $this->coordinator = User::create([
            'faculty_id'       => $this->faculty->id,
            'department_id'    => $this->department->id,
            'role_id'          => $coordinatorRole->id,
            'name'             => 'المنسق د. خالد',
            'university_email' => 'coordinator@univ.edu',
            'password'         => 'CoordPass123!',
            'status'           => 'active',
        ]);

        // Admin
        $adminRole = Role::where('name', UserRoleScope::Admin->value)->first();
        $this->admin = User::create([
            'faculty_id'       => $this->faculty->id,
            'role_id'          => $adminRole->id,
            'name'             => 'مدير النظام',
            'university_email' => 'admin@univ.edu',
            'password'         => 'AdminPass123!',
            'status'           => 'active',
        ]);

        // Supervisor 1
        $supervisorRole = Role::where('name', UserRoleScope::Supervisor->value)->first();
        $this->supervisorUser1 = User::create([
            'faculty_id'       => $this->faculty->id,
            'department_id'    => $this->department->id,
            'role_id'          => $supervisorRole->id,
            'name'             => 'د. أحمد',
            'university_email' => 'ahmed@univ.edu',
            'password'         => 'SupPass123!',
            'status'           => 'active',
        ]);
        $this->supervisorProfile1 = SupervisorProfile::create([
            'user_id'                    => $this->supervisorUser1->id,
            'capacity'                   => 10,
            'is_accepting_registrations' => true,
        ]);

        // Supervisor 2
        $this->supervisorUser2 = User::create([
            'faculty_id'       => $this->faculty->id,
            'department_id'    => $this->department->id,
            'role_id'          => $supervisorRole->id,
            'name'             => 'د. سارة',
            'university_email' => 'sara@univ.edu',
            'password'         => 'SupPass123!',
            'status'           => 'active',
        ]);
        $this->supervisorProfile2 = SupervisorProfile::create([
            'user_id'                    => $this->supervisorUser2->id,
            'capacity'                   => 10,
            'is_accepting_registrations' => true,
        ]);
    }

    protected function createStudent(string $name, string $uid): User
    {
        $studentRole = Role::where('name', UserRoleScope::Student->value)->first();

        return User::create([
            'faculty_id'       => $this->faculty->id,
            'department_id'    => $this->department->id,
            'role_id'          => $studentRole->id,
            'name'             => $name,
            'university_email' => strtolower(str_replace(' ', '', $name)) . '@student.edu',
            'university_id'    => $uid,
            'password'         => 'Student123!',
            'status'           => 'active',
        ]);
    }

    public function test_supervisor_can_request_incomplete_lock_for_their_team(): void
    {
        $student = $this->createStudent('سعيد محمد', '20261001');
        SupervisorRegistration::create([
            'student_id'       => $student->id,
            'supervisor_id'    => $this->supervisorProfile1->id,
            'academic_term_id' => $this->term->id,
            'status'           => 'active',
            'registered_at'    => now(),
        ]);

        $team = Team::create([
            'academic_term_id' => $this->term->id,
            'supervisor_id'    => $this->supervisorProfile1->id,
            'leader_id'        => $student->id,
            'name'             => 'فريق سعيد',
            'team_size_limit'  => 5,
            'status'           => TeamStatus::Forming->value,
        ]);
        TeamMember::create(['team_id' => $team->id, 'student_id' => $student->id, 'joined_at' => now()]);

        $response = $this->actingAs($this->supervisorUser1, 'sanctum')
            ->postJson("/api/v1/teams/{$team->id}/request-incomplete-lock", [
                'reason' => 'تعذر إيجاد أعضاء إضافيين قبل نهاية المهلة',
            ]);

        $response->assertStatus(200);
        $this->assertDatabaseHas('incomplete_lock_requests', [
            'team_id'       => $team->id,
            'supervisor_id' => $this->supervisorProfile1->id,
            'requested_by'  => $this->supervisorUser1->id,
            'status'        => 'pending',
        ]);
        $this->assertDatabaseHas('audit_logs', [
            'action'      => 'teams.incomplete_lock_request',
            'entity_type' => 'incomplete_lock_request',
        ]);
    }

    public function test_supervisor_cannot_request_incomplete_lock_for_another_supervisors_team(): void
    {
        $student = $this->createStudent('سعيد محمد', '20261001');
        $team = Team::create([
            'academic_term_id' => $this->term->id,
            'supervisor_id'    => $this->supervisorProfile2->id,
            'leader_id'        => $student->id,
            'name'             => 'فريق سارة',
            'team_size_limit'  => 5,
            'status'           => TeamStatus::Forming->value,
        ]);

        $response = $this->actingAs($this->supervisorUser1, 'sanctum')
            ->postJson("/api/v1/teams/{$team->id}/request-incomplete-lock", [
                'reason' => 'محاولة غير مصرح بها',
            ]);

        $response->assertStatus(422);
    }

    public function test_coordinator_can_view_and_approve_incomplete_lock_request(): void
    {
        $student = $this->createStudent('طارق إبراهيم', '20261002');
        $team = Team::create([
            'academic_term_id' => $this->term->id,
            'supervisor_id'    => $this->supervisorProfile1->id,
            'leader_id'        => $student->id,
            'name'             => 'فريق طارق',
            'team_size_limit'  => 5,
            'status'           => TeamStatus::Forming->value,
        ]);
        TeamMember::create(['team_id' => $team->id, 'student_id' => $student->id, 'joined_at' => now()]);

        $request = IncompleteLockRequest::create([
            'team_id'       => $team->id,
            'supervisor_id' => $this->supervisorProfile1->id,
            'requested_by'  => $this->supervisorUser1->id,
            'reason'        => 'فريق بنصاب 3 طلاب ونرغب بقفله',
            'status'        => 'pending',
        ]);

        // List requests
        $listResponse = $this->actingAs($this->coordinator, 'sanctum')
            ->getJson('/api/v1/coordinator/incomplete-locks');
        $listResponse->assertStatus(200)
            ->assertJsonCount(1, 'data');

        // Approve request
        $approveResponse = $this->actingAs($this->coordinator, 'sanctum')
            ->postJson("/api/v1/coordinator/incomplete-locks/{$request->id}/approve", [
                'notes' => 'موافقة استثنائية وفق توصية المشرف',
            ]);

        $approveResponse->assertStatus(200);
        $team->refresh();
        $this->assertEquals(TeamStatus::Locked->value, $team->status);
        $this->assertNotNull($team->locked_at);

        $request->refresh();
        $this->assertEquals('approved', $request->status);
        $this->assertEquals($this->coordinator->id, $request->reviewed_by);

        $this->assertDatabaseHas('audit_logs', [
            'action'    => 'teams.approve_incomplete_lock',
            'entity_id' => (string) $team->id,
        ]);
    }

    public function test_coordinator_can_reject_incomplete_lock_and_students_remain_forming_br11(): void
    {
        $student = $this->createStudent('رامي كمال', '20261003');
        $team = Team::create([
            'academic_term_id' => $this->term->id,
            'supervisor_id'    => $this->supervisorProfile1->id,
            'leader_id'        => $student->id,
            'name'             => 'فريق رامي',
            'team_size_limit'  => 5,
            'status'           => TeamStatus::Forming->value,
        ]);
        TeamMember::create(['team_id' => $team->id, 'student_id' => $student->id, 'joined_at' => now()]);

        $request = IncompleteLockRequest::create([
            'team_id'       => $team->id,
            'supervisor_id' => $this->supervisorProfile1->id,
            'requested_by'  => $this->supervisorUser1->id,
            'reason'        => 'طلب قفل غير مبرر',
            'status'        => 'pending',
        ]);

        $rejectResponse = $this->actingAs($this->coordinator, 'sanctum')
            ->postJson("/api/v1/coordinator/incomplete-locks/{$request->id}/reject", [
                'notes' => 'مرفوض، يجب ضم عضو إضافي',
            ]);

        $rejectResponse->assertStatus(200);

        // Per BR-11: Team remains forming, no forced timeout or auto distribution
        $team->refresh();
        $this->assertEquals(TeamStatus::Forming->value, $team->status);
        $this->assertNull($team->locked_at);

        $request->refresh();
        $this->assertEquals('rejected', $request->status);

        $this->assertDatabaseHas('audit_logs', [
            'action'    => 'teams.reject_incomplete_lock',
            'entity_id' => (string) $request->id,
        ]);
    }

    public function test_coordinator_and_admin_can_unlock_team_exceptionally(): void
    {
        $student = $this->createStudent('مازن عادل', '20261004');
        $team = Team::create([
            'academic_term_id' => $this->term->id,
            'supervisor_id'    => $this->supervisorProfile1->id,
            'leader_id'        => $student->id,
            'name'             => 'فريق مازن',
            'team_size_limit'  => 5,
            'status'           => TeamStatus::Locked->value,
            'locked_at'        => now(),
        ]);

        // Student cannot unlock
        $this->actingAs($student, 'sanctum')
            ->postJson("/api/v1/coordinator/teams/{$team->id}/unlock")
            ->assertStatus(403);

        // Coordinator can unlock
        $response = $this->actingAs($this->coordinator, 'sanctum')
            ->postJson("/api/v1/coordinator/teams/{$team->id}/unlock", [
                'reason' => 'طلب تعديل تشكيل الفريق بظرف استثنائي',
            ]);

        $response->assertStatus(200);
        $team->refresh();
        $this->assertEquals(TeamStatus::Forming->value, $team->status);
        $this->assertNull($team->locked_at);

        $this->assertDatabaseHas('audit_logs', [
            'action'    => 'teams.unlock',
            'entity_id' => (string) $team->id,
        ]);
    }

    public function test_coordinator_can_bulk_lock_supervisor_teams(): void
    {
        $s1 = $this->createStudent('طالب 1', '20261011');
        $s2 = $this->createStudent('طالب 2', '20261012');

        $t1 = Team::create([
            'academic_term_id' => $this->term->id,
            'supervisor_id'    => $this->supervisorProfile1->id,
            'leader_id'        => $s1->id,
            'team_size_limit'  => 5,
            'status'           => TeamStatus::Forming->value,
        ]);
        TeamMember::create(['team_id' => $t1->id, 'student_id' => $s1->id, 'joined_at' => now()]);

        $t2 = Team::create([
            'academic_term_id' => $this->term->id,
            'supervisor_id'    => $this->supervisorProfile1->id,
            'leader_id'        => $s2->id,
            'team_size_limit'  => 5,
            'status'           => TeamStatus::Forming->value,
        ]);
        TeamMember::create(['team_id' => $t2->id, 'student_id' => $s2->id, 'joined_at' => now()]);

        $response = $this->actingAs($this->coordinator, 'sanctum')
            ->postJson('/api/v1/coordinator/teams/bulk-lock', [
                'supervisor_id' => $this->supervisorProfile1->id,
            ]);

        $response->assertStatus(200);
        $t1->refresh();
        $t2->refresh();
        $this->assertEquals(TeamStatus::Locked->value, $t1->status);
        $this->assertEquals(TeamStatus::Locked->value, $t2->status);

        $this->assertDatabaseHas('audit_logs', [
            'action'    => 'teams.bulk_lock',
            'entity_id' => (string) $t1->id,
        ]);
    }

    public function test_coordinator_can_manually_assign_unassigned_student_enforcing_rules(): void
    {
        $leader = $this->createStudent('قائد الفريق', '20261021');
        $student = $this->createStudent('طالب حر', '20261022');
        $otherStudent = $this->createStudent('طالب مشرف آخر', '20261023');

        SupervisorRegistration::create([
            'student_id'       => $leader->id,
            'supervisor_id'    => $this->supervisorProfile1->id,
            'academic_term_id' => $this->term->id,
            'status'           => 'active',
            'registered_at'    => now(),
        ]);
        SupervisorRegistration::create([
            'student_id'       => $student->id,
            'supervisor_id'    => $this->supervisorProfile1->id,
            'academic_term_id' => $this->term->id,
            'status'           => 'active',
            'registered_at'    => now(),
        ]);
        SupervisorRegistration::create([
            'student_id'       => $otherStudent->id,
            'supervisor_id'    => $this->supervisorProfile2->id,
            'academic_term_id' => $this->term->id,
            'status'           => 'active',
            'registered_at'    => now(),
        ]);

        $team = Team::create([
            'academic_term_id' => $this->term->id,
            'supervisor_id'    => $this->supervisorProfile1->id,
            'leader_id'        => $leader->id,
            'team_size_limit'  => 2,
            'status'           => TeamStatus::Forming->value,
        ]);
        TeamMember::create(['team_id' => $team->id, 'student_id' => $leader->id, 'joined_at' => now()]);

        // Trying to assign student from different supervisor fails (BR-01)
        $this->actingAs($this->coordinator, 'sanctum')
            ->postJson("/api/v1/coordinator/teams/{$team->id}/assign-student", [
                'student_id' => $otherStudent->id,
            ])
            ->assertStatus(422);

        // Assigning student from same supervisor succeeds and auto-locks team since size reaches 2
        $assignResponse = $this->actingAs($this->coordinator, 'sanctum')
            ->postJson("/api/v1/coordinator/teams/{$team->id}/assign-student", [
                'student_id' => $student->id,
            ]);

        $assignResponse->assertStatus(200);
        $team->refresh();
        $this->assertEquals(TeamStatus::Locked->value, $team->status);
        $this->assertDatabaseHas('team_members', [
            'team_id'    => $team->id,
            'student_id' => $student->id,
        ]);

        $this->assertDatabaseHas('audit_logs', [
            'action'    => 'teams.manual_assign',
            'entity_id' => (string) $team->id,
        ]);
    }

    public function test_coordinator_can_transfer_team_to_another_supervisor(): void
    {
        $student = $this->createStudent('طالب منقول', '20261031');
        $reg = SupervisorRegistration::create([
            'student_id'       => $student->id,
            'supervisor_id'    => $this->supervisorProfile1->id,
            'academic_term_id' => $this->term->id,
            'status'           => 'active',
            'registered_at'    => now(),
        ]);

        $team = Team::create([
            'academic_term_id' => $this->term->id,
            'supervisor_id'    => $this->supervisorProfile1->id,
            'leader_id'        => $student->id,
            'team_size_limit'  => 5,
            'status'           => TeamStatus::Forming->value,
        ]);
        TeamMember::create(['team_id' => $team->id, 'student_id' => $student->id, 'joined_at' => now()]);

        $response = $this->actingAs($this->coordinator, 'sanctum')
            ->postJson("/api/v1/coordinator/teams/{$team->id}/transfer", [
                'new_supervisor_id' => $this->supervisorProfile2->id,
                'reason'            => 'نقل الفريق لمشرف بتخصص أكثر ملاءمة',
            ]);

        $response->assertStatus(200);
        $team->refresh();
        $reg->refresh();
        $this->assertEquals($this->supervisorProfile2->id, $team->supervisor_id);
        $this->assertEquals($this->supervisorProfile2->id, $reg->supervisor_id);

        $this->assertDatabaseHas('audit_logs', [
            'action'    => 'teams.transfer',
            'entity_id' => (string) $team->id,
        ]);
    }

    public function test_coordinator_can_view_unassigned_students_grouped_by_supervisor_br11(): void
    {
        $unassigned = $this->createStudent('طالب معلق', '20261041');
        SupervisorRegistration::create([
            'student_id'       => $unassigned->id,
            'supervisor_id'    => $this->supervisorProfile1->id,
            'academic_term_id' => $this->term->id,
            'status'           => 'active',
            'registered_at'    => now(),
        ]);

        $response = $this->actingAs($this->coordinator, 'sanctum')
            ->getJson('/api/v1/coordinator/unassigned-students');

        $response->assertStatus(200)
            ->assertJsonStructure([
                'data' => [
                    '*' => [
                        'supervisor' => ['id', 'name', 'department'],
                        'count',
                        'students' => [
                            '*' => ['id', 'name', 'university_id', 'status_label'],
                        ],
                    ],
                ],
            ]);
    }
}
