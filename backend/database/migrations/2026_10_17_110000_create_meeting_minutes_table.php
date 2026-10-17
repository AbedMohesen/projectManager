<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     * Schema reference: Database Schema §41 (FR-29, FR-29a, FR-29b, FR-29c).
     */
    public function up(): void
    {
        Schema::create('meeting_minutes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('meeting_id')
                ->constrained('meetings')
                ->onDelete('restrict');
            $table->foreignId('author_id')
                ->constrained('users')
                ->onDelete('restrict');
            $table->text('content');
            $table->text('supervisor_note')->nullable();
            $table->timestampsTz();

            $table->unique('meeting_id', 'uq_meeting_minutes_meeting_id');
            $table->index('author_id', 'idx_meeting_minutes_author');
        });

        // Check constraint: length(btrim(content)) > 0 (PostgreSQL)
        if (DB::getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE meeting_minutes ADD CONSTRAINT chk_meeting_minutes_content_non_empty CHECK (length(btrim(content)) > 0);');
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('meeting_minutes');
    }
};
