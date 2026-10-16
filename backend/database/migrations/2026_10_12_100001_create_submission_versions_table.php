<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     * Schema reference: Graduation Project Platform v1.3 §33.
     */
    public function up(): void
    {
        Schema::create('submission_versions', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('submission_id');
            $table->smallInteger('version_number');
            $table->string('kind', 20)->default('original'); // 'original' or 'latest'
            $table->string('storage_disk', 50)->default('public');
            $table->text('storage_key');
            $table->string('original_filename', 255);
            $table->string('mime_type', 150);
            $table->bigInteger('size_bytes');
            $table->char('sha256', 64)->nullable();
            $table->unsignedBigInteger('created_by');
            $table->timestampTz('created_at')->useCurrent();
            $table->softDeletesTz();

            $table->foreign('submission_id')
                ->references('id')->on('submissions')
                ->onDelete('restrict');

            $table->foreign('created_by')
                ->references('id')->on('users')
                ->onDelete('restrict');

            $table->unique(['submission_id', 'version_number'], 'uq_submission_versions_number');
            $table->index(['submission_id', 'created_at'], 'idx_submission_versions_submission_created');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('submission_versions');
    }
};
