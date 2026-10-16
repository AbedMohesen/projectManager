<?php

namespace App\Jobs;

use App\Models\AuditLog;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;

/**
 * Handles asynchronous background purge of replaced submission files from object storage (S3).
 * Source: FR-22أ, User Story US-023.
 */
class DeleteOldSubmissionVersionJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public function __construct(
        public int $submissionVersionId,
        public string $storageDisk,
        public string $storageKey,
        public int $actorId,
        public int $submissionId,
        public string $originalFilename
    ) {}

    public function handle(): void
    {
        try {
            if (Storage::disk($this->storageDisk)->exists($this->storageKey)) {
                Storage::disk($this->storageDisk)->delete($this->storageKey);
            }

            AuditLog::create([
                'actor_id'    => $this->actorId,
                'action'      => 'submission_version_purged_storage',
                'entity_type' => 'SubmissionVersion',
                'entity_id'   => (string) $this->submissionVersionId,
                'old_value'   => [
                    'storage_disk'      => $this->storageDisk,
                    'storage_key'       => $this->storageKey,
                    'original_filename' => $this->originalFilename,
                    'submission_id'     => $this->submissionId,
                ],
                'new_value'   => [
                    'purged_from_storage' => true,
                    'purged_at'           => now()->toIso8601String(),
                ],
            ]);
        } catch (\Throwable $e) {
            Log::error('Failed to purge old submission version from storage: ' . $e->getMessage(), [
                'submission_version_id' => $this->submissionVersionId,
                'storage_key'           => $this->storageKey,
            ]);
            throw $e;
        }
    }
}
