<?php

namespace Tests\Feature;

use App\Enums\UserRoleScope;
use App\Models\Department;
use App\Models\Faculty;
use App\Models\Role;
use App\Models\SupervisorCapacityHistory;
use App\Models\SupervisorProfile;
use App\Models\Tag;
use App\Models\User;
use Database\Seeders\AcademicStructureSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SupervisorTest extends TestCase
{
    use RefreshDatabase;

    private User $adminUser;
    private User $coordinatorUser;
    private User $supervisorUser1;
    private User $supervisorUser2;
    private User $studentUser;
    private SupervisorProfile $profile1;
    private SupervisorProfile $profile2;
    private Tag $aiTag;
    private Tag $webTag;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RoleSeeder::class);
        $this->seed(AcademicStructureSeeder::class);

        $adminRole       = Role::where('name', UserRoleScope::Admin->value)->first();
        $coordinatorRole = Role::where('name', UserRoleScope::Coordinator->value)->first();
        $supervisorRole  = Role::where('name', UserRoleScope::Supervisor->value)->first();
        $studentRole     = Role::where('name', UserRoleScope::Student->value)->first();

        $faculty    = Faculty::first();
        $department = Department::first();

        $this->adminUser = User::factory()->active()->create([
            'role_id'          => $adminRole->id,
            'faculty_id'       => $faculty->id,
            'university_email' => 'admin_test@iugaza.edu.ps',
        ]);

        $this->coordinatorUser = User::factory()->active()->create([
            'role_id'          => $coordinatorRole->id,
            'faculty_id'       => $faculty->id,
            'department_id'    => $department->id,
            'university_email' => 'coordinator_test@iugaza.edu.ps',
        ]);

        $this->supervisorUser1 = User::factory()->active()->create([
            'name'             => 'د. أحمد خليل',
            'role_id'          => $supervisorRole->id,
            'faculty_id'       => $faculty->id,
            'department_id'    => $department->id,
            'university_email' => 'sup1_test@iugaza.edu.ps',
        ]);

        $this->supervisorUser2 = User::factory()->active()->create([
            'name'             => 'د. رامي النجار',
            'role_id'          => $supervisorRole->id,
            'faculty_id'       => $faculty->id,
            'department_id'    => $department->id,
            'university_email' => 'sup2_test@iugaza.edu.ps',
        ]);

        $this->studentUser = User::factory()->active()->create([
            'role_id'          => $studentRole->id,
            'faculty_id'       => $faculty->id,
            'department_id'    => $department->id,
            'university_email' => 'student_test@iugaza.edu.ps',
        ]);

        $this->aiTag = Tag::create(['name' => 'الذكاء الاصطناعي']);
        $this->webTag = Tag::create(['name' => 'تطوير الويب']);

        $this->profile1 = SupervisorProfile::create([
            'user_id'                    => $this->supervisorUser1->id,
            'capacity'                   => 10,
            'bio'                        => 'أستاذ هندسة برمجيات وتطبيقات ويب سحابية',
            'is_accepting_registrations' => true,
        ]);
        $this->profile1->tags()->attach($this->webTag->id);

        $this->profile2 = SupervisorProfile::create([
            'user_id'                    => $this->supervisorUser2->id,
            'capacity'                   => 8,
            'bio'                        => 'باحث في الذكاء الاصطناعي وتعلم الآلة',
            'is_accepting_registrations' => false,
        ]);
        $this->profile2->tags()->attach($this->aiTag->id);
    }

    // ─── Browsing & Filtering Tests ───────────────────────────────────────────

    /** @test */
    public function any_user_can_list_supervisors_with_tags(): void
    {
        $response = $this->getJson('/api/v1/supervisors');

        $response->assertOk()
            ->assertJsonStructure([
                'data' => [
                    '*' => [
                        'id',
                        'user_id',
                        'capacity',
                        'bio',
                        'is_accepting_registrations',
                        'user' => ['id', 'name', 'university_email'],
                        'tags' => [
                            '*' => ['id', 'name'],
                        ],
                    ],
                ],
            ]);

        $this->assertCount(2, $response->json('data'));
    }

    /** @test */
    public function user_can_filter_supervisors_by_tag(): void
    {
        $response = $this->getJson('/api/v1/supervisors?tag_id=' . $this->aiTag->id);

        $response->assertOk();
        $data = $response->json('data');

        $this->assertCount(1, $data);
        $this->assertEquals($this->profile2->id, $data[0]['id']);
    }

    /** @test */
    public function user_can_search_supervisors_by_name_or_keyword(): void
    {
        $response = $this->getJson('/api/v1/supervisors?search=رامي');

        $response->assertOk();
        $data = $response->json('data');

        $this->assertCount(1, $data);
        $this->assertEquals($this->profile2->id, $data[0]['id']);
    }

    /** @test */
    public function user_can_filter_supervisors_by_accepting_status(): void
    {
        $response = $this->getJson('/api/v1/supervisors?is_accepting_registrations=1');

        $response->assertOk();
        $data = $response->json('data');

        $this->assertCount(1, $data);
        $this->assertEquals($this->profile1->id, $data[0]['id']);
    }

    /** @test */
    public function user_can_view_single_supervisor_profile(): void
    {
        $response = $this->getJson("/api/v1/supervisors/{$this->profile1->id}");

        $response->assertOk()
            ->assertJsonPath('data.id', $this->profile1->id)
            ->assertJsonPath('data.capacity', 10)
            ->assertJsonPath('data.is_accepting_registrations', true)
            ->assertJsonPath('data.tags.0.name', 'تطوير الويب');
    }

    /** @test */
    public function supervisor_receives_supervisor_profile_id_in_me_response(): void
    {
        $response = $this->actingAs($this->supervisorUser1)
            ->getJson('/api/v1/auth/me');

        $response->assertOk()
            ->assertJsonPath('data.supervisor_profile_id', $this->profile1->id);
    }

    // ─── Profile Update & Authorization Tests ─────────────────────────────────

    /** @test */
    public function supervisor_can_update_their_own_bio_and_status(): void
    {
        $response = $this->actingAs($this->supervisorUser1)
            ->putJson("/api/v1/supervisors/{$this->profile1->id}", [
                'bio'                        => 'نبذة محدثة عن المشرف',
                'is_accepting_registrations' => false,
            ]);

        $response->assertOk()
            ->assertJsonPath('data.bio', 'نبذة محدثة عن المشرف')
            ->assertJsonPath('data.is_accepting_registrations', false);

        $this->assertDatabaseHas('supervisor_profiles', [
            'id'                         => $this->profile1->id,
            'bio'                        => 'نبذة محدثة عن المشرف',
            'is_accepting_registrations' => false,
        ]);
    }

    /** @test */
    public function supervisor_cannot_update_another_supervisor_profile(): void
    {
        $response = $this->actingAs($this->supervisorUser1)
            ->putJson("/api/v1/supervisors/{$this->profile2->id}", [
                'bio' => 'محاولة تعديل غير مصرح بها',
            ]);

        $response->assertForbidden();
    }

    /** @test */
    public function student_cannot_update_supervisor_profile(): void
    {
        $response = $this->actingAs($this->studentUser)
            ->putJson("/api/v1/supervisors/{$this->profile1->id}", [
                'bio' => 'محاولة تعديل من طالب',
            ]);

        $response->assertForbidden();
    }

    // ─── Tag Management Tests ─────────────────────────────────────────────────

    /** @test */
    public function supervisor_can_add_tag_to_their_profile(): void
    {
        $response = $this->actingAs($this->supervisorUser1)
            ->postJson("/api/v1/supervisors/{$this->profile1->id}/tags", [
                'name' => 'الأمن السيبراني',
            ]);

        $response->assertCreated()
            ->assertJsonPath('data.name', 'الأمن السيبراني');

        $this->assertTrue(
            $this->profile1->fresh()->tags()->where('name', 'الأمن السيبراني')->exists()
        );
    }

    /** @test */
    public function adding_duplicate_tag_is_handled_cleanly(): void
    {
        // Add existing tag 'تطوير الويب' which is already attached
        $response = $this->actingAs($this->supervisorUser1)
            ->postJson("/api/v1/supervisors/{$this->profile1->id}/tags", [
                'tag_id' => $this->webTag->id,
            ]);

        $response->assertCreated();
        $this->assertCount(1, $this->profile1->fresh()->tags);
    }

    /** @test */
    public function supervisor_can_remove_tag_from_their_profile(): void
    {
        $response = $this->actingAs($this->supervisorUser1)
            ->deleteJson("/api/v1/supervisors/{$this->profile1->id}/tags/{$this->webTag->id}");

        $response->assertOk();
        $this->assertFalse(
            $this->profile1->fresh()->tags()->where('tags.id', $this->webTag->id)->exists()
        );
    }

    // ─── Capacity & Audit History Tests ───────────────────────────────────────

    /** @test */
    public function coordinator_can_update_supervisor_capacity_and_history_is_recorded(): void
    {
        $response = $this->actingAs($this->coordinatorUser)
            ->postJson("/api/v1/supervisors/{$this->profile1->id}/capacity", [
                'capacity' => 15,
            ]);

        $response->assertOk()
            ->assertJsonPath('data.capacity', 15);

        $this->assertDatabaseHas('supervisor_profiles', [
            'id'       => $this->profile1->id,
            'capacity' => 15,
        ]);

        $this->assertDatabaseHas('supervisor_capacity_histories', [
            'supervisor_profile_id' => $this->profile1->id,
            'old_capacity'          => 10,
            'new_capacity'          => 15,
            'changed_by'            => $this->coordinatorUser->id,
        ]);
    }

    /** @test */
    public function supervisor_cannot_change_their_own_capacity_without_permission(): void
    {
        $response = $this->actingAs($this->supervisorUser1)
            ->postJson("/api/v1/supervisors/{$this->profile1->id}/capacity", [
                'capacity' => 20,
            ]);

        $response->assertForbidden();
    }

    /** @test */
    public function capacity_must_be_positive_integer(): void
    {
        $response = $this->actingAs($this->coordinatorUser)
            ->postJson("/api/v1/supervisors/{$this->profile1->id}/capacity", [
                'capacity' => 0,
            ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['capacity']);
    }

    /** @test */
    public function user_can_view_capacity_history(): void
    {
        SupervisorCapacityHistory::create([
            'supervisor_profile_id' => $this->profile1->id,
            'old_capacity'          => 10,
            'new_capacity'          => 15,
            'changed_by'            => $this->coordinatorUser->id,
        ]);

        $response = $this->actingAs($this->studentUser)
            ->getJson("/api/v1/supervisors/{$this->profile1->id}/capacity-history");

        $response->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.old_capacity', 10)
            ->assertJsonPath('data.0.new_capacity', 15);
    }

    /** @test */
    public function any_user_can_list_all_available_tags(): void
    {
        $response = $this->getJson('/api/v1/tags');

        $response->assertOk()
            ->assertJsonCount(2, 'data');
    }
}
