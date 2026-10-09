<?php

namespace Tests\Feature;

use App\Enums\UserRoleScope;
use App\Models\AcademicTerm;
use App\Models\Department;
use App\Models\Faculty;
use App\Models\Role;
use App\Models\User;
use Database\Seeders\AcademicStructureSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AcademicStructureTest extends TestCase
{
    use RefreshDatabase;

    private User $adminUser;
    private User $studentUser;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RoleSeeder::class);
        $this->seed(AcademicStructureSeeder::class);

        $adminRole   = Role::where('name', UserRoleScope::Admin->value)->first();
        $studentRole = Role::where('name', UserRoleScope::Student->value)->first();

        $this->adminUser = User::factory()->active()->create([
            'role_id'          => $adminRole->id,
            'faculty_id'       => 1,
            'university_email' => 'admin_test@iugaza.edu.ps',
        ]);

        $this->studentUser = User::factory()->active()->create([
            'role_id'          => $studentRole->id,
            'faculty_id'       => 1,
            'university_email' => 'student_test@iugaza.edu.ps',
        ]);
    }

    // ─── Faculties Tests ──────────────────────────────────────────────────────

    /** @test */
    public function any_user_can_list_faculties(): void
    {
        $response = $this->getJson('/api/v1/faculties');

        $response->assertOk()
            ->assertJsonStructure([
                'data' => [
                    '*' => ['id', 'name', 'code', 'is_active', 'departments_count'],
                ],
            ]);
    }

    /** @test */
    public function admin_can_create_a_faculty(): void
    {
        $token = $this->adminUser->createToken('test')->plainTextToken;

        $response = $this->withToken($token)
            ->postJson('/api/v1/faculties', [
                'name'      => 'كلية الهندسة',
                'code'      => 'ENG',
                'is_active' => true,
            ]);

        $response->assertStatus(201)
            ->assertJsonPath('data.name', 'كلية الهندسة')
            ->assertJsonPath('data.code', 'ENG');

        $this->assertDatabaseHas('faculties', ['code' => 'ENG']);
    }

    /** @test */
    public function non_admin_cannot_create_a_faculty(): void
    {
        $token = $this->studentUser->createToken('test')->plainTextToken;

        $response = $this->withToken($token)
            ->postJson('/api/v1/faculties', [
                'name'      => 'كلية العلوم',
                'code'      => 'SCI',
                'is_active' => true,
            ]);

        $response->assertStatus(403);
    }

    /** @test */
    public function faculty_creation_validates_duplicate_code(): void
    {
        $token = $this->adminUser->createToken('test')->plainTextToken;

        $response = $this->withToken($token)
            ->postJson('/api/v1/faculties', [
                'name'      => 'كلية تكنولوجيا المعلومات مكررة',
                'code'      => 'IT', // Already seeded in AcademicStructureSeeder
                'is_active' => true,
            ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors('code');
    }

    /** @test */
    public function admin_can_update_a_faculty(): void
    {
        $faculty = Faculty::first();
        $token   = $this->adminUser->createToken('test')->plainTextToken;

        $response = $this->withToken($token)
            ->putJson("/api/v1/faculties/{$faculty->id}", [
                'name'      => 'كلية تكنولوجيا المعلومات المحدثة',
                'code'      => $faculty->code,
                'is_active' => true,
            ]);

        $response->assertOk()
            ->assertJsonPath('data.name', 'كلية تكنولوجيا المعلومات المحدثة');
    }

    // ─── Departments Tests ────────────────────────────────────────────────────

    /** @test */
    public function any_user_can_list_departments(): void
    {
        $faculty = Faculty::first();

        $response = $this->getJson("/api/v1/departments?faculty_id={$faculty->id}");

        $response->assertOk()
            ->assertJsonStructure([
                'data' => [
                    '*' => ['id', 'faculty_id', 'name', 'code', 'is_active'],
                ],
            ]);
    }

    /** @test */
    public function admin_can_create_a_department(): void
    {
        $faculty = Faculty::first();
        $token   = $this->adminUser->createToken('test')->plainTextToken;

        $response = $this->withToken($token)
            ->postJson('/api/v1/departments', [
                'faculty_id' => $faculty->id,
                'name'       => 'قسم علوم الحاسوب',
                'code'       => 'CS',
                'is_active'  => true,
            ]);

        $response->assertStatus(201)
            ->assertJsonPath('data.code', 'CS');

        $this->assertDatabaseHas('departments', ['code' => 'CS', 'faculty_id' => $faculty->id]);
    }

    /** @test */
    public function department_code_must_be_unique_within_the_same_faculty(): void
    {
        $faculty = Faculty::first();
        $token   = $this->adminUser->createToken('test')->plainTextToken;

        // 'CSE' is already seeded for this faculty
        $response = $this->withToken($token)
            ->postJson('/api/v1/departments', [
                'faculty_id' => $faculty->id,
                'name'       => 'قسم مكرر',
                'code'       => 'CSE',
                'is_active'  => true,
            ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors('code');
    }

    // ─── Academic Terms Tests ─────────────────────────────────────────────────

    /** @test */
    public function any_user_can_list_academic_terms(): void
    {
        $response = $this->getJson('/api/v1/academic-terms');

        $response->assertOk()
            ->assertJsonStructure([
                'data' => [
                    '*' => ['id', 'name', 'starts_at', 'ends_at', 'is_active', 'settings'],
                ],
            ]);
    }

    /** @test */
    public function admin_can_create_and_activate_academic_term(): void
    {
        $token = $this->adminUser->createToken('test')->plainTextToken;

        $response = $this->withToken($token)
            ->postJson('/api/v1/academic-terms', [
                'name'      => 'الفصل الدراسي الثاني 2026/2027',
                'starts_at' => '2027-02-01',
                'ends_at'   => '2027-06-30',
                'is_active' => true,
                'team_size' => 4,
            ]);

        $response->assertStatus(201)
            ->assertJsonPath('data.name', 'الفصل الدراسي الثاني 2026/2027')
            ->assertJsonPath('data.is_active', true)
            ->assertJsonPath('data.settings.team_size', 4);

        // Previous term should be deactivated
        $firstTerm = AcademicTerm::where('name', '!=', 'الفصل الدراسي الثاني 2026/2027')->first();
        $this->assertFalse($firstTerm->fresh()->is_active);
    }
}
