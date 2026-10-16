<?php

namespace Tests\Feature;

use App\Enums\UserRoleScope;
use App\Events\NotificationSent;
use App\Models\AcademicTerm;
use App\Models\Department;
use App\Models\Faculty;
use App\Models\Notification;
use App\Models\Role;
use App\Models\SupervisorProfile;
use App\Models\SupervisorRegistration;
use App\Models\Team;
use App\Models\TeamMember;
use App\Models\User;
use App\Services\NotificationService;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;
use Tests\TestCase;

class NotificationManagementTest extends TestCase
{
    use RefreshDatabase;

    protected User $student;
    protected User $leader;
    protected User $otherStudent;
    protected User $supervisorUser;
    protected SupervisorProfile $supervisorProfile;
    protected AcademicTerm $term;

    protected function setUp(): void
    {
        parent::setUp();

        $studentRole    = Role::firstOrCreate(['name' => UserRoleScope::Student->value], ['display_name' => 'Student']);
        $supervisorRole = Role::firstOrCreate(['name' => UserRoleScope::Supervisor->value], ['display_name' => 'Supervisor']);

        $faculty = Faculty::create(['name' => 'كلية الهندسة', 'code' => 'ENG', 'is_active' => true]);
        $department = Department::create(['faculty_id' => $faculty->id, 'name' => 'هندسة الحاسوب', 'code' => 'CE', 'is_active' => true]);

        $this->term = AcademicTerm::create([
            'faculty_id' => $faculty->id,
            'name'       => 'خريف 2026',
            'code'       => 'FALL2026',
            'starts_at'  => Carbon::now()->subMonth(),
            'ends_at'    => Carbon::now()->addMonths(4),
            'is_active'  => true,
        ]);

        $this->supervisorUser = User::factory()->create([
            'role_id'          => $supervisorRole->id,
            'faculty_id'       => $faculty->id,
            'department_id'    => $department->id,
            'university_email' => 'supervisor@iugaza.edu.ps',
        ]);
        $this->supervisorProfile = SupervisorProfile::create([
            'user_id'          => $this->supervisorUser->id,
            'capacity'         => 5,
            'is_accepting'     => true,
        ]);

        $this->student = User::factory()->create([
            'role_id'          => $studentRole->id,
            'faculty_id'       => $faculty->id,
            'department_id'    => $department->id,
            'university_email' => 'student1@iugaza.edu.ps',
        ]);

        $this->leader = User::factory()->create([
            'role_id'          => $studentRole->id,
            'faculty_id'       => $faculty->id,
            'department_id'    => $department->id,
            'university_email' => 'leader@iugaza.edu.ps',
        ]);

        $this->otherStudent = User::factory()->create([
            'role_id'          => $studentRole->id,
            'faculty_id'       => $faculty->id,
            'department_id'    => $department->id,
            'university_email' => 'student2@iugaza.edu.ps',
        ]);
    }

    public function test_user_can_list_notifications_and_unread_count_enforcing_fr32_and_fr32d(): void
    {
        Notification::factory()->create([
            'user_id' => $this->student->id,
            'translation_key' => 'notifications.team_invitation',
            'variables' => ['team_name' => 'فريق الأمل', 'inviter_name' => 'أحمد'],
            'read_at' => null,
        ]);

        Notification::factory()->create([
            'user_id' => $this->student->id,
            'translation_key' => 'notifications.submission_deadline_approaching',
            'variables' => ['stage_title' => 'المخطط الأولي'],
            'read_at' => null,
        ]);

        Notification::factory()->read()->create([
            'user_id' => $this->student->id,
            'translation_key' => 'notifications.evaluation_approved',
            'variables' => ['stage_title' => 'المقدمة'],
        ]);

        // Notification for another user
        Notification::factory()->create([
            'user_id' => $this->otherStudent->id,
        ]);

        $response = $this->actingAs($this->student)
            ->getJson('/api/v1/notifications');

        $response->assertStatus(200)
            ->assertJsonCount(3, 'data')
            ->assertJsonPath('unread_count', 2)
            ->assertJsonStructure([
                'data' => [
                    '*' => [
                        'id',
                        'user_id',
                        'translation_key',
                        'variables',
                        'read_at',
                        'is_read',
                        'created_at',
                    ],
                ],
                'unread_count',
            ]);

        // Unread count endpoint
        $countResponse = $this->actingAs($this->student)
            ->getJson('/api/v1/notifications/unread-count');

        $countResponse->assertStatus(200)
            ->assertJson(['unread_count' => 2]);
    }

    public function test_user_can_filter_notifications_by_unread_status(): void
    {
        Notification::factory()->create([
            'user_id' => $this->student->id,
            'read_at' => null,
        ]);

        Notification::factory()->read()->create([
            'user_id' => $this->student->id,
        ]);

        $response = $this->actingAs($this->student)
            ->getJson('/api/v1/notifications?status=unread');

        $response->assertStatus(200)
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.is_read', false);
    }

    public function test_user_can_mark_single_notification_as_read(): void
    {
        $notification = Notification::factory()->create([
            'user_id' => $this->student->id,
            'read_at' => null,
        ]);

        $response = $this->actingAs($this->student)
            ->postJson("/api/v1/notifications/{$notification->id}/read");

        $response->assertStatus(200)
            ->assertJsonPath('data.is_read', true)
            ->assertJsonPath('unread_count', 0);

        $this->assertNotNull($notification->fresh()->read_at);
    }

    public function test_user_cannot_mark_or_manage_another_user_notification(): void
    {
        $otherNotification = Notification::factory()->create([
            'user_id' => $this->otherStudent->id,
            'read_at' => null,
        ]);

        $response = $this->actingAs($this->student)
            ->postJson("/api/v1/notifications/{$otherNotification->id}/read");

        $response->assertStatus(403);

        $deleteResponse = $this->actingAs($this->student)
            ->deleteJson("/api/v1/notifications/{$otherNotification->id}");

        $deleteResponse->assertStatus(403);
    }

    public function test_user_can_mark_all_notifications_as_read(): void
    {
        Notification::factory()->count(3)->create([
            'user_id' => $this->student->id,
            'read_at' => null,
        ]);

        $response = $this->actingAs($this->student)
            ->postJson('/api/v1/notifications/mark-all-read');

        $response->assertStatus(200)
            ->assertJsonPath('updated_count', 3)
            ->assertJsonPath('unread_count', 0);

        $this->assertEquals(0, Notification::forUser($this->student->id)->unread()->count());
    }

    public function test_user_can_delete_their_notification(): void
    {
        $notification = Notification::factory()->create([
            'user_id' => $this->student->id,
        ]);

        $response = $this->actingAs($this->student)
            ->deleteJson("/api/v1/notifications/{$notification->id}");

        $response->assertStatus(200);

        $this->assertDatabaseMissing('notifications', ['id' => $notification->id]);
    }

    public function test_notification_service_dispatches_real_time_broadcast_event_enforcing_fr32a(): void
    {
        Event::fake([NotificationSent::class]);

        $service = app(NotificationService::class);
        $notification = $service->send(
            $this->student,
            'notifications.new_message',
            ['sender_name' => 'محمد', 'message' => 'مرحباً بالفريق']
        );

        Event::assertDispatched(NotificationSent::class, function ($event) use ($notification) {
            $channels = array_map(fn ($c) => (string) $c, $event->broadcastOn());
            return $event->notification->id === $notification->id &&
                   in_array('private-App.Models.User.' . $this->student->id, $channels);
        });

        $this->assertDatabaseHas('notifications', [
            'id'              => $notification->id,
            'user_id'         => $this->student->id,
            'translation_key' => 'notifications.new_message',
        ]);
    }

    public function test_team_invitation_sends_notification_to_invited_student_enforcing_fr32c(): void
    {
        // Setup registration for leader & student
        SupervisorRegistration::create([
            'student_id'        => $this->leader->id,
            'supervisor_id'     => $this->supervisorProfile->id,
            'academic_term_id'  => $this->term->id,
            'status'            => 'active',
            'registered_at'     => now(),
        ]);
        SupervisorRegistration::create([
            'student_id'        => $this->student->id,
            'supervisor_id'     => $this->supervisorProfile->id,
            'academic_term_id'  => $this->term->id,
            'status'            => 'active',
            'registered_at'     => now(),
        ]);

        $team = Team::create([
            'academic_term_id' => $this->term->id,
            'supervisor_id'    => $this->supervisorProfile->id,
            'leader_id'        => $this->leader->id,
            'name'             => 'فريق الذكاء الاصطناعي',
            'team_size_limit'  => 3,
            'status'           => 'forming',
        ]);

        TeamMember::create([
            'team_id'    => $team->id,
            'student_id' => $this->leader->id,
            'joined_at'  => now(),
        ]);

        // Leader invites student
        $response = $this->actingAs($this->leader)
            ->postJson("/api/v1/teams/{$team->id}/invitations", [
                'invited_student_id' => $this->student->id,
            ]);

        $response->assertStatus(201);

        // Student must have received notification
        $this->assertDatabaseHas('notifications', [
            'user_id'         => $this->student->id,
            'translation_key' => 'notifications.team_invitation',
        ]);
    }
}
