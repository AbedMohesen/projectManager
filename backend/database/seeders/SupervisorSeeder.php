<?php

namespace Database\Seeders;

use App\Enums\UserRoleScope;
use App\Enums\UserStatus;
use App\Models\Department;
use App\Models\Faculty;
use App\Models\Role;
use App\Models\SupervisorCapacityHistory;
use App\Models\SupervisorProfile;
use App\Models\Tag;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

/**
 * Seeder for Research Tags, Supervisor Profiles, and Initial Capacity Histories.
 * Source: Database Schema §14, §15, §16, §17.
 */
class SupervisorSeeder extends Seeder
{
    public function run(): void
    {
        $admin = User::where('university_email', 'admin@iugaza.edu.ps')->first();
        $supervisorRole = Role::where('name', UserRoleScope::Supervisor->value)->first();
        $faculty = Faculty::first();
        $department = Department::first();

        // 1. Seed Tags
        $tagNames = [
            'الذكاء الاصطناعي وتعلم الآلة',
            'تطوير تطبيقات الويب والسحاب',
            'أمن المعلومات والأمن السيبراني',
            'إنترنت الأشياء والنظم المدمجة',
            'الحوسبة السحابية وهندسة الأنظمة',
            'معالجة اللغات الطبيعية',
            'رؤية الحاسوب والتعرف على الأنماط',
            'هندسة البرمجيات المعمارية',
        ];

        $createdTags = [];
        foreach ($tagNames as $name) {
            $createdTags[$name] = Tag::firstOrCreate(['name' => $name]);
        }

        // 2. Ensure primary supervisor has profile
        $supervisor1 = User::where('university_email', 'supervisor@iugaza.edu.ps')->first();
        if ($supervisor1) {
            $profile1 = SupervisorProfile::updateOrCreate(
                ['user_id' => $supervisor1->id],
                [
                    'capacity'                   => 12,
                    'bio'                        => 'أستاذ مشارك متخصص في أبحاث هندسة البرمجيات، الأنظمة الموزعة، وتطبيقات الويب السحابية ذات الأداء العالي.',
                    'is_accepting_registrations' => true,
                ]
            );

            $profile1->tags()->sync([
                $createdTags['تطوير تطبيقات الويب والسحاب']->id,
                $createdTags['هندسة البرمجيات المعمارية']->id,
                $createdTags['الحوسبة السحابية وهندسة الأنظمة']->id,
            ]);

            SupervisorCapacityHistory::firstOrCreate(
                [
                    'supervisor_profile_id' => $profile1->id,
                    'new_capacity'          => 12,
                ],
                [
                    'old_capacity' => null,
                    'changed_by'   => $admin?->id ?? $supervisor1->id,
                ]
            );
        }

        // 3. Create a second supervisor in AI/CV
        $supervisor2 = User::updateOrCreate(
            ['university_email' => 'supervisor2@iugaza.edu.ps'],
            [
                'name'              => 'د. رامي النجار (أستاذ الذكاء الاصطناعي)',
                'password'          => Hash::make('password123'),
                'role_id'           => $supervisorRole->id,
                'faculty_id'        => $faculty?->id ?? 1,
                'department_id'     => $department?->id,
                'university_id'     => 'EMP-003',
                'status'            => UserStatus::Active->value,
                'email_verified_at' => now(),
            ]
        );

        $profile2 = SupervisorProfile::updateOrCreate(
            ['user_id' => $supervisor2->id],
            [
                'capacity'                   => 9,
                'bio'                        => 'باحث متخصص في خوارزميات الذكاء الاصطناعي، تعلم الآلة، وتطبيقات رؤية الحاسوب ومعالجة اللغات الطبيعية.',
                'is_accepting_registrations' => true,
            ]
        );

        $profile2->tags()->sync([
            $createdTags['الذكاء الاصطناعي وتعلم الآلة']->id,
            $createdTags['معالجة اللغات الطبيعية']->id,
            $createdTags['رؤية الحاسوب والتعرف على الأنماط']->id,
        ]);

        SupervisorCapacityHistory::firstOrCreate(
            [
                'supervisor_profile_id' => $profile2->id,
                'new_capacity'          => 9,
            ],
            [
                'old_capacity' => null,
                'changed_by'   => $admin?->id ?? $supervisor2->id,
            ]
        );

        // 4. Create a third supervisor in Cybersecurity / IoT
        $supervisor3 = User::updateOrCreate(
            ['university_email' => 'supervisor3@iugaza.edu.ps'],
            [
                'name'              => 'د. سارة خضير (أمن الأنظمة والشبكات)',
                'password'          => Hash::make('password123'),
                'role_id'           => $supervisorRole->id,
                'faculty_id'        => $faculty?->id ?? 1,
                'department_id'     => $department?->id,
                'university_id'     => 'EMP-004',
                'status'            => UserStatus::Active->value,
                'email_verified_at' => now(),
            ]
        );

        $profile3 = SupervisorProfile::updateOrCreate(
            ['user_id' => $supervisor3->id],
            [
                'capacity'                   => 15,
                'bio'                        => 'أستاذة مساعدة في الأمن السيبراني، أمن النظم المدمجة، وإنترنت الأشياء وتشفير البيانات الحساسة.',
                'is_accepting_registrations' => false, // Currently closed to test filtering
            ]
        );

        $profile3->tags()->sync([
            $createdTags['أمن المعلومات والأمن السيبراني']->id,
            $createdTags['إنترنت الأشياء والنظم المدمجة']->id,
        ]);

        SupervisorCapacityHistory::firstOrCreate(
            [
                'supervisor_profile_id' => $profile3->id,
                'new_capacity'          => 15,
            ],
            [
                'old_capacity' => null,
                'changed_by'   => $admin?->id ?? $supervisor3->id,
            ]
        );
    }
}
