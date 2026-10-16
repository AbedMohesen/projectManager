<?php

namespace Tests\Feature;

use App\Enums\EvaluationType;
use App\Enums\RevisionRequestStatus;
use App\Enums\SubmissionStatus;
use App\Enums\TeamStatus;
use App\Enums\UserRoleScope;
use App\Models\AcademicTerm;
use App\Models\Department;
use App\Models\Faculty;
use App\Models\Role;
use App\Models\Stage;
use App\Models\StageTemplate;
use App\Models\Submission;
use App\Models\SubmissionRevisionRequest;
use App\Models\SupervisorProfile;
use App\Models\Team;
use App\Models\TeamMember;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class SubmissionRevisionRequestTest extends TestCase
{
    use RefreshDatabase;

    protected User $student;
    protected User $otherStudent;
    protected User $supervisorUser;
    protected SupervisorProfile $supervisorProfile;
    protected User $otherSupervisorUser;
    protected SupervisorProfile $otherSupervisorProfile;
    protected User $coordinator;
    protected Team $team;
    protected Stage $stage;
    protected Submission $submission;

    protected function setUp(): void
    {
        parent::setUp();
        Queue::fake();
        Storage::fake('public');

        $studentRole = Role::firstOrCreate(['name' => UserRoleScope::Student->value], ['display_name' => 'Student']);
        $supervisorRole = Role::firstOrCreate(['name' => UserRoleScope::Supervisor->value], ['display_name' => 'Supervisor']);
        $coordRole = Role::firstOrCreate(['name' => UserRoleScope::Coordinator->value], ['display_name' => 'Coordinator']);

        $faculty = Faculty::create(['name' => 'كلية الهندسة', 'code' => 'ENG', 'is_active' => true]);
        $department = Department::create(['faculty_id' => $faculty->id, 'name' => 'هندسة البرمجيات', 'code' => 'SE', 'is_active' => true]);
        $term = AcademicTerm::create([
            'faculty_id' => $faculty->id,
            'name'       => 'خريف 2026',
            'code'       => 'FALL2026',
            'starts_at'  => Carbon::now()->subMonth(),
            'ends_at'    => Carbon::now()->addMonths(4),
            'is_active'  => true,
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
            'user_id'                    => $this->supervisorUser->id,
            'capacity'                   => 5,
            'is_accepting_registrations' => true,
        ]);

        $this->otherSupervisorUser = User::factory()->create([
            'role_id'       => $supervisorRole->id,
            'faculty_id'    => $faculty->id,
            'department_id' => $department->id,
            'status'        => 'active',
        ]);
        $this->otherSupervisorProfile = SupervisorProfile::create([
            'user_id'                    => $this->otherSupervisorUser->id,
            'capacity'                   => 5,
            'is_accepting_registrations' => true,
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
            'name'             => 'فريق التميز الأكاديمي',
            'status'           => TeamStatus::Forming->value,
            'team_size_limit'  => 5,
        ]);

        TeamMember::create([
            'team_id'    => $this->team->id,
            'student_id' => $this->student->id,
            'joined_at'  => now(),
        ]);

        $template = StageTemplate::create([
            'faculty_id'       => $faculty->id,
            'department_id'    => $department->id,
            'academic_term_id' => $term->id,
            'name'             => 'قالب المراحل القياسي',
            'evaluation_type'  => EvaluationType::Numeric,
            'stages_data'      => [],
            'is_active'        => true,
            'created_by'       => $this->coordinator->id,
        ]);

        $this->stage = Stage::create([
            'stage_template_id' => $template->id,
            'team_id'           => $this->team->id,
            'name'              => 'المرحلة 1: مخططات النظام والتصميم المعماري',
            'description'       => 'تسليم مخططات C4 ومخططات UML',
            'due_at'            => Carbon::now()->addDays(10),
            'weight'            => 20.00,
            'evaluation_type'   => EvaluationType::Numeric,
            'is_locked'         => false,
        ]);

        $this->submission = Submission::create([
            'stage_id'     => $this->stage->id,
            'team_id'      => $this->team->id,
            'submitted_by' => $this->student->id,
            'status'       => SubmissionStatus::Submitted,
            'submitted_at' => now(),
            'is_late'      => false,
            'text_content' => 'النسخة الأولية للمخططات المعمارية',
        ]);
    }

    public function test_supervisor_can_request_revision_with_mandatory_notes_enforcing_fr23_and_us024(): void
    {
        $response = $this->actingAs($this->supervisorUser, 'sanctum')
            ->postJson("/api/v1/submissions/{$this->submission->id}/revisions", [
                'notes' => 'يرجى مراجعة مخطط تدفق البيانات C4 وتفصيل قاعدة البيانات أكثر.',
            ]);

        $response->assertStatus(201)
            ->assertJsonPath('data.status', RevisionRequestStatus::Open->value)
            ->assertJsonPath('data.notes', 'يرجى مراجعة مخطط تدفق البيانات C4 وتفصيل قاعدة البيانات أكثر.');

        // Submission status must change to revision_requested
        $this->assertEquals(SubmissionStatus::RevisionRequested, $this->submission->fresh()->status);

        $this->assertDatabaseHas('submission_revision_requests', [
            'submission_id' => $this->submission->id,
            'requested_by'  => $this->supervisorUser->id,
            'status'        => 'open',
        ]);

        $this->assertDatabaseHas('audit_logs', [
            'action'      => 'revision_requested',
            'entity_type' => 'SubmissionRevisionRequest',
        ]);
    }

    public function test_revision_request_fails_if_notes_are_empty_enforcing_fr23(): void
    {
        $response = $this->actingAs($this->supervisorUser, 'sanctum')
            ->postJson("/api/v1/submissions/{$this->submission->id}/revisions", [
                'notes' => '   ',
            ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['notes']);
    }

    public function test_supervisor_cannot_request_revision_for_another_supervisors_team(): void
    {
        $response = $this->actingAs($this->otherSupervisorUser, 'sanctum')
            ->postJson("/api/v1/submissions/{$this->submission->id}/revisions", [
                'notes' => 'محاولة غير مصرح بها من مشرف آخر.',
            ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['authorization']);
    }

    public function test_student_cannot_request_revision(): void
    {
        $response = $this->actingAs($this->student, 'sanctum')
            ->postJson("/api/v1/submissions/{$this->submission->id}/revisions", [
                'notes' => 'محاولة طلب تعديل من طالب.',
            ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['authorization']);
    }

    public function test_student_submitting_new_deliverable_resolves_open_revision_request_enforcing_fr23(): void
    {
        // 1. Supervisor creates revision request
        $this->actingAs($this->supervisorUser, 'sanctum')
            ->postJson("/api/v1/submissions/{$this->submission->id}/revisions", [
                'notes' => 'يرجى تصحيح نموذج البيانات وإعادة الرفع.',
            ])->assertStatus(201);

        $this->assertEquals(SubmissionStatus::RevisionRequested, $this->submission->fresh()->status);
        $revRequest = SubmissionRevisionRequest::where('submission_id', $this->submission->id)->first();
        $this->assertEquals(RevisionRequestStatus::Open, $revRequest->status);

        // 2. Student uploads revised file
        $pdf = UploadedFile::fake()->createWithContent('revised_design.pdf', "%PDF-1.4 revised design %%EOF");
        $resSubmit = $this->actingAs($this->student, 'sanctum')
            ->post("/api/v1/stages/{$this->stage->id}/submissions", [
                'file'         => $pdf,
                'text_content' => 'تم تصحيح كافة الملاحظات وإعادة رفع النموذج.',
            ]);

        $resSubmit->assertStatus(201);

        // Revision request must now be resolved
        $this->assertEquals(RevisionRequestStatus::Resolved, $revRequest->fresh()->status);
        $this->assertNotNull($revRequest->fresh()->resolved_at);

        // Submission status reverts back to submitted
        $this->assertEquals(SubmissionStatus::Submitted, $this->submission->fresh()->status);
    }

    public function test_supervisor_can_cancel_open_revision_request(): void
    {
        // 1. Create revision request
        $req = SubmissionRevisionRequest::create([
            'submission_id' => $this->submission->id,
            'requested_by'  => $this->supervisorUser->id,
            'notes'         => 'ملاحظة تم إنشاؤها بالخطأ.',
            'status'        => RevisionRequestStatus::Open,
        ]);
        $this->submission->update(['status' => SubmissionStatus::RevisionRequested]);

        // 2. Supervisor cancels it
        $response = $this->actingAs($this->supervisorUser, 'sanctum')
            ->postJson("/api/v1/submission-revisions/{$req->id}/cancel", [
                'reason' => 'تم الاتفاق في الاجتماع ولا حاجة لتعديل',
            ]);

        $response->assertStatus(200)
            ->assertJsonPath('data.status', RevisionRequestStatus::Cancelled->value);

        $this->assertEquals(RevisionRequestStatus::Cancelled, $req->fresh()->status);
        // Submission status reverts to submitted
        $this->assertEquals(SubmissionStatus::Submitted, $this->submission->fresh()->status);
    }

    public function test_authorized_users_can_list_revision_requests_enforcing_fr23a(): void
    {
        SubmissionRevisionRequest::create([
            'submission_id' => $this->submission->id,
            'requested_by'  => $this->supervisorUser->id,
            'notes'         => 'طلب تعديل 1',
            'status'        => RevisionRequestStatus::Resolved,
            'resolved_at'   => now(),
        ]);
        SubmissionRevisionRequest::create([
            'submission_id' => $this->submission->id,
            'requested_by'  => $this->supervisorUser->id,
            'notes'         => 'طلب تعديل 2',
            'status'        => RevisionRequestStatus::Open,
        ]);

        // 1. Student on team can view
        $resStudent = $this->actingAs($this->student, 'sanctum')
            ->getJson("/api/v1/submissions/{$this->submission->id}/revisions");
        $resStudent->assertStatus(200)->assertJsonCount(2, 'data');

        // 2. Supervisor can view
        $resSup = $this->actingAs($this->supervisorUser, 'sanctum')
            ->getJson("/api/v1/submissions/{$this->submission->id}/revisions");
        $resSup->assertStatus(200)->assertJsonCount(2, 'data');

        // 3. Coordinator can view
        $resCoord = $this->actingAs($this->coordinator, 'sanctum')
            ->getJson("/api/v1/submissions/{$this->submission->id}/revisions");
        $resCoord->assertStatus(200)->assertJsonCount(2, 'data');

        // 4. Other student is rejected
        $resOther = $this->actingAs($this->otherStudent, 'sanctum')
            ->getJson("/api/v1/submissions/{$this->submission->id}/revisions");
        $resOther->assertStatus(422);
    }
}
