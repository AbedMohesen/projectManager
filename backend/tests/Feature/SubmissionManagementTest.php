<?php

namespace Tests\Feature;

use App\Enums\EvaluationType;
use App\Enums\SubmissionStatus;
use App\Enums\SubmissionVersionKind;
use App\Enums\TeamStatus;
use App\Enums\UserRoleScope;
use App\Jobs\DeleteOldSubmissionVersionJob;
use App\Models\AcademicTerm;
use App\Models\Department;
use App\Models\Faculty;
use App\Models\Role;
use App\Models\Stage;
use App\Models\StageTemplate;
use App\Models\Submission;
use App\Models\SubmissionVersion;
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

class SubmissionManagementTest extends TestCase
{
    use RefreshDatabase;

    protected User $student;
    protected User $otherStudent;
    protected User $supervisorUser;
    protected SupervisorProfile $supervisorProfile;
    protected User $coordinator;
    protected Team $team;
    protected Stage $stage;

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
            'name'             => 'فريق الابتكار البرمجي',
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
            'name'              => 'مرحلة التحليل والمتطلبات',
            'description'       => 'تسليم وثيقة المتطلبات SRS ومخططات النظام',
            'due_at'            => Carbon::now()->addDays(7),
            'weight'            => 15.00,
            'evaluation_type'   => EvaluationType::Numeric,
            'is_locked'         => false,
        ]);
    }

    public function test_team_member_can_submit_text_and_url_deliverables_enforcing_fr19(): void
    {
        $response = $this->actingAs($this->student, 'sanctum')->postJson("/api/v1/stages/{$this->stage->id}/submissions", [
            'text_content' => 'تم استكمال وثيقة المواصفات وإيداع الكود على المستودع',
            'external_url' => 'https://github.com/myteam/grad-project',
        ]);

        $response->assertStatus(201)
            ->assertJsonPath('data.status', SubmissionStatus::Submitted->value)
            ->assertJsonPath('data.is_late', false);

        $this->assertDatabaseHas('submissions', [
            'stage_id'     => $this->stage->id,
            'team_id'      => $this->team->id,
            'submitted_by' => $this->student->id,
            'is_late'      => false,
        ]);
    }

    public function test_team_member_can_upload_pdf_document_creating_original_version_enforcing_fr19_and_fr22(): void
    {
        $pdfContent = "%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF";
        $file = UploadedFile::fake()->createWithContent('srs_document.pdf', $pdfContent);

        $response = $this->actingAs($this->student, 'sanctum')->post("/api/v1/stages/{$this->stage->id}/submissions", [
            'file' => $file,
        ]);

        $response->assertStatus(201);

        $submission = Submission::where('stage_id', $this->stage->id)->first();
        $this->assertNotNull($submission);
        $this->assertCount(1, $submission->versions);

        $version = $submission->versions->first();
        $this->assertEquals(1, $version->version_number);
        $this->assertEquals(SubmissionVersionKind::Original, $version->kind);
        $this->assertEquals('srs_document.pdf', $version->original_filename);
    }

    public function test_executable_files_are_strictly_rejected_enforcing_fr21d(): void
    {
        // 1. Blacklisted extension
        $file = UploadedFile::fake()->create('malware.exe', 100);

        $response = $this->actingAs($this->student, 'sanctum')->postJson("/api/v1/stages/{$this->stage->id}/submissions", [
            'file' => $file,
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['file']);

        // 2. Shell script
        $shFile = UploadedFile::fake()->create('script.sh', 50);
        $resSh = $this->actingAs($this->student, 'sanctum')->postJson("/api/v1/stages/{$this->stage->id}/submissions", [
            'file' => $shFile,
        ]);
        $resSh->assertStatus(422)->assertJsonValidationErrors(['file']);
    }

    public function test_magic_bytes_detection_catches_disguised_executable_enforcing_fr21d(): void
    {
        // File named "report.pdf" but starts with DOS executable header "MZ"
        $fakeExecutableContent = "MZ\x90\x00\x03\x00\x00\x00\x04\x00\x00\x00\xff\xff\x00\x00";
        $disguisedFile = UploadedFile::fake()->createWithContent('report.pdf', $fakeExecutableContent);

        $response = $this->actingAs($this->student, 'sanctum')->postJson("/api/v1/stages/{$this->stage->id}/submissions", [
            'file' => $disguisedFile,
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['file']);
    }

    public function test_late_submission_is_accepted_and_marked_late_enforcing_fr20(): void
    {
        // Set stage due date in the past
        $this->stage->update(['due_at' => Carbon::now()->subDays(2)]);

        $response = $this->actingAs($this->student, 'sanctum')->postJson("/api/v1/stages/{$this->stage->id}/submissions", [
            'text_content' => 'تسليم متأخر ليومين بسبب ظروف طارئة',
        ]);

        $response->assertStatus(201)
            ->assertJsonPath('data.is_late', true);

        $this->assertDatabaseHas('submissions', [
            'stage_id' => $this->stage->id,
            'is_late'  => true,
        ]);
    }

    public function test_second_submission_creates_latest_version_enforcing_fr22(): void
    {
        // 1. Initial submission (Version 1 - original)
        $pdf1 = UploadedFile::fake()->createWithContent('v1.pdf', "%PDF-1.4 initial content %%EOF");
        $this->actingAs($this->student, 'sanctum')->post("/api/v1/stages/{$this->stage->id}/submissions", [
            'file' => $pdf1,
        ])->assertStatus(201);

        // 2. Revised submission (Version 2 - latest)
        $pdf2 = UploadedFile::fake()->createWithContent('v2_revised.pdf', "%PDF-1.4 revised content %%EOF");
        $this->actingAs($this->student, 'sanctum')->post("/api/v1/stages/{$this->stage->id}/submissions", [
            'file' => $pdf2,
        ])->assertStatus(201);

        $submission = Submission::where('stage_id', $this->stage->id)->first();
        $versions = $submission->versions()->orderBy('version_number')->get();

        $this->assertCount(2, $versions);
        $this->assertEquals(SubmissionVersionKind::Original, $versions[0]->kind);
        $this->assertEquals('v1.pdf', $versions[0]->original_filename);

        $this->assertEquals(SubmissionVersionKind::Latest, $versions[1]->kind);
        $this->assertEquals('v2_revised.pdf', $versions[1]->original_filename);
    }

    public function test_third_submission_enforces_two_version_limit_and_dispatches_storage_purge_job_enforcing_fr22_and_fr22a(): void
    {
        // 1. Upload Version 1 (original)
        $pdf1 = UploadedFile::fake()->createWithContent('v1.pdf', "%PDF-1.4 v1 %%EOF");
        $this->actingAs($this->student, 'sanctum')->post("/api/v1/stages/{$this->stage->id}/submissions", [
            'file' => $pdf1,
        ])->assertStatus(201);

        // 2. Upload Version 2 (first latest)
        $pdf2 = UploadedFile::fake()->createWithContent('v2.pdf', "%PDF-1.4 v2 %%EOF");
        $this->actingAs($this->student, 'sanctum')->post("/api/v1/stages/{$this->stage->id}/submissions", [
            'file' => $pdf2,
        ])->assertStatus(201);

        $v2 = SubmissionVersion::where('version_number', 2)->first();
        $this->assertNotNull($v2);

        // 3. Upload Version 3 (replaces Version 2 as latest)
        $pdf3 = UploadedFile::fake()->createWithContent('v3_final.pdf', "%PDF-1.4 v3 final %%EOF");
        $this->actingAs($this->student, 'sanctum')->post("/api/v1/stages/{$this->stage->id}/submissions", [
            'file' => $pdf3,
        ])->assertStatus(201);

        // Version 2 should be updated with new filename
        $this->assertEquals('v3_final.pdf', $v2->fresh()->original_filename);

        // Background queue job must be dispatched to delete old file from S3 (FR-22a)
        Queue::assertPushed(DeleteOldSubmissionVersionJob::class, function ($job) use ($v2) {
            return $job->submissionVersionId === $v2->id;
        });

        // Active versions count remains strictly 2 (original v1 and current v2 latest)
        $activeVersions = SubmissionVersion::where('submission_id', $v2->submission_id)->get();
        $this->assertCount(2, $activeVersions);
        $this->assertEquals('v1.pdf', $activeVersions->firstWhere('kind', SubmissionVersionKind::Original)->original_filename);
        $this->assertEquals('v3_final.pdf', $activeVersions->firstWhere('kind', SubmissionVersionKind::Latest)->original_filename);
    }

    public function test_student_from_another_team_cannot_submit_stage(): void
    {
        $response = $this->actingAs($this->otherStudent, 'sanctum')->postJson("/api/v1/stages/{$this->stage->id}/submissions", [
            'text_content' => 'محاولة تسليم غير مصرح بها',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['stage']);
    }

    public function test_locked_stage_rejects_new_submissions_enforcing_fr23b(): void
    {
        $this->stage->update(['is_locked' => true]);

        $response = $this->actingAs($this->student, 'sanctum')->postJson("/api/v1/stages/{$this->stage->id}/submissions", [
            'text_content' => 'تسليم بعد قفل المرحلة',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['stage']);
    }

    public function test_authorized_users_can_download_submission_version_enforcing_fr21b_and_fr23a(): void
    {
        $pdf = UploadedFile::fake()->createWithContent('deliverable.pdf', "%PDF-1.4 test download %%EOF");
        $this->actingAs($this->student, 'sanctum')->post("/api/v1/stages/{$this->stage->id}/submissions", [
            'file' => $pdf,
        ])->assertStatus(201);

        $version = SubmissionVersion::first();

        // 1. Team member can download
        $resStudent = $this->actingAs($this->student, 'sanctum')->getJson("/api/v1/submission-versions/{$version->id}/download?json=1");
        $resStudent->assertStatus(200)->assertJsonPath('data.original_filename', 'deliverable.pdf');

        // 2. Supervisor can download
        $resSup = $this->actingAs($this->supervisorUser, 'sanctum')->getJson("/api/v1/submission-versions/{$version->id}/download?json=1");
        $resSup->assertStatus(200);

        // 3. Coordinator can download
        $resCoord = $this->actingAs($this->coordinator, 'sanctum')->getJson("/api/v1/submission-versions/{$version->id}/download?json=1");
        $resCoord->assertStatus(200);

        // 4. Unrelated student is forbidden
        $resOther = $this->actingAs($this->otherStudent, 'sanctum')->getJson("/api/v1/submission-versions/{$version->id}/download?json=1");
        $resOther->assertStatus(422);
    }
}
