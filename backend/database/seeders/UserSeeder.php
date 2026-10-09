<?php

namespace Database\Seeders;

use App\Enums\UserRoleScope;
use App\Enums\UserStatus;
use App\Models\PreapprovedStudentId;
use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class UserSeeder extends Seeder
{
    public function run(): void
    {
        $adminRole = Role::where('name', UserRoleScope::Admin->value)->first();
        $studentRole = Role::where('name', UserRoleScope::Student->value)->first();
        $supervisorRole = Role::where('name', UserRoleScope::Supervisor->value)->first();

        // 1. Admin Account
        $admin = User::updateOrCreate(
            ['university_email' => 'admin@iugaza.edu.ps'],
            [
                'name' => 'د. مسؤول النظام',
                'password' => Hash::make('password123'),
                'role_id' => $adminRole->id,
                'faculty_id' => 1,
                'department_id' => null,
                'university_id' => 'EMP-001',
                'status' => UserStatus::Active->value,
                'email_verified_at' => now(),
            ]
        );

        // 2. Active Student Account
        User::updateOrCreate(
            ['university_email' => 'student@iugaza.edu.ps'],
            [
                'name' => 'محمد أحمد عبد الله',
                'password' => Hash::make('password123'),
                'role_id' => $studentRole->id,
                'faculty_id' => 1,
                'department_id' => null,
                'university_id' => '220201001',
                'status' => UserStatus::Active->value,
                'email_verified_at' => now(),
            ]
        );

        // 3. Supervisor Account
        User::updateOrCreate(
            ['university_email' => 'supervisor@iugaza.edu.ps'],
            [
                'name' => 'د. أحمد خليل (مشرف أكاديمي)',
                'password' => Hash::make('password123'),
                'role_id' => $supervisorRole->id,
                'faculty_id' => 1,
                'department_id' => null,
                'university_id' => 'EMP-002',
                'status' => UserStatus::Active->value,
                'email_verified_at' => now(),
            ]
        );

        // 4. Pre-approved student IDs for testing self-registration
        PreapprovedStudentId::updateOrCreate(
            [
                'university_id' => '220201001',
                'academic_term_id' => 1,
            ],
            [
                'faculty_id' => 1,
                'department_id' => null,
                'uploaded_by' => $admin->id,
            ]
        );

        PreapprovedStudentId::updateOrCreate(
            [
                'university_id' => '220201002',
                'academic_term_id' => 1,
            ],
            [
                'faculty_id' => 1,
                'department_id' => null,
                'uploaded_by' => $admin->id,
            ]
        );

        $this->command->info('✓ تم إنشاء الحسابات التجريبية والأرقام المعتمدة بنجاح.');
    }
}
