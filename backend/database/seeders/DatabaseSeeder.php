<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     *
     * Run order matters — roles must exist before users are seeded.
     */
    public function run(): void
    {
        $this->call([
            RoleSeeder::class,
            AcademicStructureSeeder::class,
            UserSeeder::class,
            SupervisorSeeder::class,
        ]);
    }
}
