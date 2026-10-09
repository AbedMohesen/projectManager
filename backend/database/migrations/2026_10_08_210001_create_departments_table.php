<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Creates departments table.
 * Source: Database Schema §4.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('departments', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('faculty_id');
            $table->string('name', 255);
            $table->string('code', 50);
            $table->boolean('is_active')->default(true);
            $table->timestampsTz();

            $table->unique(['faculty_id', 'code'], 'uq_departments_faculty_code');
            $table->index('faculty_id', 'idx_departments_faculty_id');

            $table->foreign('faculty_id')
                ->references('id')->on('faculties')
                ->onDelete('restrict');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('departments');
    }
};
