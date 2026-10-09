<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Migration for supervisor_profile_tag pivot table.
 * Source: Database Schema §16, FR-05, FR-06.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('supervisor_profile_tag', function (Blueprint $table) {
            $table->foreignId('supervisor_profile_id')
                ->constrained('supervisor_profiles')
                ->onDelete('cascade');
            $table->foreignId('tag_id')
                ->constrained('tags')
                ->onDelete('cascade');
            $table->timestampTz('created_at')->useCurrent();

            $table->primary(['supervisor_profile_id', 'tag_id']);
            $table->index('tag_id', 'idx_supervisor_profile_tag_tag_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('supervisor_profile_tag');
    }
};
