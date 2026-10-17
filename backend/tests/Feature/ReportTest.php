<?php

namespace Tests\Feature;

use App\Enums\MeetingStatus;
use App\Enums\TeamStatus;
use App\Enums\UserRoleScope;
use App\Models\AcademicTerm;
use App\Models\Conversation;
use App\Models\Department;
use App\Models\Evaluation;
use App\Models\Faculty;
use App\Models\Meeting;
use App\Models\MeetingMinutes;
use App\Models\Message;
use App\Models\Role;
use App\Models\Stage;
use App\Models\StageTemplate;
use App\Models\Submission;
use App\Models\SupervisorProfile;
use App\Models\SupervisorRegistration;
use App\Models\Team;
use App\Models\TeamMember;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Feature tests for Phase 1.2.4: Analytical Reports & Materialized Views
 * (FR-30, FR-30أ, FR-30ج, ADR-018, US-037, US-038, US-083, US-103).
 */
class ReportTest extends TestCase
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

    protected StageTemplate $stageTemplate;

    protected Stage $stage;

    protected function setUp(): void
    {
        parent::setUp();

        // 1. Roles
        $studentRole = Role::firstOrCreate(['name' => UserRoleScope::Student->value], ['display_name' => 'Student']);
        $supervisorRole = Role::firstOrCreate(['name' => UserRoleScope::Supervisor->value], ['display_name' => 'Supervisor']);
        $coordinatorRole = Role::firstOrCreate(['name' => UserRoleScope::Coordinator->value], ['display_name' => 'Coordinator']);
        $adminRole = Role::firstOrCreate(['name' => UserRoleScope::Admin->value], ['display_name' => 'Admin']);

        // 2. Academic Hierarchy
        $this->faculty = Faculty::create(['name' => 'كلية الهندسة والحاسوب', 'code' => 'ENG', 'is_active' => true]);
        $this->department = Department::create(['faculty_id' => $this->faculty->id, 'name' => 'هندسة البرمجيات', 'code' => 'SE', 'is_active' => true]);

        $this->term = AcademicTerm::create([
            'name' => 'الفصل الأول 2026/2027',
            'starts_at' => Carbon::now()->subMonths(2),
            'ends_at' => Carbon::now()->addMonths(3),
            'is_active' => true,
        ]);

        // 3. Users
        $this->coordinator = User::create([
            'role_id' => $coordinatorRole->id,
            'department_id' => $this->department->id,
            'faculty_id' => $this->faculty->id,
            'name' => 'د. منسق المشاريع',
            'university_email' => 'coordinator@univ.edu',
            'email' => 'coordinator@univ.edu',
            'password' => bcrypt('Password123!'),
            'status' => 'active',
        ]);

        $this->admin = User::create([
            'role_id' => $adminRole->id,
            'faculty_id' => $this->faculty->id,
            'name' => 'مدير النظام',
            'university_email' => 'admin@univ.edu',
            'email' => 'admin@univ.edu',
            'password' => bcrypt('Password123!'),
            'status' => 'active',
        ]);

        $this->student = User::create([
            'role_id' => $studentRole->id,
            'department_id' => $this->department->id,
            'faculty_id' => $this->faculty->id,
            'name' => 'أحمد الطالب',
            'university_email' => 'student1@univ.edu',
            'email' => 'student1@univ.edu',
            'student_id' => '20220001',
            'password' => bcrypt('Password123!'),
            'status' => 'active',
        ]);

        $this->supervisorUser = User::create([
            'role_id' => $supervisorRole->id,
            'department_id' => $this->department->id,
            'faculty_id' => $this->faculty->id,
            'name' => 'د. خالد المشرف',
            'university_email' => 'supervisor@univ.edu',
            'email' => 'supervisor@univ.edu',
            'password' => bcrypt('Password123!'),
            'status' => 'active',
        ]);

        $this->supervisorProfile = SupervisorProfile::create([
            'user_id' => $this->supervisorUser->id,
            'capacity' => 10,
            'is_accepting_registrations' => true,
        ]);

        // Student registration with supervisor
        SupervisorRegistration::create([
            'student_id' => $this->student->id,
            'supervisor_id' => $this->supervisorProfile->id,
            'academic_term_id' => $this->term->id,
            'status' => 'active',
            'registered_at' => Carbon::now()->subWeeks(4),
        ]);

        // Team
        $this->team = Team::create([
            'academic_term_id' => $this->term->id,
            'supervisor_id' => $this->supervisorProfile->id,
            'leader_id' => $this->student->id,
            'name' => 'فريق الأمل الرقمي',
            'status' => TeamStatus::Locked->value,
            'locked_at' => Carbon::now()->subWeeks(3),
        ]);

        TeamMember::create([
            'team_id' => $this->team->id,
            'student_id' => $this->student->id,
            'joined_at' => Carbon::now()->subWeeks(3),
        ]);

        // Stages and Templates
        $this->stageTemplate = StageTemplate::create([
            'faculty_id' => $this->faculty->id,
            'department_id' => $this->department->id,
            'academic_term_id' => $this->term->id,
            'name' => 'قالب هندسة البرمجيات',
            'is_active' => true,
        ]);

        $this->stage = Stage::create([
            'stage_template_id' => $this->stageTemplate->id,
            'team_id' => $this->team->id,
            'name' => 'مخطط متطلبات النظام',
            'due_at' => Carbon::now()->addDays(7),
            'evaluation_type' => 'numeric',
            'weight' => 20.00,
        ]);

        // Submission
        $submission = Submission::create([
            'stage_id' => $this->stage->id,
            'team_id' => $this->team->id,
            'submitted_by' => $this->student->id,
            'status' => 'submitted',
            'is_late' => false,
            'submitted_at' => Carbon::now()->subDays(2),
        ]);

        // Evaluation
        Evaluation::create([
            'stage_id' => $this->stage->id,
            'team_id' => $this->team->id,
            'evaluator_id' => $this->supervisorProfile->id,
            'status' => 'approved',
            'score_numeric' => 88.50,
            'comments' => 'عمل متميز ومتكامل',
            'approved_at' => Carbon::now()->subDay(),
        ]);

        // Meeting & Minutes
        $meeting = Meeting::create([
            'team_id' => $this->team->id,
            'supervisor_id' => $this->supervisorProfile->id,
            'title' => 'مراجعة المخرجات الأولية',
            'starts_at' => Carbon::now()->subDays(3),
            'ends_at' => Carbon::now()->subDays(3)->addHour(),
            'status' => MeetingStatus::Completed,
        ]);

        MeetingMinutes::create([
            'meeting_id' => $meeting->id,
            'author_id' => $this->student->id,
            'content' => 'تم استعراض نموذج بنية البيانات والاتفاق على الخطوات القادمة.',
            'supervisor_note' => 'معتمد مع التوصية بالتركيز على معايير الأمان.',
            'supervisor_note_added_at' => Carbon::now()->subDays(2),
        ]);

        // Conversation & Message
        $conversation = Conversation::create([
            'team_id' => $this->team->id,
            'title' => 'محادثة الفريق',
        ]);

        Message::create([
            'conversation_id' => $conversation->id,
            'sender_id' => $this->student->id,
            'body' => 'تم رفع النسخة المحدثة من التقرير.',
        ]);
    }

    public function test_coordinator_can_access_kpis_summary(): void
    {
        $response = $this->actingAs($this->coordinator)
            ->getJson('/api/v1/reports/kpis');

        $response->assertOk()
            ->assertJsonStructure([
                'data' => [
                    'total_teams',
                    'locked_teams',
                    'forming_teams',
                    'total_students_in_teams',
                    'total_registered_students',
                    'total_waitlist',
                    'total_supervisors',
                    'total_capacity',
                    'capacity_utilization_rate',
                    'average_completion_rate',
                    'average_score',
                    'total_meetings',
                    'total_minutes',
                    'total_messages',
                ],
            ]);

        $data = $response->json('data');
        $this->assertEquals(1, $data['total_teams']);
        $this->assertEquals(1, $data['locked_teams']);
        $this->assertEquals(1, $data['total_registered_students']);
        $this->assertEquals(1, $data['total_supervisors']);
        $this->assertEquals(1, $data['total_meetings']);
        $this->assertEquals(1, $data['total_minutes']);
        $this->assertEquals(1, $data['total_messages']);
    }

    public function test_admin_can_access_kpis(): void
    {
        $response = $this->actingAs($this->admin)
            ->getJson('/api/v1/reports/kpis');

        $response->assertOk();
    }

    public function test_student_and_supervisor_cannot_access_reports(): void
    {
        // Student forbidden
        $this->actingAs($this->student)
            ->getJson('/api/v1/reports/kpis')
            ->assertForbidden();

        $this->actingAs($this->student)
            ->getJson('/api/v1/reports/progress')
            ->assertForbidden();

        // Supervisor forbidden from coordinator analytics dashboard
        $this->actingAs($this->supervisorUser)
            ->getJson('/api/v1/reports/kpis')
            ->assertForbidden();
    }

    public function test_coordinator_can_view_progress_reports_with_filters(): void
    {
        $response = $this->actingAs($this->coordinator)
            ->getJson('/api/v1/reports/progress?academic_term_id='.$this->term->id);

        $response->assertOk()
            ->assertJsonCount(1, 'data');

        $teamData = $response->json('data.0');
        $this->assertEquals('فريق الأمل الرقمي', $teamData['team_name']);
        $this->assertEquals(1, $teamData['total_stages']);
        $this->assertEquals(1, $teamData['submitted_stages']);
        $this->assertEquals(1, $teamData['evaluated_stages']);
        $this->assertEquals(100.0, (float) $teamData['completion_rate']);

        // Search filter matching
        $searchMatch = $this->actingAs($this->coordinator)
            ->getJson('/api/v1/reports/progress?search=الأمل');
        $searchMatch->assertOk()->assertJsonCount(1, 'data');

        // Search filter non-matching
        $searchMismatch = $this->actingAs($this->coordinator)
            ->getJson('/api/v1/reports/progress?search=غير_موجود');
        $searchMismatch->assertOk()->assertJsonCount(0, 'data');
    }

    public function test_coordinator_can_view_distribution_reports(): void
    {
        $response = $this->actingAs($this->coordinator)
            ->getJson('/api/v1/reports/distribution?academic_term_id='.$this->term->id);

        $response->assertOk()
            ->assertJsonCount(1, 'data');

        $distData = $response->json('data.0');
        $this->assertEquals('د. خالد المشرف', $distData['supervisor_name']);
        $this->assertEquals(10, $distData['capacity']);
        $this->assertEquals(1, $distData['registered_students_count']);
        $this->assertEquals(1, $distData['locked_teams_count']);
        $this->assertEquals(10.0, (float) $distData['capacity_utilization']);
    }

    public function test_coordinator_can_view_performance_reports(): void
    {
        $response = $this->actingAs($this->coordinator)
            ->getJson('/api/v1/reports/performance?team_id='.$this->team->id);

        $response->assertOk()
            ->assertJsonCount(1, 'data');

        $perfData = $response->json('data.0');
        $this->assertEquals('فريق الأمل الرقمي', $perfData['team_name']);
        $this->assertEquals(1, $perfData['evaluations_count']);
        $this->assertEquals(1, $perfData['numeric_evaluations_count']);
        $this->assertEquals(88.5, (float) $perfData['average_score']);
    }

    public function test_coordinator_can_view_activity_reports(): void
    {
        $response = $this->actingAs($this->coordinator)
            ->getJson('/api/v1/reports/activity?team_id='.$this->team->id);

        $response->assertOk()
            ->assertJsonCount(1, 'data');

        $actData = $response->json('data.0');
        $this->assertEquals(1, $actData['total_meetings']);
        $this->assertEquals(1, $actData['completed_meetings']);
        $this->assertEquals(1, $actData['minutes_count']);
        $this->assertEquals(1, $actData['supervisor_notes_count']);
        $this->assertEquals(1, $actData['messages_count']);
    }

    public function test_coordinator_can_refresh_views(): void
    {
        $response = $this->actingAs($this->coordinator)
            ->postJson('/api/v1/reports/refresh');

        $response->assertOk()
            ->assertJsonStructure(['message', 'refreshed_at']);
    }
}
