<?php

namespace Database\Seeders;

use App\Enums\UserRoleScope;
use App\Models\Role;
use Illuminate\Database\Seeder;

/**
 * Seeds the 5 platform roles defined in SRS v1.3 and the Roles & Permissions matrix.
 * Source: Database Schema §7, §11.
 *
 * This seeder is idempotent (safe to re-run).
 */
class RoleSeeder extends Seeder
{
    public function run(): void
    {
        $roles = [
            [
                'name'         => UserRoleScope::Student->value,
                'display_name' => 'طالب',
            ],
            [
                'name'         => UserRoleScope::TeamLeader->value,
                'display_name' => 'قائد فريق',
            ],
            [
                'name'         => UserRoleScope::Supervisor->value,
                'display_name' => 'مشرف أكاديمي',
            ],
            [
                'name'         => UserRoleScope::Coordinator->value,
                'display_name' => 'منسق الكلية',
            ],
            [
                'name'         => UserRoleScope::Admin->value,
                'display_name' => 'مسؤول النظام',
            ],
        ];

        foreach ($roles as $role) {
            Role::updateOrCreate(
                ['name' => $role['name']],
                ['display_name' => $role['display_name']]
            );
        }

        $this->command->info('✓ تم بذر الأدوار الخمسة بنجاح.');
    }
}
