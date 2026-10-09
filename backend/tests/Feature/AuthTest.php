<?php

namespace Tests\Feature;

use App\Enums\UserRoleScope;
use App\Enums\UserStatus;
use App\Models\PreapprovedStudentId;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Feature tests for the Auth endpoints.
 * Covers: register, login, logout, me.
 * Source: Phase 1.0.2 acceptance criteria.
 */
class AuthTest extends TestCase
{
    use RefreshDatabase;

    private Role $studentRole;
    private Role $adminRole;

    protected function setUp(): void
    {
        parent::setUp();

        // Seed the roles first — required for all tests
        $this->studentRole = Role::factory()->student()->create();
        $this->adminRole   = Role::factory()->admin()->create();

        // Ensure default faculty exists for registration validation (Phase 1.0.3)
        \App\Models\Faculty::create([
            'name'      => 'كلية تكنولوجيا المعلومات',
            'code'      => 'IT',
            'is_active' => true,
        ]);
    }

    // ─── Registration Tests ───────────────────────────────────────────────────

    /** @test */
    public function student_can_register_with_approved_university_id(): void
    {
        // Arrange: add university_id to pre-approved list
        PreapprovedStudentId::create([
            'university_id'    => '220201001',
            'faculty_id'       => 1,          // Mocked until faculties table exists
            'department_id'    => null,
            'academic_term_id' => 1,
            'uploaded_by'      => $this->createAdminUser()->id,
        ]);

        // Act
        $response = $this->postJson('/api/v1/auth/register', [
            'name'                  => 'محمد عبد الله',
            'university_email'      => 'student@iugaza.edu.ps',
            'university_id'         => '220201001',
            'faculty_id'            => 1,
            'password'              => 'password123',
            'password_confirmation' => 'password123',
        ]);

        // Assert
        $response->assertStatus(201)
            ->assertJsonPath('data.university_email', 'student@iugaza.edu.ps')
            ->assertJsonPath('data.status', UserStatus::Pending->value);

        $this->assertDatabaseHas('users', [
            'university_email' => 'student@iugaza.edu.ps',
            'university_id'    => '220201001',
        ]);
    }

    /** @test */
    public function student_cannot_register_with_unapproved_university_id(): void
    {
        $response = $this->postJson('/api/v1/auth/register', [
            'name'                  => 'طالب غير مقبول',
            'university_email'      => 'unknown@iugaza.edu.ps',
            'university_id'         => '999999999',
            'faculty_id'            => 1,
            'password'              => 'password123',
            'password_confirmation' => 'password123',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors('university_id');
    }

    /** @test */
    public function registration_fails_with_duplicate_email(): void
    {
        User::factory()->create([
            'role_id'          => $this->studentRole->id,
            'university_email' => 'duplicate@iugaza.edu.ps',
        ]);

        $response = $this->postJson('/api/v1/auth/register', [
            'name'                  => 'طالب آخر',
            'university_email'      => 'duplicate@iugaza.edu.ps',
            'university_id'         => '123456',
            'faculty_id'            => 1,
            'password'              => 'password123',
            'password_confirmation' => 'password123',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors('university_email');
    }

    // ─── Login Tests ──────────────────────────────────────────────────────────

    /** @test */
    public function active_user_can_login_and_receives_token(): void
    {
        $user = $this->createActiveUser('student@iugaza.edu.ps');

        $response = $this->postJson('/api/v1/auth/login', [
            'university_email' => 'student@iugaza.edu.ps',
            'password'         => 'password',
        ]);

        $response->assertOk()
            ->assertJsonStructure([
                'data' => [
                    'token',
                    'user' => ['id', 'university_email', 'role', 'status'],
                ],
            ]);

        $this->assertNotEmpty($response->json('data.token'));
    }

    /** @test */
    public function pending_user_cannot_login(): void
    {
        User::factory()->create([
            'role_id'          => $this->studentRole->id,
            'university_email' => 'pending@iugaza.edu.ps',
            'password'         => bcrypt('password'),
            'status'           => UserStatus::Pending->value,
        ]);

        $response = $this->postJson('/api/v1/auth/login', [
            'university_email' => 'pending@iugaza.edu.ps',
            'password'         => 'password',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors('university_email');
    }

    /** @test */
    public function login_fails_with_wrong_password(): void
    {
        $this->createActiveUser('student@iugaza.edu.ps');

        $response = $this->postJson('/api/v1/auth/login', [
            'university_email' => 'student@iugaza.edu.ps',
            'password'         => 'wrong-password',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors('university_email');
    }

    /** @test */
    public function login_fails_with_nonexistent_email(): void
    {
        $response = $this->postJson('/api/v1/auth/login', [
            'university_email' => 'nobody@iugaza.edu.ps',
            'password'         => 'password',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors('university_email');
    }

    // ─── Me / Logout Tests ────────────────────────────────────────────────────

    /** @test */
    public function authenticated_user_can_get_their_profile(): void
    {
        $user = $this->createActiveUser('me@iugaza.edu.ps');
        $token = $user->createToken('test')->plainTextToken;

        $response = $this->withToken($token)
            ->getJson('/api/v1/auth/me');

        $response->assertOk()
            ->assertJsonPath('data.id', $user->id)
            ->assertJsonPath('data.university_email', 'me@iugaza.edu.ps');
    }

    /** @test */
    public function authenticated_user_can_logout(): void
    {
        $user  = $this->createActiveUser('logout@iugaza.edu.ps');
        $token = $user->createToken('test')->plainTextToken;

        $response = $this->withToken($token)
            ->postJson('/api/v1/auth/logout');

        $response->assertOk();

        // Assert token was deleted
        $this->assertDatabaseMissing('personal_access_tokens', [
            'tokenable_id' => $user->id,
        ]);

        // Clear in-memory guard cache in test runner
        $this->app['auth']->forgetGuards();

        // Token must no longer work
        $this->withToken($token)
            ->getJson('/api/v1/auth/me')
            ->assertStatus(401);
    }

    /** @test */
    public function unauthenticated_request_to_me_returns_401(): void
    {
        $this->getJson('/api/v1/auth/me')->assertStatus(401);
    }

    /** @test */
    public function sanctum_token_is_revoked_on_new_login(): void
    {
        $user      = $this->createActiveUser('revoke@iugaza.edu.ps');
        $oldToken  = $user->createToken('old-device')->plainTextToken;

        // Login again — old token should be revoked
        $this->postJson('/api/v1/auth/login', [
            'university_email' => 'revoke@iugaza.edu.ps',
            'password'         => 'password',
        ])->assertOk();

        // Old token should now be invalid
        $this->withToken($oldToken)
            ->getJson('/api/v1/auth/me')
            ->assertStatus(401);
    }

    // ─── Helpers ─────────────────────────────────────────────────────────────

    private function createActiveUser(string $email): User
    {
        return User::factory()->active()->create([
            'role_id'          => $this->studentRole->id,
            'university_email' => $email,
            'password'         => bcrypt('password'),
        ]);
    }

    private function createAdminUser(): User
    {
        return User::factory()->active()->create([
            'role_id'          => $this->adminRole->id,
            'university_email' => 'admin@iugaza.edu.ps',
            'password'         => bcrypt('password'),
        ]);
    }
}
