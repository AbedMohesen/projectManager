<?php

namespace Tests\Feature;

use App\Enums\TeamStatus;
use App\Enums\UserRoleScope;
use App\Events\MessageSent;
use App\Models\AcademicTerm;
use App\Models\Conversation;
use App\Models\Department;
use App\Models\Faculty;
use App\Models\Message;
use App\Models\Role;
use App\Models\SupervisorProfile;
use App\Models\Team;
use App\Models\TeamMember;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;
use Tests\TestCase;

/**
 * Feature tests for Phase 1.2.1: Team Conversations & Messaging (FR-27, FR-27a, FR-27b, US-029, US-030, US-086, US-100).
 */
class ConversationManagementTest extends TestCase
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

    protected Conversation $conversation;

    protected function setUp(): void
    {
        parent::setUp();

        // 1. Roles
        $studentRole = Role::firstOrCreate(['name' => UserRoleScope::Student->value], ['display_name' => 'Student']);
        $supervisorRole = Role::firstOrCreate(['name' => UserRoleScope::Supervisor->value], ['display_name' => 'Supervisor']);
        $coordinatorRole = Role::firstOrCreate(['name' => UserRoleScope::Coordinator->value], ['display_name' => 'Coordinator']);
        $adminRole = Role::firstOrCreate(['name' => UserRoleScope::Admin->value], ['display_name' => 'Admin']);

        // 2. Academic Hierarchy
        $faculty = Faculty::create(['name' => 'كلية تكنولوجيا المعلومات', 'code' => 'IT', 'is_active' => true]);
        $department = Department::create(['faculty_id' => $faculty->id, 'name' => 'علوم الحاسوب', 'code' => 'CS', 'is_active' => true]);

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
            'name' => 'د. أحمد رضوان',
            'university_email' => 'a.radwan@university.edu',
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
            'name' => 'د. خالد يوسف',
            'university_email' => 'k.youssef@university.edu',
            'password' => bcrypt('Password123!'),
            'status' => 'active',
        ]);
        $this->otherSupervisorProfile = SupervisorProfile::create([
            'user_id' => $this->otherSupervisorUser->id,
            'capacity' => 10,
        ]);

        // 5. Coordinator & Admin
        $this->coordinator = User::create([
            'role_id' => $coordinatorRole->id,
            'department_id' => $department->id,
            'faculty_id' => $faculty->id,
            'name' => 'المنسق العام',
            'university_email' => 'coord@university.edu',
            'password' => bcrypt('Password123!'),
            'status' => 'active',
        ]);

        $this->admin = User::create([
            'role_id' => $adminRole->id,
            'faculty_id' => $faculty->id,
            'name' => 'مدير النظام',
            'university_email' => 'admin@university.edu',
            'password' => bcrypt('Password123!'),
            'status' => 'active',
        ]);

        // 6. Team 1
        $this->leader = User::create([
            'role_id' => $studentRole->id,
            'department_id' => $department->id,
            'faculty_id' => $faculty->id,
            'university_id' => '20230001',
            'name' => 'محمد القائد',
            'university_email' => 'leader@university.edu',
            'password' => bcrypt('Password123!'),
            'status' => 'active',
        ]);
        $this->student = User::create([
            'role_id' => $studentRole->id,
            'department_id' => $department->id,
            'faculty_id' => $faculty->id,
            'university_id' => '20230002',
            'name' => 'علي العضو',
            'university_email' => 'ali@university.edu',
            'password' => bcrypt('Password123!'),
            'status' => 'active',
        ]);

        $this->team = Team::create([
            'academic_term_id' => $term->id,
            'supervisor_id' => $this->supervisorProfile->id,
            'leader_id' => $this->leader->id,
            'name' => 'فريق النظم الذكية',
            'team_size_limit' => 3,
            'status' => TeamStatus::Forming->value,
        ]);

        TeamMember::create(['team_id' => $this->team->id, 'student_id' => $this->leader->id, 'joined_at' => Carbon::now()]);
        TeamMember::create(['team_id' => $this->team->id, 'student_id' => $this->student->id, 'joined_at' => Carbon::now()]);

        // Conversation for Team 1
        $this->conversation = Conversation::create([
            'team_id' => $this->team->id,
            'status' => 'active',
        ]);

        // 7. Team 2 (Other Team)
        $this->otherStudent = User::create([
            'role_id' => $studentRole->id,
            'department_id' => $department->id,
            'faculty_id' => $faculty->id,
            'university_id' => '20230003',
            'name' => 'سعيد الآخر',
            'university_email' => 'saeed@university.edu',
            'password' => bcrypt('Password123!'),
            'status' => 'active',
        ]);
        $this->otherTeam = Team::create([
            'academic_term_id' => $term->id,
            'supervisor_id' => $this->otherSupervisorProfile->id,
            'leader_id' => $this->otherStudent->id,
            'name' => 'فريق البيانات',
            'team_size_limit' => 3,
            'status' => TeamStatus::Forming->value,
        ]);
        TeamMember::create(['team_id' => $this->otherTeam->id, 'student_id' => $this->otherStudent->id, 'joined_at' => Carbon::now()]);
    }

    /**
     * Test: Student can list conversations and receives their team's channel (FR-27).
     */
    public function test_student_can_list_their_team_conversation(): void
    {
        $response = $this->actingAs($this->student, 'sanctum')
            ->getJson('/api/v1/conversations');

        $response->assertStatus(200)
            ->assertJsonPath('data.0.id', $this->conversation->id)
            ->assertJsonPath('data.0.team_id', $this->team->id)
            ->assertJsonPath('data.0.status', 'active');
    }

    /**
     * Test: Supervisor can list conversations of the teams they supervise (FR-27).
     */
    public function test_supervisor_can_list_supervised_team_conversations(): void
    {
        $response = $this->actingAs($this->supervisorUser, 'sanctum')
            ->getJson('/api/v1/conversations');

        $response->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.team_id', $this->team->id);
    }

    /**
     * Test: Coordinator is strictly forbidden from listing conversations (FR-27a, US-100).
     */
    public function test_coordinator_cannot_list_conversations_enforcing_fr27a(): void
    {
        $response = $this->actingAs($this->coordinator, 'sanctum')
            ->getJson('/api/v1/conversations');

        $response->assertStatus(403);
    }

    /**
     * Test: Admin is strictly forbidden from listing conversations (FR-27a, US-100).
     */
    public function test_admin_cannot_list_conversations_enforcing_fr27a(): void
    {
        $response = $this->actingAs($this->admin, 'sanctum')
            ->getJson('/api/v1/conversations');

        $response->assertStatus(403);
    }

    /**
     * Test: Team member can view their team conversation details.
     */
    public function test_team_member_can_view_conversation(): void
    {
        $response = $this->actingAs($this->student, 'sanctum')
            ->getJson('/api/v1/conversations/'.$this->conversation->id);

        $response->assertStatus(200)
            ->assertJsonPath('data.id', $this->conversation->id)
            ->assertJsonPath('data.team_id', $this->team->id);
    }

    /**
     * Test: Supervisor of the team can view the conversation.
     */
    public function test_supervisor_can_view_conversation(): void
    {
        $response = $this->actingAs($this->supervisorUser, 'sanctum')
            ->getJson('/api/v1/conversations/'.$this->conversation->id);

        $response->assertStatus(200)
            ->assertJsonPath('data.id', $this->conversation->id);
    }

    /**
     * Test: Student from another team is forbidden from viewing conversation (403).
     */
    public function test_other_student_cannot_view_conversation(): void
    {
        $response = $this->actingAs($this->otherStudent, 'sanctum')
            ->getJson('/api/v1/conversations/'.$this->conversation->id);

        $response->assertStatus(403);
    }

    /**
     * Test: Coordinator cannot view conversation content (FR-27a, US-100).
     */
    public function test_coordinator_cannot_view_conversation_enforcing_us100(): void
    {
        $response = $this->actingAs($this->coordinator, 'sanctum')
            ->getJson('/api/v1/conversations/'.$this->conversation->id);

        $response->assertStatus(403);
    }

    /**
     * Test: Admin cannot view conversation content (FR-27a, US-100).
     */
    public function test_admin_cannot_view_conversation_enforcing_us100(): void
    {
        $response = $this->actingAs($this->admin, 'sanctum')
            ->getJson('/api/v1/conversations/'.$this->conversation->id);

        $response->assertStatus(403);
    }

    /**
     * Test: Team member can send message and MessageSent event is broadcasted (FR-27, US-029).
     */
    public function test_team_member_can_send_message_and_broadcast_event(): void
    {
        Event::fake([MessageSent::class]);

        $response = $this->actingAs($this->student, 'sanctum')
            ->postJson('/api/v1/conversations/'.$this->conversation->id.'/messages', [
                'body' => 'السلام عليكم، تم رفع مسودة الفصل الأول للمراجعة.',
            ]);

        $response->assertStatus(201)
            ->assertJsonPath('data.conversation_id', $this->conversation->id)
            ->assertJsonPath('data.sender_id', $this->student->id)
            ->assertJsonPath('data.body', 'السلام عليكم، تم رفع مسودة الفصل الأول للمراجعة.');

        $this->assertDatabaseHas('messages', [
            'conversation_id' => $this->conversation->id,
            'sender_id' => $this->student->id,
            'body' => 'السلام عليكم، تم رفع مسودة الفصل الأول للمراجعة.',
        ]);

        Event::assertDispatched(MessageSent::class, function ($event) {
            return $event->message->body === 'السلام عليكم، تم رفع مسودة الفصل الأول للمراجعة.'
                && $event->message->sender_id === $this->student->id;
        });
    }

    /**
     * Test: Supervisor can send message to their team conversation.
     */
    public function test_supervisor_can_send_message_to_team(): void
    {
        Event::fake([MessageSent::class]);

        $response = $this->actingAs($this->supervisorUser, 'sanctum')
            ->postJson('/api/v1/conversations/'.$this->conversation->id.'/messages', [
                'body' => 'أحسنتم، سأقوم بمراجعة الملف وتحديد موعد الاجتماع القادم.',
            ]);

        $response->assertStatus(201)
            ->assertJsonPath('data.sender_id', $this->supervisorUser->id);

        Event::assertDispatched(MessageSent::class);
    }

    /**
     * Test: Empty or whitespace message is rejected with 422.
     */
    public function test_empty_message_is_rejected(): void
    {
        $response = $this->actingAs($this->student, 'sanctum')
            ->postJson('/api/v1/conversations/'.$this->conversation->id.'/messages', [
                'body' => '',
            ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['body']);
    }

    /**
     * Test: Coordinator cannot send messages in team conversations.
     */
    public function test_coordinator_cannot_send_message(): void
    {
        $response = $this->actingAs($this->coordinator, 'sanctum')
            ->postJson('/api/v1/conversations/'.$this->conversation->id.'/messages', [
                'body' => 'رسالة غير مصرح بها',
            ]);

        $response->assertStatus(403);
    }

    /**
     * Test: Supervisor can archive conversation upon project closing (FR-27b, US-086).
     */
    public function test_supervisor_can_archive_conversation(): void
    {
        $response = $this->actingAs($this->supervisorUser, 'sanctum')
            ->postJson('/api/v1/conversations/'.$this->conversation->id.'/archive');

        $response->assertStatus(200)
            ->assertJsonPath('data.status', 'archived')
            ->assertJsonPath('data.is_archived', true);

        $this->assertDatabaseHas('conversations', [
            'id' => $this->conversation->id,
            'status' => 'archived',
        ]);
        $this->assertNotNull($this->conversation->fresh()->archived_at);
    }

    /**
     * Test: Student cannot archive conversation (403).
     */
    public function test_student_cannot_archive_conversation(): void
    {
        $response = $this->actingAs($this->student, 'sanctum')
            ->postJson('/api/v1/conversations/'.$this->conversation->id.'/archive');

        $response->assertStatus(403);
    }

    /**
     * Test: Sending message to an archived conversation is rejected (FR-27b).
     */
    public function test_cannot_send_message_to_archived_conversation(): void
    {
        $this->conversation->archive();

        $response = $this->actingAs($this->student, 'sanctum')
            ->postJson('/api/v1/conversations/'.$this->conversation->id.'/messages', [
                'body' => 'محاولة إرسال رسالة بعد الأرشفة',
            ]);

        $response->assertStatus(422);
    }

    /**
     * Test: Team members and supervisor can list conversation messages (US-030).
     */
    public function test_team_members_can_list_messages(): void
    {
        Message::create([
            'conversation_id' => $this->conversation->id,
            'sender_id' => $this->leader->id,
            'body' => 'الرسالة الأولى',
        ]);
        Message::create([
            'conversation_id' => $this->conversation->id,
            'sender_id' => $this->supervisorUser->id,
            'body' => 'الرد من المشرف',
        ]);

        $response = $this->actingAs($this->student, 'sanctum')
            ->getJson('/api/v1/conversations/'.$this->conversation->id.'/messages');

        $response->assertStatus(200)
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.body', 'الرسالة الأولى')
            ->assertJsonPath('data.1.body', 'الرد من المشرف');
    }
}
