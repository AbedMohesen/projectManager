<?php

namespace Tests\Feature;

use App\Enums\EvaluationType;
use App\Enums\TeamStatus;
use App\Enums\UserRoleScope;
use App\Models\AcademicTerm;
use App\Models\AuditLog;
use App\Models\Department;
use App\Models\Faculty;
use App\Models\Role;
use App\Models\Stage;
use App\Models\StageDeadlineExtension;
use App\Models\StageTemplate;
use App\Models\SupervisorProfile;
use App\Models\SupervisorRegistration;
use App\Models\Team;
use App\Models\TeamMember;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class StageManagementTest extends TestCase
{
    use RefreshDatabase;

    protected User $admin;
    protected User $coordinator;
    protected User $supervisorUser;
    protected SupervisorProfile $supervisorProfile;
    protected User $otherSupervisorUser;
    protected SupervisorProfile $otherSupervisorProfile;
    protected User $student;
    protected Faculty $faculty;
    protected Department $department;
    protected AcademicTerm $term;

    protected function setUp(): void
    {
        parent::setUp();

        // 1. Roles
        $adminRole = Role::firstOrCreate(['name' => UserRoleScope::Admin->value], ['display_name' => 'Admin']);
        $coordRole = Role::firstOrCreate(['name' => UserRoleScope::Coordinator->value], ['display_name' => 'Coordinator']);
        $supRole   = Role::firstOrCreate(['name' => UserRoleScope::Supervisor->value], ['display_name' => 'Supervisor']);
        $studRole  = Role::firstOrCreate(['name' => UserRoleScope::Student->value], ['display_name' => 'Student']);

        // 2. Academic structure
        $this->faculty = Faculty::create(['name' => 'كلية الهندسة', 'code' => 'ENG', 'is_active' => true]);
        $this->department = Department::create([
            'faculty_id' => $this->faculty->id,
            'name'       => 'هندسة البرمجيات',
            'code'       => 'SWE',
            'is_active'  => true,
        ]);

        $this->term = AcademicTerm::create([
            'name'      => 'الفصل الأول 2026/2027',
            'code'      => '2026-FALL',
            'starts_at' => Carbon::now()->subMonths(1),
            'ends_at'   => Carbon::now()->addMonths(4),
            'is_active' => true,
        ]);

        // 3. Users
        $this->admin = User::factory()->create([
            'role_id'          => $adminRole->id,
            'faculty_id'       => $this->faculty->id,
            'department_id'    => $this->department->id,
            'status'           => 'active',
            'university_email' => 'admin@univ.edu',
        ]);

        $this->coordinator = User::factory()->create([
            'role_id'          => $coordRole->id,
            'faculty_id'       => $this->faculty->id,
            'department_id'    => $this->department->id,
            'status'           => 'active',
            'university_email' => 'coord@univ.edu',
        ]);

        $this->supervisorUser = User::factory()->create([
            'role_id'          => $supRole->id,
            'faculty_id'       => $this->faculty->id,
            'department_id'    => $this->department->id,
            'status'           => 'active',
            'university_email' => 'sup1@univ.edu',
        ]);
        $this->supervisorProfile = SupervisorProfile::create([
            'user_id'                   => $this->supervisorUser->id,
            'capacity'                  => 10,
            'is_accepting_registrations'=> true,
        ]);

        $this->otherSupervisorUser = User::factory()->create([
            'role_id'          => $supRole->id,
            'faculty_id'       => $this->faculty->id,
            'department_id'    => $this->department->id,
            'status'           => 'active',
            'university_email' => 'sup2@univ.edu',
        ]);
        $this->otherSupervisorProfile = SupervisorProfile::create([
            'user_id'                   => $this->otherSupervisorUser->id,
            'capacity'                  => 10,
            'is_accepting_registrations'=> true,
        ]);

        $this->student = User::factory()->create([
            'role_id'          => $studRole->id,
            'faculty_id'       => $this->faculty->id,
            'department_id'    => $this->department->id,
            'status'           => 'active',
            'university_email' => 'student1@univ.edu',
        ]);
    }

    /**
     * Test: Coordinator can create a stage template with milestone blueprints (FR-18).
     */
    public function test_coordinator_can_create_stage_template(): void
    {
        $payload = [
            'faculty_id'       => $this->faculty->id,
            'department_id'    => $this->department->id,
            'academic_term_id' => $this->term->id,
            'name'             => 'قالب مشروع التخرج 1 - هندسة برمجيات',
            'evaluation_type'  => 'numeric',
            'is_active'        => true,
            'stages_data'      => [
                [
                    'name'            => 'المرحلة 1: وثيقة المتطلبات',
                    'description'     => 'تسليم وثيقة SRS والمخططات.',
                    'relative_days'   => 30,
                    'weight'          => 30.0,
                    'evaluation_type' => 'numeric',
                ],
                [
                    'name'            => 'المرحلة 2: النموذج الأولي',
                    'description'     => 'تسليم النسخة التجريبية.',
                    'relative_days'   => 60,
                    'weight'          => 70.0,
                    'evaluation_type' => 'numeric',
                ],
            ],
        ];

        $response = $this->actingAs($this->coordinator)
            ->postJson('/api/v1/stage-templates', $payload);

        $response->assertStatus(201)
            ->assertJsonPath('data.name', 'قالب مشروع التخرج 1 - هندسة برمجيات')
            ->assertJsonPath('data.evaluation_type', 'numeric');

        $this->assertDatabaseHas('stage_templates', [
            'name'            => 'قالب مشروع التخرج 1 - هندسة برمجيات',
            'evaluation_type' => 'numeric',
        ]);

        // Audit log verified
        $this->assertDatabaseHas('audit_logs', [
            'action'      => 'stage_templates.create',
            'entity_type' => 'stage_template',
        ]);
    }

    /**
     * Test: Template can be applied to a team to create operational stages.
     */
    public function test_template_can_be_applied_to_a_team(): void
    {
        $template = StageTemplate::create([
            'faculty_id'       => $this->faculty->id,
            'department_id'    => $this->department->id,
            'academic_term_id' => $this->term->id,
            'name'             => 'قالب الاختبار',
            'evaluation_type'  => 'pass_fail',
            'is_active'        => true,
            'stages_data'      => [
                [
                    'name'            => 'مرحلة 1',
                    'description'     => 'وصف مرحلة 1',
                    'relative_days'   => 20,
                    'weight'          => null,
                    'evaluation_type' => 'pass_fail',
                ],
            ],
        ]);

        $team = Team::create([
            'academic_term_id' => $this->term->id,
            'supervisor_id'    => $this->supervisorProfile->id,
            'leader_id'        => $this->student->id,
            'name'             => 'فريق النظم',
            'team_size_limit'  => 3,
            'status'           => TeamStatus::Forming->value,
        ]);

        $response = $this->actingAs($this->coordinator)
            ->postJson("/api/v1/stage-templates/{$template->id}/apply-to-team", [
                'team_id' => $team->id,
            ]);

        $response->assertStatus(200)
            ->assertJsonPath('data.0.name', 'مرحلة 1');

        $this->assertDatabaseHas('stages', [
            'stage_template_id' => $template->id,
            'team_id'           => $team->id,
            'name'              => 'مرحلة 1',
        ]);
    }

    /**
     * Test: Supervisor can customize stages for a forming team, and changes are audited (FR-18, FR-18أ, US-055, US-093).
     */
    public function test_supervisor_can_customize_stages_before_team_lock_and_audit_is_recorded(): void
    {
        $template = StageTemplate::create([
            'faculty_id'       => $this->faculty->id,
            'academic_term_id' => $this->term->id,
            'name'             => 'القالب',
            'evaluation_type'  => 'numeric',
        ]);

        $team = Team::create([
            'academic_term_id' => $this->term->id,
            'supervisor_id'    => $this->supervisorProfile->id,
            'leader_id'        => $this->student->id,
            'name'             => 'فريق الذكاء الاصطناعي',
            'team_size_limit'  => 3,
            'status'           => TeamStatus::Forming->value, // Forming
        ]);

        $stage = Stage::create([
            'stage_template_id' => $template->id,
            'team_id'           => $team->id,
            'name'              => 'المرحلة المبدئية',
            'due_at'            => Carbon::now()->addDays(20),
            'weight'            => 25.0,
            'evaluation_type'   => 'numeric',
            'is_locked'         => false,
        ]);

        $newDue = Carbon::now()->addDays(25)->toISOString();

        $response = $this->actingAs($this->supervisorUser)
            ->putJson("/api/v1/stages/{$stage->id}", [
                'name'        => 'المرحلة المبدئية المحدثة',
                'description' => 'تحديث مخصص من المشرف لفرقه',
                'weight'      => 30.0,
                'due_at'      => $newDue,
            ]);

        $response->assertStatus(200)
            ->assertJsonPath('data.name', 'المرحلة المبدئية المحدثة')
            ->assertJsonPath('data.weight', '30.00');

        $this->assertDatabaseHas('stages', [
            'id'     => $stage->id,
            'name'   => 'المرحلة المبدئية المحدثة',
            'weight' => 30.0,
        ]);

        // Audit Log must be created per FR-18أ
        $this->assertDatabaseHas('audit_logs', [
            'actor_id'    => $this->supervisorUser->id,
            'action'      => 'stages.update',
            'entity_type' => 'stage',
            'entity_id'   => $stage->id,
        ]);
    }

    /**
     * Test: Supervisor CANNOT customize stages after team is locked (FR-18ب, US-093).
     */
    public function test_supervisor_cannot_customize_stages_after_team_is_locked_enforcing_fr18b(): void
    {
        $template = StageTemplate::create([
            'faculty_id'       => $this->faculty->id,
            'academic_term_id' => $this->term->id,
            'name'             => 'القالب',
            'evaluation_type'  => 'numeric',
        ]);

        // Team is LOCKED
        $team = Team::create([
            'academic_term_id' => $this->term->id,
            'supervisor_id'    => $this->supervisorProfile->id,
            'leader_id'        => $this->student->id,
            'name'             => 'فريق مقفل',
            'team_size_limit'  => 3,
            'status'           => TeamStatus::Locked->value,
            'locked_at'        => now(),
        ]);

        $stage = Stage::create([
            'stage_template_id' => $template->id,
            'team_id'           => $team->id,
            'name'              => 'المرحلة 1',
            'due_at'            => Carbon::now()->addDays(20),
            'weight'            => 25.0,
            'evaluation_type'   => 'numeric',
        ]);

        $response = $this->actingAs($this->supervisorUser)
            ->putJson("/api/v1/stages/{$stage->id}", [
                'name' => 'محاولة تعديل مرفوضة',
            ]);

        // Assert 422 with FR-18ب message
        $response->assertStatus(422)
            ->assertJsonFragment([
                'message' => 'لا يمكن للمشرف تعديل مراحل الفريق بعد قفله إلا بموافقة المنسق وفق FR-18ب.',
            ]);
    }

    /**
     * Test: Coordinator CAN customize stages even when team is locked (FR-18ب).
     */
    public function test_coordinator_can_customize_stages_when_team_is_locked(): void
    {
        $template = StageTemplate::create([
            'faculty_id'       => $this->faculty->id,
            'academic_term_id' => $this->term->id,
            'name'             => 'القالب',
            'evaluation_type'  => 'numeric',
        ]);

        $team = Team::create([
            'academic_term_id' => $this->term->id,
            'supervisor_id'    => $this->supervisorProfile->id,
            'name'             => 'فريق مقفل',
            'team_size_limit'  => 3,
            'status'           => TeamStatus::Locked->value,
            'locked_at'        => now(),
        ]);

        $stage = Stage::create([
            'stage_template_id' => $template->id,
            'team_id'           => $team->id,
            'name'              => 'المرحلة الأصلية',
            'due_at'            => Carbon::now()->addDays(20),
            'weight'            => 25.0,
            'evaluation_type'   => 'numeric',
        ]);

        $response = $this->actingAs($this->coordinator)
            ->putJson("/api/v1/stages/{$stage->id}", [
                'name' => 'تعديل استثنائي من المنسق',
            ]);

        $response->assertStatus(200)
            ->assertJsonPath('data.name', 'تعديل استثنائي من المنسق');
    }

    /**
     * Test: Coordinator can officially extend stage deadline (FR-20أ, US-056).
     */
    public function test_coordinator_can_extend_stage_deadline_officially_enforcing_fr20a(): void
    {
        $template = StageTemplate::create([
            'faculty_id'       => $this->faculty->id,
            'academic_term_id' => $this->term->id,
            'name'             => 'القالب',
            'evaluation_type'  => 'numeric',
        ]);

        $team = Team::create([
            'academic_term_id' => $this->term->id,
            'supervisor_id'    => $this->supervisorProfile->id,
            'name'             => 'فريق الابتكار',
            'team_size_limit'  => 3,
            'status'           => TeamStatus::Locked->value,
        ]);

        $initialDue = Carbon::now()->addDays(15);
        $stage = Stage::create([
            'stage_template_id' => $template->id,
            'team_id'           => $team->id,
            'name'              => 'مرحلة البرمجة',
            'due_at'            => $initialDue,
            'evaluation_type'   => 'numeric',
        ]);

        $extendedDue = Carbon::now()->addDays(30)->toISOString();

        $response = $this->actingAs($this->coordinator)
            ->postJson("/api/v1/stages/{$stage->id}/extensions", [
                'new_due_at' => $extendedDue,
                'reason'     => 'تمديد رسمي بناءً على تأخر تسليم مستلزمات المعامل.',
            ]);

        $response->assertStatus(201)
            ->assertJsonPath('data.reason', 'تمديد رسمي بناءً على تأخر تسليم مستلزمات المعامل.');

        // Stage due_at is updated
        $this->assertEquals(
            Carbon::parse($extendedDue)->timestamp,
            $stage->fresh()->due_at->timestamp
        );

        // Extension history recorded
        $this->assertDatabaseHas('stage_deadline_extensions', [
            'stage_id'    => $stage->id,
            'extended_by' => $this->coordinator->id,
            'reason'      => 'تمديد رسمي بناءً على تأخر تسليم مستلزمات المعامل.',
        ]);

        // Audit log created
        $this->assertDatabaseHas('audit_logs', [
            'action'      => 'stages.extend_deadline',
            'entity_type' => 'stage',
            'entity_id'   => $stage->id,
        ]);
    }

    /**
     * Test: Deadline extension fails if new_due_at is before or equal to current due_at.
     */
    public function test_deadline_extension_fails_if_new_due_at_is_earlier(): void
    {
        $template = StageTemplate::create([
            'faculty_id'       => $this->faculty->id,
            'academic_term_id' => $this->term->id,
            'name'             => 'القالب',
            'evaluation_type'  => 'numeric',
        ]);

        $team = Team::create([
            'academic_term_id' => $this->term->id,
            'supervisor_id'    => $this->supervisorProfile->id,
            'name'             => 'الفريق',
            'team_size_limit'  => 3,
            'status'           => TeamStatus::Forming->value,
        ]);

        $stage = Stage::create([
            'stage_template_id' => $template->id,
            'team_id'           => $team->id,
            'name'              => 'المرحلة',
            'due_at'            => Carbon::now()->addDays(20),
            'evaluation_type'   => 'numeric',
        ]);

        // Attempt to extend with an earlier date
        $earlierDate = Carbon::now()->addDays(10)->toISOString();

        $response = $this->actingAs($this->coordinator)
            ->postJson("/api/v1/stages/{$stage->id}/extensions", [
                'new_due_at' => $earlierDate,
                'reason'     => 'محاولة تمديد بتاريخ سابق',
            ]);

        $response->assertStatus(422)
            ->assertJsonFragment([
                'message' => 'الموعد الجديد للتمديد يجب أن يكون لاحقاً للموعد الحالي وفق لائحة FR-20أ.',
            ]);
    }

    /**
     * Test: Supervisor cannot modify stages of another supervisor's team.
     */
    public function test_supervisor_cannot_modify_stages_of_another_team(): void
    {
        $template = StageTemplate::create([
            'faculty_id'       => $this->faculty->id,
            'academic_term_id' => $this->term->id,
            'name'             => 'القالب',
            'evaluation_type'  => 'numeric',
        ]);

        $teamOfOtherSupervisor = Team::create([
            'academic_term_id' => $this->term->id,
            'supervisor_id'    => $this->otherSupervisorProfile->id,
            'name'             => 'فريق المشرف الآخر',
            'team_size_limit'  => 3,
            'status'           => TeamStatus::Forming->value,
        ]);

        $stage = Stage::create([
            'stage_template_id' => $template->id,
            'team_id'           => $teamOfOtherSupervisor->id,
            'name'              => 'المرحلة',
            'due_at'            => Carbon::now()->addDays(20),
            'evaluation_type'   => 'numeric',
        ]);

        $response = $this->actingAs($this->supervisorUser)
            ->putJson("/api/v1/stages/{$stage->id}", [
                'name' => 'محاولة اختراق',
            ]);

        $response->assertStatus(422)
            ->assertJsonFragment([
                'message' => 'لا يمكنك تعديل مراحل فريق لا تشرف عليه.',
            ]);
    }
}
