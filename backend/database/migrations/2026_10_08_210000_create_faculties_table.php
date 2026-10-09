<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Creates faculties table.
 * Source: Database Schema §3.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('faculties', function (Blueprint $table) {
            $table->id();
            $table->string('name', 255);
            $table->string('code', 50)->unique();
            $table->boolean('is_active')->default(true);
            $table->timestampsTz();

            $table->index('is_active', 'idx_faculties_is_active');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('faculties');
    }
};
