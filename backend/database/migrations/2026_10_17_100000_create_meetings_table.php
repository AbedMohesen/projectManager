<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     * Schema reference: Database Schema §40 (FR-28, FR-28a, FR-28b, FR-28c).
     */
    public function up(): void
    {
        Schema::create('meetings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('team_id')
                ->constrained('teams')
                ->onDelete('restrict');
            $table->foreignId('supervisor_id')
                ->constrained('supervisor_profiles')
                ->onDelete('restrict');
            $table->string('title', 255);
            $table->timestampTz('starts_at');
            $table->timestampTz('ends_at');
            $table->text('meeting_url')->nullable();
            $table->string('status', 30)->default('scheduled'); // scheduled, cancelled, completed
            $table->timestampTz('cancelled_at')->nullable();
            $table->timestampsTz();

            $table->index(['team_id', 'starts_at'], 'idx_meetings_team_starts');
            $table->index(['supervisor_id', 'starts_at'], 'idx_meetings_supervisor_starts');
        });

        // Check constraint: ends_at > starts_at (PostgreSQL)
        if (DB::getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE meetings ADD CONSTRAINT chk_meetings_ends_after_starts CHECK (ends_at > starts_at);');
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('meetings');
    }
};
