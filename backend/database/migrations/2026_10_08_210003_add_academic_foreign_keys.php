<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Adds foreign keys linking users and preapproved_student_ids
 * to faculties, departments, and academic_terms.
 * Source: Database Schema §4, §12, §13.
 */
return new class extends Migration
{
    public function up(): void
    {
        // Add foreign keys if supported by driver
        if (DB::getDriverName() === 'pgsql') {
            Schema::table('users', function (Blueprint $table) {
                $table->foreign('faculty_id')
                    ->references('id')->on('faculties')
                    ->onDelete('restrict');

                $table->foreign('department_id')
                    ->references('id')->on('departments')
                    ->onDelete('restrict');
            });

            Schema::table('preapproved_student_ids', function (Blueprint $table) {
                $table->foreign('faculty_id')
                    ->references('id')->on('faculties')
                    ->onDelete('restrict');

                $table->foreign('department_id')
                    ->references('id')->on('departments')
                    ->onDelete('restrict');

                $table->foreign('academic_term_id')
                    ->references('id')->on('academic_terms')
                    ->onDelete('restrict');
            });
        }
    }

    public function down(): void
    {
        if (DB::getDriverName() === 'pgsql') {
            Schema::table('preapproved_student_ids', function (Blueprint $table) {
                $table->dropForeign(['academic_term_id']);
                $table->dropForeign(['department_id']);
                $table->dropForeign(['faculty_id']);
            });

            Schema::table('users', function (Blueprint $table) {
                $table->dropForeign(['department_id']);
                $table->dropForeign(['faculty_id']);
            });
        }
    }
};
