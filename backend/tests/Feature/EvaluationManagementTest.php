<?php

namespace Tests\Feature;

use App\Enums\EvaluationStatus;
use App\Enums\EvaluationType;
use App\Enums\TeamStatus;
use App\Enums\UserRoleScope;
use App\Models\AcademicTerm;
use App\Models\AuditLog;
use App\Models\Department;
use App\Models\Evaluation;
use App\Models\Faculty;
use App\Models\Role;
use App\Models\Stage;
use App\Models\StageTemplate;
use App\Models\SupervisorProfile;
use App\Models\Team;
use App\Models\TeamMember;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class EvaluationManagementTest extends TestCase
{
    use RefreshDatabase;

    protected User $student;
    protected User $otherStudent;
    protected User $supervisorUser;
    protected SupervisorProfile $supervisorProfile;
    protected User $otherSupervisorUser;
    protected SupervisorProfile $otherSupervisorProfile;
    protected User $coordinator;
    protected User $admin;
    protected Team $team;
    protected Stage $passFailStage;
    protected Stage $numericStage;

    protected function setUp(): void
    {
        parent::setUp();

        $studentRole    = Role::firstOrCreate(['name' => UserRoleScope::Student->value], ['display_name' => 'Student']);
        $supervisorRole = Role::firstOrCreate(['name' => UserRoleScope::Supervisor->value], ['display_name' => 'Supervisor']);
        $coordRole      = Role::firstOrCreate(['name' => UserRoleScope::Coordinator->value], ['display_name' => 'Coordinator']);
        $adminRole      = Role::firstOrCreate(['name' => UserRoleScope::Admin->value], ['display_name' => 'Admin']);

        $faculty = Faculty::create(['name' => 'كلية الهندسة', 'code' => 'ENG', 'is_active' => true]);
        $department = Department::create(['faculty_id' => $faculty->id, 'name' => 'هندسة الحاسوب', 'code' => 'CE', 'is_active' => true]);
        $term = AcademicTerm::create([
            'faculty_id' => $faculty->id,
            'name'       => 'خريف 2026',
            'code'       => 'FALL2026',
            'starts_at'  => Carbon::now()->subMonth(),
            'ends_at'    => Carbon::now()->addMonths(4),
            'is_active'  => true,
        ]);

        $this->admin = User::factory()->create([
            'role_id'       => $adminRole->id,
            'faculty_id'    => $faculty->id,
            'department_id' => null,
            'status'        => 'active',
        ]);

        $this->coordinator = User::factory()->create([
            'role_id'       => $coordRole->id,
            'faculty_id'    => $faculty->id,
            'department_id' => $department->id,
            'status'        => 'active',
        ]);

        $this->supervisorUser = User::factory()->create([
            'role_id'       => $supervisorRole->id,
            'faculty_id'    => $faculty->id,
            'department_id' => $department->id,
            'status'        => 'active',
        ]);
        $this->supervisorProfile = SupervisorProfile::create([
            'user_id'  => $this->supervisorUser->id,
            'capacity' => 4,
        ]);

        $this->otherSupervisorUser = User::factory()->create([
            'role_id'       => $supervisorRole->id,
            'faculty_id'    => $faculty->id,
            'department_id' => $department->id,
            'status'        => 'active',
        ]);
        $this->otherSupervisorProfile = SupervisorProfile::create([
            'user_id'  => $this->otherSupervisorUser->id,
            'capacity' => 3,
        ]);

        $this->student = User::factory()->create([
            'role_id'       => $studentRole->id,
            'faculty_id'    => $faculty->id,
            'department_id' => $department->id,
            'status'        => 'active',
        ]);

        $this->otherStudent = User::factory()->create([
            'role_id'       => $studentRole->id,
            'faculty_id'    => $faculty->id,
            'department_id' => $department->id,
            'status'        => 'active',
        ]);

        $this->team = Team::create([
            'academic_term_id' => $term->id,
            'supervisor_id'    => $this->supervisorProfile->id,
            'leader_id'        => $this->student->id,
            'name'             => 'فريق التخرج المتميز',
            'status'           => TeamStatus::Locked->value,
            'locked_at'        => Carbon::now()->subDays(5),
        ]);

        TeamMember::create([
            'team_id'    => $this->team->id,
            'student_id' => $this->student->id,
            'joined_at'  => Carbon::now()->subDays(5),
        ]);

        $templatePF = StageTemplate::create([
            'faculty_id'       => $faculty->id,
            'department_id'    => $department->id,
            'academic_term_id' => $term->id,
            'name'             => 'المقترح والمخطط الأولي (مشروع 1)',
            'evaluation_type'  => 'pass_fail',
            'is_active'        => true,
        ]);

        $this->passFailStage = Stage::create([
            'stage_template_id' => $templatePF->id,
            'team_id'           => $this->team->id,
            'name'              => 'المقترح والمخطط الأولي',
            'due_at'            => Carbon::now()->addDays(7),
            'evaluation_type'   => 'pass_fail',
            'is_locked'         => false,
        ]);

        $templateNum = StageTemplate::create([
            'faculty_id'       => $faculty->id,
            'department_id'    => $department->id,
            'academic_term_id' => $term->id,
            'name'             => 'التقرير النهائي والمناقشة (مشروع 2)',
            'evaluation_type'  => 'numeric',
            'is_active'        => true,
        ]);

        $this->numericStage = Stage::create([
            'stage_template_id' => $templateNum->id,
            'team_id'           => $this->team->id,
            'name'              => 'التقرير النهائي',
            'due_at'            => Carbon::now()->addDays(14),
            'weight'            => 40.00,
            'evaluation_type'   => 'numeric',
            'is_locked'         => false,
        ]);
    }

    /**
     * US-073 & FR-24: Admin cannot evaluate or modify evaluation.
     */
    public function test_admin_cannot_evaluate_stage(): void
    {
        $response = $this->actingAs($this->admin)->postJson("/api/v1/stages/{$this->passFailStage->id}/evaluation", [
            'pass_fail' => true,
            'comments'  => 'تقييم من الأدمن',
        ]);

        $response->assertStatus(403);
    }

    /**
     * US-075 & FR-24: Coordinator cannot evaluate stage.
     */
    public function test_coordinator_cannot_evaluate_stage(): void
    {
        $response = $this->actingAs($this->coordinator)->postJson("/api/v1/stages/{$this->passFailStage->id}/evaluation", [
            'pass_fail' => true,
            'comments'  => 'تقييم من المنسق',
        ]);

        $response->assertStatus(403);
    }

    /**
     * US-098 & FR-25b: Students / peers cannot evaluate stages.
     */
    public function test_student_or_peer_cannot_evaluate_stage(): void
    {
        $response = $this->actingAs($this->student)->postJson("/api/v1/stages/{$this->passFailStage->id}/evaluation", [
            'pass_fail' => true,
        ]);
        $response->assertStatus(403);

        $responseOther = $this->actingAs($this->otherStudent)->postJson("/api/v1/stages/{$this->passFailStage->id}/evaluation", [
            'pass_fail' => true,
        ]);
        $responseOther->assertStatus(403);
    }

    /**
     * FR-24: Supervisor not assigned to the team cannot evaluate.
     */
    public function test_unassigned_supervisor_cannot_evaluate_team_stage(): void
    {
        $response = $this->actingAs($this->otherSupervisorUser)->postJson("/api/v1/stages/{$this->passFailStage->id}/evaluation", [
            'pass_fail' => true,
            'comments'  => 'محاولة تقييم من مشرف آخر',
        ]);

        $response->assertStatus(403);
    }

    /**
     * FR-25 & US-026: Supervisor successfully evaluates Pass/Fail stage.
     */
    public function test_supervisor_evaluates_pass_fail_stage_successfully(): void
    {
        $response = $this->actingAs($this->supervisorUser)->postJson("/api/v1/stages/{$this->passFailStage->id}/evaluation", [
            'pass_fail' => true,
            'comments'  => 'تم اجتياز متطلبات المخطط بنجاح.',
            'status'    => 'approved',
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('data.pass_fail', true)
            ->assertJsonPath('data.score_numeric', null)
            ->assertJsonPath('data.status', 'approved')
            ->assertJsonPath('data.comments', 'تم اجتياز متطلبات المخطط بنجاح.');

        $this->assertDatabaseHas('evaluations', [
            'stage_id'      => $this->passFailStage->id,
            'team_id'       => $this->team->id,
            'evaluator_id'  => $this->supervisorProfile->id,
            'pass_fail'     => true,
            'score_numeric' => null,
            'status'        => 'approved',
        ]);
    }

    /**
     * FR-25 & US-027: Supervisor successfully evaluates Numeric stage (0-100).
     */
    public function test_supervisor_evaluates_numeric_stage_successfully(): void
    {
        $response = $this->actingAs($this->supervisorUser)->postJson("/api/v1/stages/{$this->numericStage->id}/evaluation", [
            'score_numeric' => 88.5,
            'comments'      => 'أداء متميز وتوثيق دقيق.',
            'status'        => 'approved',
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('data.score_numeric', '88.50')
            ->assertJsonPath('data.pass_fail', null)
            ->assertJsonPath('data.status', 'approved');

        $this->assertDatabaseHas('evaluations', [
            'stage_id'      => $this->numericStage->id,
            'team_id'       => $this->team->id,
            'score_numeric' => 88.5,
            'pass_fail'     => null,
            'status'        => 'approved',
        ]);
    }

    /**
     * FR-25 & US-078: Numeric score outside 0-100 is rejected with 422.
     */
    public function test_numeric_score_outside_0_to_100_is_rejected(): void
    {
        $responseOver = $this->actingAs($this->supervisorUser)->postJson("/api/v1/stages/{$this->numericStage->id}/evaluation", [
            'score_numeric' => 101,
            'comments'      => 'درجة تفوق الحد الأعلى',
        ]);
        $responseOver->assertStatus(422)
            ->assertJsonValidationErrors(['score_numeric']);

        $responseUnder = $this->actingAs($this->supervisorUser)->postJson("/api/v1/stages/{$this->numericStage->id}/evaluation", [
            'score_numeric' => -5,
            'comments'      => 'درجة سالبة مرفوضة',
        ]);
        $responseUnder->assertStatus(422)
            ->assertJsonValidationErrors(['score_numeric']);
    }

    /**
     * FR-25 & US-079: Pass/Fail stage rejects numeric score.
     */
    public function test_pass_fail_stage_rejects_numeric_score(): void
    {
        $response = $this->actingAs($this->supervisorUser)->postJson("/api/v1/stages/{$this->passFailStage->id}/evaluation", [
            'score_numeric' => 90,
            'comments'      => 'محاولة غير متطابقة مع نوع المرحلة',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['score_numeric']);
    }

    /**
     * FR-25 & US-098: Numeric stage rejects pass_fail boolean.
     */
    public function test_numeric_stage_rejects_pass_fail_boolean(): void
    {
        $response = $this->actingAs($this->supervisorUser)->postJson("/api/v1/stages/{$this->numericStage->id}/evaluation", [
            'pass_fail' => true,
            'comments'  => 'محاولة إدخال pass_fail في مرحلة رقمية',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['pass_fail']);
    }

    /**
     * FR-26 & US-028: Supervisor can save draft and approve later.
     */
    public function test_supervisor_can_save_draft_and_approve_later(): void
    {
        // 1. Save draft
        $draftRes = $this->actingAs($this->supervisorUser)->postJson("/api/v1/stages/{$this->numericStage->id}/evaluation", [
            'score_numeric' => 95,
            'comments'      => 'مسودة أولية قبل اعتماد الدرجة النهائية',
            'status'        => 'draft',
        ]);

        $draftRes->assertStatus(200)
            ->assertJsonPath('data.status', 'draft')
            ->assertJsonPath('data.approved_at', null);

        $evalId = $draftRes->json('data.id');

        // 2. Approve draft
        $approveRes = $this->actingAs($this->supervisorUser)->postJson("/api/v1/evaluations/{$evalId}/approve");

        $approveRes->assertStatus(200)
            ->assertJsonPath('data.status', 'approved');

        $this->assertNotNull($approveRes->json('data.approved_at'));
    }

    /**
     * FR-26 & US-028: Team members cannot see draft evaluation until approved.
     */
    public function test_team_members_cannot_see_draft_evaluation_until_approved(): void
    {
        // Supervisor creates draft
        $this->actingAs($this->supervisorUser)->postJson("/api/v1/stages/{$this->numericStage->id}/evaluation", [
            'score_numeric' => 85,
            'comments'      => 'ملاحظات سرية في مرحلة المسودة',
            'status'        => 'draft',
        ]);

        // Student tries to view evaluation
        $studentView = $this->actingAs($this->student)->getJson("/api/v1/stages/{$this->numericStage->id}/evaluation");
        $studentView->assertStatus(200)
            ->assertJsonPath('data', null); // Hidden while in draft!

        // Supervisor approves
        $evaluation = Evaluation::where('stage_id', $this->numericStage->id)->firstOrFail();
        $this->actingAs($this->supervisorUser)->postJson("/api/v1/evaluations/{$evaluation->id}/approve");

        // Now student can view it
        $studentApprovedView = $this->actingAs($this->student)->getJson("/api/v1/stages/{$this->numericStage->id}/evaluation");
        $studentApprovedView->assertStatus(200)
            ->assertJsonPath('data.status', 'approved')
            ->assertJsonPath('data.score_numeric', '85.00')
            ->assertJsonPath('data.comments', 'ملاحظات سرية في مرحلة المسودة');
    }

    /**
     * FR-40: Evaluation creation and approval generate immutable audit logs.
     */
    public function test_evaluation_generates_audit_logs(): void
    {
        $res = $this->actingAs($this->supervisorUser)->postJson("/api/v1/stages/{$this->passFailStage->id}/evaluation", [
            'pass_fail' => true,
            'comments'  => 'تدقيق السجل',
            'status'    => 'approved',
        ]);

        $res->assertStatus(200);

        $this->assertDatabaseHas('audit_logs', [
            'actor_id'    => $this->supervisorUser->id,
            'entity_type' => 'evaluation',
            'action'      => 'evaluation.created',
        ]);
    }
}
