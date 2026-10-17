<?php

namespace Tests\Feature;

use App\Enums\EvaluationStatus;
use App\Enums\TeamStatus;
use App\Enums\UserRoleScope;
use App\Models\AcademicTerm;
use App\Models\AuditLog;
use App\Models\Department;
use App\Models\Evaluation;
use App\Models\Faculty;
use App\Models\Role;
use App\Models\Stage;
use App\Models\SupervisorProfile;
use App\Models\Team;
use App\Models\TeamMember;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Feature tests for Phase 1.2.5: Official Exports (Excel Multi-Sheet + Official PDF).
 */
class ExportTest extends TestCase
{
    use RefreshDatabase;

    protected User $coordinator;

    protected User $admin;

    protected User $student;

    protected User $supervisorUser;

    protected SupervisorProfile $supervisorProfile;

    protected Faculty $faculty;

    protected Department $department;

    protected AcademicTerm $term;

    protected Team $team;

    protected Stage $numericStage;

    protected Stage $passFailStage;

    protected function setUp(): void
    {
        parent::setUp();

        $adminRole = Role::firstOrCreate(
            ['name' => UserRoleScope::Admin->value],
            ['display_name' => 'مدير النظام', 'scope' => UserRoleScope::Admin->value]
        );
        $coordinatorRole = Role::firstOrCreate(
            ['name' => UserRoleScope::Coordinator->value],
            ['display_name' => 'منسق مشاريع التخرج', 'scope' => UserRoleScope::Coordinator->value]
        );
        $supervisorRole = Role::firstOrCreate(
            ['name' => UserRoleScope::Supervisor->value],
            ['display_name' => 'مشرف أكاديمي', 'scope' => UserRoleScope::Supervisor->value]
        );
        $studentRole = Role::firstOrCreate(
            ['name' => UserRoleScope::Student->value],
            ['display_name' => 'طالب', 'scope' => UserRoleScope::Student->value]
        );

        $this->faculty = Faculty::create([
            'name' => 'كلية تكنولوجيا المعلومات',
            'code' => 'IT',
            'is_active' => true,
        ]);

        $this->department = Department::create([
            'faculty_id' => $this->faculty->id,
            'name' => 'قسم نظم المعلومات',
            'code' => 'IS',
            'is_active' => true,
        ]);

        $this->term = AcademicTerm::create([
            'name' => 'الفصل الأول 2026/2027',
            'starts_at' => Carbon::now()->subMonths(2),
            'ends_at' => Carbon::now()->addMonths(4),
            'is_active' => true,
        ]);

        $this->admin = User::create([
            'name' => 'مدير الكلية',
            'university_email' => 'admin@ust.edu',
            'email' => 'admin@ust.edu',
            'password' => bcrypt('Password123!'),
            'role_id' => $adminRole->id,
            'faculty_id' => $this->faculty->id,
            'department_id' => $this->department->id,
            'status' => 'active',
        ]);

        $this->coordinator = User::create([
            'name' => 'منسق الكلية',
            'university_email' => 'coordinator@ust.edu',
            'email' => 'coordinator@ust.edu',
            'password' => bcrypt('Password123!'),
            'role_id' => $coordinatorRole->id,
            'faculty_id' => $this->faculty->id,
            'department_id' => $this->department->id,
            'status' => 'active',
        ]);

        $this->supervisorUser = User::create([
            'name' => 'د. سمير علي',
            'university_email' => 'samir@ust.edu',
            'email' => 'samir@ust.edu',
            'password' => bcrypt('Password123!'),
            'role_id' => $supervisorRole->id,
            'faculty_id' => $this->faculty->id,
            'department_id' => $this->department->id,
            'status' => 'active',
        ]);

        $this->supervisorProfile = SupervisorProfile::create([
            'user_id' => $this->supervisorUser->id,
            'capacity' => 5,
            'bio' => 'أستاذ الذكاء الاصطناعي',
            'is_accepting_registrations' => true,
        ]);

        $this->student = User::create([
            'name' => 'أحمد حميد',
            'university_email' => 'ahmed@student.ust.edu',
            'email' => 'ahmed@student.ust.edu',
            'student_id' => '20220001',
            'password' => bcrypt('Password123!'),
            'role_id' => $studentRole->id,
            'faculty_id' => $this->faculty->id,
            'department_id' => $this->department->id,
            'status' => 'active',
        ]);

        $this->team = Team::create([
            'academic_term_id' => $this->term->id,
            'supervisor_id' => $this->supervisorProfile->id,
            'leader_id' => $this->student->id,
            'name' => 'فريق الأمل الأكاديمي',
            'status' => TeamStatus::Locked->value,
            'team_size_limit' => 4,
            'locked_at' => Carbon::now()->subWeeks(2),
        ]);

        TeamMember::create([
            'team_id' => $this->team->id,
            'student_id' => $this->student->id,
            'joined_at' => Carbon::now()->subWeeks(3),
        ]);

        $stageTemplate = \App\Models\StageTemplate::create([
            'faculty_id' => $this->faculty->id,
            'department_id' => $this->department->id,
            'academic_term_id' => $this->term->id,
            'name' => 'قالب مشاريع الحاسوب الموحد',
            'is_active' => true,
        ]);

        $this->numericStage = Stage::create([
            'stage_template_id' => $stageTemplate->id,
            'team_id' => $this->team->id,
            'name' => 'المخطط المنهجي ونموذج العمل',
            'weight' => 30,
            'evaluation_type' => 'numeric',
            'due_at' => Carbon::now()->addDays(10),
            'order_index' => 1,
            'is_locked' => false,
        ]);

        $this->passFailStage = Stage::create([
            'stage_template_id' => $stageTemplate->id,
            'team_id' => $this->team->id,
            'name' => 'الفحص الأمني للمشروع',
            'weight' => 0,
            'evaluation_type' => 'pass_fail',
            'due_at' => Carbon::now()->addDays(20),
            'order_index' => 2,
            'is_locked' => false,
        ]);

        Evaluation::create([
            'stage_id' => $this->numericStage->id,
            'team_id' => $this->team->id,
            'evaluator_id' => $this->supervisorProfile->id,
            'status' => EvaluationStatus::Approved,
            'score_numeric' => 88.5,
            'pass_fail' => null,
            'comments' => 'عمل متميز وإنجاز منهجي واعد',
            'approved_at' => Carbon::now()->subDays(2),
        ]);

        Evaluation::create([
            'stage_id' => $this->passFailStage->id,
            'team_id' => $this->team->id,
            'evaluator_id' => $this->supervisorProfile->id,
            'status' => EvaluationStatus::Approved,
            'score_numeric' => null,
            'pass_fail' => true,
            'comments' => 'تم اجتياز الفحص الأمني',
            'approved_at' => Carbon::now()->subDays(1),
        ]);

        AuditLog::create([
            'actor_id' => $this->coordinator->id,
            'action' => 'team.lock',
            'entity_type' => 'Team',
            'entity_id' => $this->team->id,
            'new_value' => ['status' => 'locked'],
            'ip_address' => '127.0.0.1',
            'created_at' => Carbon::now(),
        ]);
    }

    public function test_coordinator_can_view_grades_preview(): void
    {
        $response = $this->actingAs($this->coordinator)
            ->getJson('/api/v1/exports/grades/preview?academic_term_id=' . $this->term->id);

        $response->assertOk()
            ->assertJsonStructure([
                'data' => [
                    'termName',
                    'departmentName',
                    'students',
                    'totalTeams',
                    'totalStudents',
                    'avgScore',
                    'passRate',
                ],
            ]);

        $data = $response->json('data');
        $this->assertEquals(1, $data['totalTeams']);
        $this->assertEquals(1, $data['totalStudents']);
        $this->assertNotEmpty($data['students']);
        // 88.5 * 30 / 100 = 26.55 weighted score
        $this->assertEquals(26.55, $data['students'][0]['numeric_score']);
    }

    public function test_coordinator_can_export_grades_as_excel_multisheet(): void
    {
        $response = $this->actingAs($this->coordinator)
            ->post('/api/v1/exports/grades', [
                'format' => 'excel',
                'academic_term_id' => $this->term->id,
            ]);

        $response->assertOk();
        $this->assertStringContainsString('spreadsheetml.sheet', $response->headers->get('content-type'));
    }

    public function test_coordinator_can_export_grades_as_pdf(): void
    {
        $response = $this->actingAs($this->coordinator)
            ->post('/api/v1/exports/grades', [
                'format' => 'pdf',
                'academic_term_id' => $this->term->id,
            ]);

        $response->assertOk();
        $this->assertStringContainsString('application/pdf', $response->headers->get('content-type'));
    }

    public function test_coordinator_can_view_final_lists_preview(): void
    {
        $response = $this->actingAs($this->coordinator)
            ->getJson('/api/v1/exports/final-lists/preview?academic_term_id=' . $this->term->id);

        $response->assertOk()
            ->assertJsonStructure([
                'data' => [
                    'termName',
                    'teams',
                    'totalTeams',
                    'lockedTeamsCount',
                    'totalStudentsCount',
                    'completionRate',
                ],
            ]);

        $data = $response->json('data');
        $this->assertEquals(1, $data['totalTeams']);
        $this->assertEquals(1, $data['lockedTeamsCount']);
        $this->assertEquals(100.0, $data['completionRate']);
    }

    public function test_coordinator_can_export_final_lists_as_excel(): void
    {
        $response = $this->actingAs($this->coordinator)
            ->post('/api/v1/exports/final-lists', [
                'format' => 'excel',
                'academic_term_id' => $this->term->id,
            ]);

        $response->assertOk();
        $this->assertStringContainsString('spreadsheetml.sheet', $response->headers->get('content-type'));
    }

    public function test_coordinator_can_export_final_lists_as_pdf(): void
    {
        $response = $this->actingAs($this->coordinator)
            ->post('/api/v1/exports/final-lists', [
                'format' => 'pdf',
                'academic_term_id' => $this->term->id,
            ]);

        $response->assertOk();
        $this->assertStringContainsString('application/pdf', $response->headers->get('content-type'));
    }

    public function test_admin_can_export_audit_logs(): void
    {
        $response = $this->actingAs($this->admin)
            ->post('/api/v1/exports/audit', [
                'format' => 'excel',
            ]);

        $response->assertOk();
        $this->assertStringContainsString('spreadsheetml.sheet', $response->headers->get('content-type'));

        $pdfResponse = $this->actingAs($this->admin)
            ->post('/api/v1/exports/audit', [
                'format' => 'pdf',
            ]);

        $pdfResponse->assertOk();
        $this->assertStringContainsString('application/pdf', $pdfResponse->headers->get('content-type'));
    }

    public function test_student_and_supervisor_cannot_export_grades(): void
    {
        $studentRes = $this->actingAs($this->student)
            ->postJson('/api/v1/exports/grades', ['format' => 'excel']);
        $studentRes->assertForbidden();

        $supervisorRes = $this->actingAs($this->supervisorUser)
            ->postJson('/api/v1/exports/grades', ['format' => 'excel']);
        $supervisorRes->assertForbidden();
    }

    public function test_unauthenticated_request_is_rejected(): void
    {
        $res = $this->postJson('/api/v1/exports/grades', ['format' => 'excel']);
        $res->assertUnauthorized();
    }
}
