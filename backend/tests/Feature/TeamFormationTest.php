<?php

namespace Tests\Feature;

use App\Enums\TeamInvitationStatus;
use App\Enums\TeamStatus;
use App\Enums\UserRoleScope;
use App\Models\AcademicTerm;
use App\Models\AcademicTermSetting;
use App\Models\Department;
use App\Models\Faculty;
use App\Models\Role;
use App\Models\SupervisorProfile;
use App\Models\SupervisorRegistration;
use App\Models\Team;
use App\Models\TeamInvitation;
use App\Models\TeamMember;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class TeamFormationTest extends TestCase
{
    use RefreshDatabase;

    protected User $studentRole;
    protected Faculty $faculty;
    protected Department $department;
    protected AcademicTerm $term;
    protected User $supervisorUser1;
    protected SupervisorProfile $supervisorProfile1;
    protected User $supervisorUser2;
    protected SupervisorProfile $supervisorProfile2;

    protected function setUp(): void
    {
        parent::setUp();

        // Seed roles
        $this->seed(\Database\Seeders\RoleSeeder::class);

        // Academic Structure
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
            'team_size'                 => 3, // Set limit to 3 for clean testing
            'registration_opens_at'     => now()->subDays(5),
            'registration_closes_at'    => now()->addDays(20),
            'team_formation_opens_at'   => now()->subDays(5),
            'team_formation_closes_at'  => now()->addDays(20),
        ]);

        // Supervisor 1
        $supervisorRole = Role::where('name', UserRoleScope::Supervisor->value)->first();
        $this->supervisorUser1 = User::create([
            'role_id'          => $supervisorRole->id,
            'faculty_id'       => $this->faculty->id,
            'department_id'    => $this->department->id,
            'name'             => 'د. أحمد خليل',
            'university_email' => 'supervisor1@iugaza.edu.ps',
            'password'         => 'password123',
            'status'           => 'active',
        ]);
        $this->supervisorProfile1 = SupervisorProfile::create([
            'user_id'                    => $this->supervisorUser1->id,
            'capacity'                   => 10,
            'is_accepting_registrations' => true,
        ]);

        // Supervisor 2
        $this->supervisorUser2 = User::create([
            'role_id'          => $supervisorRole->id,
            'faculty_id'       => $this->faculty->id,
            'department_id'    => $this->department->id,
            'name'             => 'د. رامي النجار',
            'university_email' => 'supervisor2@iugaza.edu.ps',
            'password'         => 'password123',
            'status'           => 'active',
        ]);
        $this->supervisorProfile2 = SupervisorProfile::create([
            'user_id'                    => $this->supervisorUser2->id,
            'capacity'                   => 10,
            'is_accepting_registrations' => true,
        ]);
    }

    protected function createRegisteredStudent(string $email, SupervisorProfile $supervisor): User
    {
        $studentRole = Role::where('name', UserRoleScope::Student->value)->first();
        $student = User::create([
            'role_id'          => $studentRole->id,
            'faculty_id'       => $this->faculty->id,
            'department_id'    => $this->department->id,
            'name'             => 'طالب ' . substr($email, 0, 5),
            'university_email' => $email,
            'university_id'    => '2026' . rand(1000, 9999),
            'password'         => 'password123',
            'status'           => 'active',
        ]);

        SupervisorRegistration::create([
            'student_id'       => $student->id,
            'supervisor_id'    => $supervisor->id,
            'academic_term_id' => $this->term->id,
            'status'           => 'active',
            'registered_at'    => now(),
        ]);

        return $student;
    }

    public function test_student_can_create_a_team_and_becomes_leader_and_member(): void
    {
        $student = $this->createRegisteredStudent('student1@iugaza.edu.ps', $this->supervisorProfile1);

        $response = $this->actingAs($student, 'sanctum')->postJson('/api/v1/teams', [
            'name' => 'فريق الأمل والتميز',
        ]);

        $response->assertStatus(201)
            ->assertJsonPath('data.name', 'فريق الأمل والتميز')
            ->assertJsonPath('data.leader_id', $student->id)
            ->assertJsonPath('data.status', 'forming')
            ->assertJsonPath('data.team_size_limit', 3)
            ->assertJsonPath('data.active_members_count', 1);

        $this->assertDatabaseHas('teams', [
            'name'      => 'فريق الأمل والتميز',
            'leader_id' => $student->id,
            'status'    => 'forming',
        ]);

        $this->assertDatabaseHas('team_members', [
            'student_id' => $student->id,
            'left_at'    => null,
        ]);
    }

    public function test_student_cannot_create_a_team_without_active_supervisor_registration(): void
    {
        $studentRole = Role::where('name', UserRoleScope::Student->value)->first();
        $unregisteredStudent = User::create([
            'role_id'          => $studentRole->id,
            'faculty_id'       => $this->faculty->id,
            'department_id'    => $this->department->id,
            'name'             => 'طالب بلا مشرف',
            'university_email' => 'no_sup@iugaza.edu.ps',
            'university_id'    => '20268888',
            'password'         => 'password123',
            'status'           => 'active',
        ]);

        $response = $this->actingAs($unregisteredStudent, 'sanctum')->postJson('/api/v1/teams', [
            'name' => 'فريق غير صالح',
        ]);

        $response->assertStatus(422)
            ->assertJsonPath('message', 'يجب أن تكون مسجلاً لدى مشرف أكاديمي معتمد قبل البدء بتشكيل فريق.');
    }

    public function test_student_already_in_team_cannot_create_another_team(): void
    {
        $student = $this->createRegisteredStudent('leader@iugaza.edu.ps', $this->supervisorProfile1);

        $this->actingAs($student, 'sanctum')->postJson('/api/v1/teams', ['name' => 'الفريق الأول'])->assertStatus(201);

        // Try creating a second team
        $response = $this->actingAs($student, 'sanctum')->postJson('/api/v1/teams', ['name' => 'الفريق الثاني']);
        $response->assertStatus(422);
    }

    public function test_team_leader_can_invite_student_registered_with_same_supervisor(): void
    {
        $leader = $this->createRegisteredStudent('leader@iugaza.edu.ps', $this->supervisorProfile1);
        $peer   = $this->createRegisteredStudent('peer@iugaza.edu.ps', $this->supervisorProfile1);

        $teamRes = $this->actingAs($leader, 'sanctum')->postJson('/api/v1/teams', ['name' => 'فريق النظم'])->assertStatus(201);
        $teamId  = $teamRes->json('data.id');

        $inviteRes = $this->actingAs($leader, 'sanctum')->postJson("/api/v1/teams/{$teamId}/invitations", [
            'invited_student_id' => $peer->id,
        ]);

        $inviteRes->assertStatus(201)
            ->assertJsonPath('data.invited_student_id', $peer->id)
            ->assertJsonPath('data.status', 'pending');

        $this->assertDatabaseHas('team_invitations', [
            'team_id'            => $teamId,
            'invited_student_id' => $peer->id,
            'status'             => 'pending',
        ]);
    }

    public function test_leader_cannot_invite_student_from_different_supervisor(): void
    {
        $leader = $this->createRegisteredStudent('leader@iugaza.edu.ps', $this->supervisorProfile1);
        $otherStudent = $this->createRegisteredStudent('other@iugaza.edu.ps', $this->supervisorProfile2); // Different supervisor!

        $teamRes = $this->actingAs($leader, 'sanctum')->postJson('/api/v1/teams', ['name' => 'فريق النظم'])->assertStatus(201);
        $teamId  = $teamRes->json('data.id');

        $response = $this->actingAs($leader, 'sanctum')->postJson("/api/v1/teams/{$teamId}/invitations", [
            'invited_student_id' => $otherStudent->id,
        ]);

        $response->assertStatus(422)
            ->assertJsonPath('message', 'لا يمكن دعوة طالب مسجل لدى مشرف آخر. يشترط أن يكون جميع أعضاء الفريق مسجلين لدى المشرف نفسه (BR-01 / FR-12).');
    }

    public function test_student_can_accept_invitation_and_joins_team(): void
    {
        $leader = $this->createRegisteredStudent('leader@iugaza.edu.ps', $this->supervisorProfile1);
        $peer   = $this->createRegisteredStudent('peer@iugaza.edu.ps', $this->supervisorProfile1);

        $teamRes = $this->actingAs($leader, 'sanctum')->postJson('/api/v1/teams', ['name' => 'فريق النظم'])->assertStatus(201);
        $teamId  = $teamRes->json('data.id');

        $inviteRes = $this->actingAs($leader, 'sanctum')->postJson("/api/v1/teams/{$teamId}/invitations", [
            'invited_student_id' => $peer->id,
        ])->assertStatus(201);
        $inviteId = $inviteRes->json('data.id');

        // Peer accepts
        $acceptRes = $this->actingAs($peer, 'sanctum')->postJson("/api/v1/invitations/{$inviteId}/accept");

        $acceptRes->assertStatus(200)
            ->assertJsonPath('message', 'تم قبول الدعوة والانضمام للفريق بنجاح.');

        $this->assertDatabaseHas('team_members', [
            'team_id'    => $teamId,
            'student_id' => $peer->id,
            'left_at'    => null,
        ]);

        $this->assertDatabaseHas('team_invitations', [
            'id'     => $inviteId,
            'status' => 'accepted',
        ]);
    }

    public function test_team_auto_locks_when_reaching_size_limit(): void
    {
        // team_size is set to 3 in setUp()
        $leader = $this->createRegisteredStudent('leader@iugaza.edu.ps', $this->supervisorProfile1);
        $peer1  = $this->createRegisteredStudent('peer1@iugaza.edu.ps', $this->supervisorProfile1);
        $peer2  = $this->createRegisteredStudent('peer2@iugaza.edu.ps', $this->supervisorProfile1);

        $teamRes = $this->actingAs($leader, 'sanctum')->postJson('/api/v1/teams', ['name' => 'فريق الثلاثي'])->assertStatus(201);
        $teamId  = $teamRes->json('data.id');

        // Invite and accept peer1 (members count = 2)
        $inv1 = $this->actingAs($leader, 'sanctum')->postJson("/api/v1/teams/{$teamId}/invitations", ['invited_student_id' => $peer1->id])->assertStatus(201);
        $this->actingAs($peer1, 'sanctum')->postJson("/api/v1/invitations/{$inv1->json('data.id')}/accept")->assertStatus(200);

        $team = Team::find($teamId);
        $this->assertEquals(TeamStatus::Forming->value, $team->status);

        // Invite peer2
        $inv2 = $this->actingAs($leader, 'sanctum')->postJson("/api/v1/teams/{$teamId}/invitations", ['invited_student_id' => $peer2->id])->assertStatus(201);

        // Peer2 accepts -> members count becomes 3 (which equals team_size_limit)
        $this->actingAs($peer2, 'sanctum')->postJson("/api/v1/invitations/{$inv2->json('data.id')}/accept")->assertStatus(200);

        $team->refresh();
        $this->assertEquals(TeamStatus::Locked->value, $team->status, 'Team should automatically lock upon reaching quorum (ADR-012, FR-16)');
        $this->assertNotNull($team->locked_at);
    }

    public function test_student_can_reject_invitation(): void
    {
        $leader = $this->createRegisteredStudent('leader@iugaza.edu.ps', $this->supervisorProfile1);
        $peer   = $this->createRegisteredStudent('peer@iugaza.edu.ps', $this->supervisorProfile1);

        $teamRes = $this->actingAs($leader, 'sanctum')->postJson('/api/v1/teams')->assertStatus(201);
        $teamId  = $teamRes->json('data.id');

        $invRes = $this->actingAs($leader, 'sanctum')->postJson("/api/v1/teams/{$teamId}/invitations", ['invited_student_id' => $peer->id])->assertStatus(201);
        $inviteId = $invRes->json('data.id');

        $response = $this->actingAs($peer, 'sanctum')->postJson("/api/v1/invitations/{$inviteId}/reject");

        $response->assertStatus(200)
            ->assertJsonPath('data.status', 'rejected');

        $this->assertDatabaseHas('team_invitations', [
            'id'     => $inviteId,
            'status' => 'rejected',
        ]);

        $this->assertDatabaseMissing('team_members', [
            'team_id'    => $teamId,
            'student_id' => $peer->id,
        ]);
    }

    public function test_race_condition_concurrency_control_prevents_exceeding_team_size(): void
    {
        // Team limit is 3. Leader is member 1. Only 2 spots left.
        $leader = $this->createRegisteredStudent('leader@iugaza.edu.ps', $this->supervisorProfile1);
        $p1     = $this->createRegisteredStudent('p1@iugaza.edu.ps', $this->supervisorProfile1);
        $p2     = $this->createRegisteredStudent('p2@iugaza.edu.ps', $this->supervisorProfile1);
        $p3     = $this->createRegisteredStudent('p3@iugaza.edu.ps', $this->supervisorProfile1);

        $team = Team::create([
            'academic_term_id' => $this->term->id,
            'supervisor_id'    => $this->supervisorProfile1->id,
            'leader_id'        => $leader->id,
            'team_size_limit'  => 3,
            'status'           => TeamStatus::Forming->value,
        ]);

        TeamMember::create([
            'team_id'    => $team->id,
            'student_id' => $leader->id,
            'joined_at'  => now(),
        ]);

        $inv1 = TeamInvitation::create(['team_id' => $team->id, 'invited_student_id' => $p1->id, 'invited_by' => $leader->id]);
        $inv2 = TeamInvitation::create(['team_id' => $team->id, 'invited_student_id' => $p2->id, 'invited_by' => $leader->id]);
        $inv3 = TeamInvitation::create(['team_id' => $team->id, 'invited_student_id' => $p3->id, 'invited_by' => $leader->id]);

        $teamService = app(\App\Services\TeamService::class);

        // p1 and p2 accept successfully
        $teamService->acceptInvitation($p1, $inv1->id);
        $teamService->acceptInvitation($p2, $inv2->id);

        $team->refresh();
        $this->assertEquals(TeamStatus::Locked->value, $team->status);

        // inv3 should have been automatically cancelled when team locked
        $inv3->refresh();
        $this->assertEquals(TeamInvitationStatus::Cancelled->value, $inv3->status, 'Pending invitation was auto-cancelled when team reached limit');

        // p3 trying to accept throws exception
        $this->expectException(\InvalidArgumentException::class);
        $teamService->acceptInvitation($p3, $inv3->id);
    }

    public function test_leader_can_remove_member_from_forming_team(): void
    {
        $leader = $this->createRegisteredStudent('leader@iugaza.edu.ps', $this->supervisorProfile1);
        $peer   = $this->createRegisteredStudent('peer@iugaza.edu.ps', $this->supervisorProfile1);

        $teamRes = $this->actingAs($leader, 'sanctum')->postJson('/api/v1/teams')->assertStatus(201);
        $teamId  = $teamRes->json('data.id');

        $invRes = $this->actingAs($leader, 'sanctum')->postJson("/api/v1/teams/{$teamId}/invitations", ['invited_student_id' => $peer->id])->assertStatus(201);
        $this->actingAs($peer, 'sanctum')->postJson("/api/v1/invitations/{$invRes->json('data.id')}/accept")->assertStatus(200);

        // Leader removes peer
        $removeRes = $this->actingAs($leader, 'sanctum')->deleteJson("/api/v1/teams/{$teamId}/members/{$peer->id}");
        $removeRes->assertStatus(200)
            ->assertJsonPath('message', 'تم استبعاد العضو من الفريق بنجاح.');

        $this->assertDatabaseHas('team_members', [
            'team_id'    => $teamId,
            'student_id' => $peer->id,
        ]);
        $member = TeamMember::where('team_id', $teamId)->where('student_id', $peer->id)->first();
        $this->assertNotNull($member->left_at);
    }

    public function test_member_can_leave_forming_team(): void
    {
        $leader = $this->createRegisteredStudent('leader@iugaza.edu.ps', $this->supervisorProfile1);
        $peer   = $this->createRegisteredStudent('peer@iugaza.edu.ps', $this->supervisorProfile1);

        $teamRes = $this->actingAs($leader, 'sanctum')->postJson('/api/v1/teams')->assertStatus(201);
        $teamId  = $teamRes->json('data.id');

        $invRes = $this->actingAs($leader, 'sanctum')->postJson("/api/v1/teams/{$teamId}/invitations", ['invited_student_id' => $peer->id])->assertStatus(201);
        $this->actingAs($peer, 'sanctum')->postJson("/api/v1/invitations/{$invRes->json('data.id')}/accept")->assertStatus(200);

        // Peer leaves voluntarily
        $leaveRes = $this->actingAs($peer, 'sanctum')->postJson("/api/v1/teams/{$teamId}/leave");
        $leaveRes->assertStatus(200)
            ->assertJsonPath('message', 'تمت مغادرة الفريق بنجاح.');

        $member = TeamMember::where('team_id', $teamId)->where('student_id', $peer->id)->first();
        $this->assertNotNull($member->left_at);
    }
}
