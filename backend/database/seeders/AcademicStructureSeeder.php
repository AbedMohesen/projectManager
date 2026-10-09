<?php

namespace Database\Seeders;

use App\Models\AcademicTerm;
use App\Models\AcademicTermSetting;
use App\Models\Department;
use App\Models\Faculty;
use Illuminate\Database\Seeder;

/**
 * Seeds the initial academic structure (one faculty, one department, one active term).
 * Source: prompt.md Phase 1.0.3 requirements.
 */
class AcademicStructureSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Faculty
        $faculty = Faculty::updateOrCreate(
            ['code' => 'IT'],
            [
                'name'      => 'كلية تكنولوجيا المعلومات',
                'is_active' => true,
            ]
        );

        // 2. Department
        Department::updateOrCreate(
            [
                'faculty_id' => $faculty->id,
                'code'       => 'CSE',
            ],
            [
                'name'      => 'قسم هندسة أنظمة الحاسوب',
                'is_active' => true,
            ]
        );

        // 3. Academic Term & Settings
        $term = AcademicTerm::updateOrCreate(
            ['name' => 'الفصل الدراسي الأول 2026/2027'],
            [
                'starts_at' => now()->startOfYear(),
                'ends_at'   => now()->startOfYear()->addMonths(5),
                'is_active' => true,
            ]
        );

        AcademicTermSetting::updateOrCreate(
            ['academic_term_id' => $term->id],
            [
                'team_size'                => 5,
                'registration_opens_at'    => now()->subDays(5),
                'registration_closes_at'   => now()->addDays(20),
                'team_formation_opens_at'  => now()->addDays(21),
                'team_formation_closes_at' => now()->addDays(35),
            ]
        );

        $this->command->info('✓ تم بذر الهيكل الأكاديمي (الكلية، القسم، والفصل الدراسي) بنجاح.');
    }
}
