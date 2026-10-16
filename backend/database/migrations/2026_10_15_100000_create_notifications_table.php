<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Notifications Table Migration (Phase 1.1.5, FR-32, FR-32a, FR-32d, Schema §42).
 * Stores in-platform real-time notifications with translation keys and variables.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('notifications', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->unsignedBigInteger('user_id');
            $table->string('translation_key', 255);
            $table->json('variables')->default('{}');
            $table->timestampTz('read_at')->nullable();
            $table->timestampsTz();

            $table->foreign('user_id')
                ->references('id')->on('users')
                ->cascadeOnDelete();

            $table->index(['user_id', 'read_at', 'created_at'], 'idx_notifications_user_read_created');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('notifications');
    }
};
