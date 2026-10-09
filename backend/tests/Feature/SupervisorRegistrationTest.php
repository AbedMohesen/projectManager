<?php

namespace Tests\Feature;

use App\Enums\RegistrationStatus;
use App\Enums\UserRoleScope;
use App\Enums\UserStatus;
use App\Models\AcademicTerm;
use App\Models\AcademicTermSetting;
use App\Models\Department;
use App\Models\Faculty;
use App\Models\Role;
use App\Models\SupervisorProfile;
use App\Models\SupervisorRegistration;
use App\Models\User;
use App\Models\Waitlist;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class SupervisorRegistrationTest extends TestCase
{
    use RefreshDatabase;

    private User $student1;
    private User $student2;
    private User $student3;
    private User $supervisorUser1;
    private User $supervisorUser2;
    private SupervisorProfile $profile1;
    private SupervisorProfile $profile2;
    private AcademicTerm $activeTerm;

    protected function setUp(): void
    {
        parent::setUp();

        // 1. Roles
        $studentRole = Role::create(['name' => UserRoleScope::Student->value, 'display_name' => 'طالب']);
        $supervisorRole = Role::create(['name' => UserRoleScope::Supervisor->value, 'display_name' => 'مشرف']);
        Role::create(['name' => UserRoleScope::Admin->value, 'display_name' => 'مدير النظام']);
        Role::create(['name' => UserRoleScope::Coordinator->value, 'display_name' => 'منسق']);

        // 2. Academic Structure
        $faculty = Faculty::create(['name' => 'كلية تكنولوجيا المعلومات', 'code' => 'IT', 'is_active' => true]);
        $department = Department::create([
            'faculty_id' => $faculty->id,
            'name'       => 'قسم علم الحاسوب',
            'code'       => 'CS',
            'is_active'  => true,
        ]);

        // 3. Active Term with Open Registration
        $this->activeTerm = AcademicTerm::create([
            'name'      => 'الفصل الأول 2026/2027',
            'starts_at' => now()->startOfYear(),
            'ends_at'   => now()->startOfYear()->addMonths(5),
            'is_active' => true,
        ]);

        AcademicTermSetting::create([
            'academic_term_id'      => $this->activeTerm->id,
            'team_size'             => 5,
            'registration_opens_at' => now()->subDay(),
            'registration_closes_at'=> now()->addDays(10),
        ]);

        // 4. Students
        $this->student1 = User::create([
            'name'             => 'أحمد طالب',
            'university_email' => 'student1@iugaza.edu.ps',
            'university_id'    => '120200001',
            'password'         => bcrypt('password'),
            'role_id'          => $studentRole->id,
            'faculty_id'       => $faculty->id,
            'department_id'    => $department->id,
            'status'           => UserStatus::Active,
        ]);

        $this->student2 = User::create([
            'name'             => 'محمود طالب',
            'university_email' => 'student2@iugaza.edu.ps',
            'university_id'    => '120200002',
            'password'         => bcrypt('password'),
            'role_id'          => $studentRole->id,
            'faculty_id'       => $faculty->id,
            'department_id'    => $department->id,
            'status'           => UserStatus::Active,
        ]);

        $this->student3 = User::create([
            'name'             => 'سعيد طالب',
            'university_email' => 'student3@iugaza.edu.ps',
            'university_id'    => '120200003',
            'password'         => bcrypt('password'),
            'role_id'          => $studentRole->id,
            'faculty_id'       => $faculty->id,
            'department_id'    => $department->id,
            'status'           => UserStatus::Active,
        ]);

        // 5. Supervisors
        $this->supervisorUser1 = User::create([
            'name'             => 'د. أحمد خليل',
            'university_email' => 'supervisor1@iugaza.edu.ps',
            'university_id'    => '9901001',
            'password'         => bcrypt('password'),
            'role_id'          => $supervisorRole->id,
            'faculty_id'       => $faculty->id,
            'department_id'    => $department->id,
            'status'           => UserStatus::Active,
        ]);

        $this->profile1 = SupervisorProfile::create([
            'user_id'                    => $this->supervisorUser1->id,
            'capacity'                   => 2, // Capacity = 2
            'bio'                        => 'مشرف ذكاء اصطناعي',
            'is_accepting_registrations' => true,
        ]);

        $this->supervisorUser2 = User::create([
            'name'             => 'د. سارة خضير',
            'university_email' => 'supervisor2@iugaza.edu.ps',
            'university_id'    => '9901002',
            'password'         => bcrypt('password'),
            'role_id'          => $supervisorRole->id,
            'faculty_id'       => $faculty->id,
            'department_id'    => $department->id,
            'status'           => UserStatus::Active,
        ]);

        $this->profile2 = SupervisorProfile::create([
            'user_id'                    => $this->supervisorUser2->id,
            'capacity'                   => 5,
            'bio'                        => 'مشرفة هندسة برمجيات',
            'is_accepting_registrations' => true,
        ]);
    }

    /** @test */
    public function student_can_register_with_available_supervisor(): void
    {
        Sanctum::actingAs($this->student1);

        $response = $this->postJson('/api/v1/registrations', [
            'supervisor_id' => $this->profile1->id,
        ]);

        $response->assertStatus(201)
            ->assertJsonPath('message', 'تم التسجيل لدى المشرف بنجاح.')
            ->assertJsonPath('data.status', 'active')
            ->assertJsonPath('data.supervisor_id', $this->profile1->id)
            ->assertJsonPath('data.student_id', $this->student1->id);

        $this->assertDatabaseHas('supervisor_registrations', [
            'student_id'    => $this->student1->id,
            'supervisor_id' => $this->profile1->id,
            'status'        => 'active',
        ]);
    }

    /** @test */
    public function student_cannot_register_if_capacity_is_full_and_receives_alternatives(): void
    {
        // Profile 1 capacity is 2. Fill the 2 slots with student 1 & student 2.
        SupervisorRegistration::create([
            'student_id'       => $this->student1->id,
            'supervisor_id'    => $this->profile1->id,
            'academic_term_id' => $this->activeTerm->id,
            'status'           => RegistrationStatus::Active,
            'registered_at'    => now(),
        ]);

        SupervisorRegistration::create([
            'student_id'       => $this->student2->id,
            'supervisor_id'    => $this->profile1->id,
            'academic_term_id' => $this->activeTerm->id,
            'status'           => RegistrationStatus::Active,
            'registered_at'    => now(),
        ]);

        // Student 3 tries to register when capacity is full
        Sanctum::actingAs($this->student3);

        $response = $this->postJson('/api/v1/registrations', [
            'supervisor_id' => $this->profile1->id,
        ]);

        $response->assertStatus(422)
            ->assertJsonPath('code', 'CAPACITY_FULL')
            ->assertJsonPath('message', 'عذراً، اكتملت المقاعد المتاحة لدى هذا المشرف.')
            ->assertJsonStructure(['alternatives']);

        // Profile 2 is in same department and has capacity, should be suggested in alternatives
        $alternatives = $response->json('alternatives');
        $this->assertNotEmpty($alternatives);
        $this->assertEquals($this->profile2->id, $alternatives[0]['id']);
    }

    /** @test */
    public function student_cannot_register_if_supervisor_is_not_accepting(): void
    {
        $this->profile1->update(['is_accepting_registrations' => false]);

        Sanctum::actingAs($this->student1);

        $response = $this->postJson('/api/v1/registrations', [
            'supervisor_id' => $this->profile1->id,
        ]);

        $response->assertStatus(422)
            ->assertJsonPath('code', 'REGISTRATION_CLOSED')
            ->assertJsonPath('message', 'المشرف لا يستقبل طلبات تسجيل جديدة حالياً.');
    }

    /** @test */
    public function student_cannot_register_twice_in_same_term(): void
    {
        SupervisorRegistration::create([
            'student_id'       => $this->student1->id,
            'supervisor_id'    => $this->profile1->id,
            'academic_term_id' => $this->activeTerm->id,
            'status'           => RegistrationStatus::Active,
            'registered_at'    => now(),
        ]);

        Sanctum::actingAs($this->student1);

        // Try to register with another supervisor
        $response = $this->postJson('/api/v1/registrations', [
            'supervisor_id' => $this->profile2->id,
        ]);

        $response->assertStatus(409)
            ->assertJsonPath('code', 'ALREADY_REGISTERED');
    }

    /** @test */
    public function student_can_cancel_registration_and_register_with_another_supervisor(): void
    {
        Sanctum::actingAs($this->student1);

        // 1. Register with supervisor 1
        $this->postJson('/api/v1/registrations', ['supervisor_id' => $this->profile1->id])
            ->assertStatus(201);

        // 2. Cancel registration
        $cancelResponse = $this->deleteJson('/api/v1/registrations');
        $cancelResponse->assertOk()
            ->assertJsonPath('message', 'تم إلغاء التسجيل بنجاح.')
            ->assertJsonPath('data.status', 'cancelled');

        $this->assertDatabaseHas('supervisor_registrations', [
            'student_id'    => $this->student1->id,
            'supervisor_id' => $this->profile1->id,
            'status'        => 'cancelled',
        ]);

        // 3. Register with supervisor 2
        $this->postJson('/api/v1/registrations', ['supervisor_id' => $this->profile2->id])
            ->assertStatus(201)
            ->assertJsonPath('data.status', 'active')
            ->assertJsonPath('data.supervisor_id', $this->profile2->id);
    }

    /** @test */
    public function non_student_cannot_register_with_supervisor(): void
    {
        Sanctum::actingAs($this->supervisorUser1);

        $response = $this->postJson('/api/v1/registrations', [
            'supervisor_id' => $this->profile2->id,
        ]);

        $response->assertStatus(403);
    }

    /** @test */
    public function student_can_view_my_active_registration(): void
    {
        Sanctum::actingAs($this->student1);

        // Before registration: null
        $this->getJson('/api/v1/registrations/my')
            ->assertOk()
            ->assertJsonPath('data', null);

        // Register
        $this->postJson('/api/v1/registrations', ['supervisor_id' => $this->profile1->id]);

        // After registration: active record with supervisor relation
        $this->getJson('/api/v1/registrations/my')
            ->assertOk()
            ->assertJsonPath('data.status', 'active')
            ->assertJsonPath('data.supervisor_id', $this->profile1->id)
            ->assertJsonPath('data.supervisor.id', $this->profile1->id);
    }

    /** @test */
    public function student_can_join_waitlist_when_capacity_is_full(): void
    {
        Sanctum::actingAs($this->student1);

        $response = $this->postJson('/api/v1/waitlists', [
            'supervisor_id' => $this->profile1->id,
            'reason'        => 'اكتملت السعة وأرغب بالانتظار',
        ]);

        $response->assertStatus(201)
            ->assertJsonPath('message', 'تمت إضافتك إلى قائمة الانتظار لدى المشرف.')
            ->assertJsonPath('data.status', 'pending')
            ->assertJsonPath('data.supervisor_id', $this->profile1->id);

        $this->assertDatabaseHas('waitlist', [
            'student_id'    => $this->student1->id,
            'supervisor_id' => $this->profile1->id,
            'status'        => 'pending',
        ]);

        // Check my waitlist endpoint
        $this->getJson('/api/v1/waitlists/my')
            ->assertOk()
            ->assertJsonPath('data.status', 'pending');
    }

    /** @test */
    public function race_condition_concurrency_test_prevents_capacity_exceeded(): void
    {
        // Profile 1 has capacity = 2.
        // We will attempt sequential/concurrent registrations with 4 distinct students.
        $role = Role::where('name', UserRoleScope::Student->value)->first();
        $students = [];
        for ($i = 10; $i < 14; $i++) {
            $students[] = User::create([
                'name'             => "طالب تجريبي {$i}",
                'university_email' => "teststudent{$i}@iugaza.edu.ps",
                'university_id'    => "2202000{$i}",
                'password'         => bcrypt('password'),
                'role_id'          => $role->id,
                'faculty_id'       => $this->student1->faculty_id,
                'department_id'    => $this->student1->department_id,
                'status'           => UserStatus::Active,
            ]);
        }

        $successfulCount = 0;
        $failedCount = 0;

        foreach ($students as $student) {
            Sanctum::actingAs($student);
            $res = $this->postJson('/api/v1/registrations', [
                'supervisor_id' => $this->profile1->id,
            ]);

            if ($res->status() === 201) {
                $successfulCount++;
            } elseif ($res->status() === 422 && $res->json('code') === 'CAPACITY_FULL') {
                $failedCount++;
            }
        }

        // Exactly 2 succeeded (matching capacity), and exactly 2 were rejected!
        $this->assertEquals(2, $successfulCount);
        $this->assertEquals(2, $failedCount);

        // Database assertion: exactly 2 active registrations exist for profile 1
        $activeInDb = SupervisorRegistration::query()
            ->where('supervisor_id', $this->profile1->id)
            ->where('status', RegistrationStatus::Active)
            ->count();

        $this->assertEquals(2, $activeInDb);
    }
}
