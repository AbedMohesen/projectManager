<?php

namespace App\Services;

use App\Enums\RevisionRequestStatus;
use App\Enums\SubmissionStatus;
use App\Enums\SubmissionVersionKind;
use App\Enums\UserRoleScope;
use App\Jobs\DeleteOldSubmissionVersionJob;
use App\Models\AuditLog;
use App\Models\Stage;
use App\Models\Submission;
use App\Models\SubmissionRevisionRequest;
use App\Models\SubmissionVersion;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class SubmissionService
{
    /**
     * Allowed file extensions by category (FR-21ج).
     */
    protected const ALLOWED_EXTENSIONS = [
        // Documents: max 50 MB
        'pdf', 'doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx',
        // Archives: max 500 MB
        'zip', 'rar',
        // Videos: max 1 GB
        'mp4', 'mov',
        // Images: max 50 MB
        'png', 'jpg', 'jpeg',
    ];

    /**
     * Strictly forbidden executable and script extensions (FR-21د).
     */
    protected const FORBIDDEN_EXTENSIONS = [
        'exe', 'bat', 'sh', 'js', 'php', 'py', 'cmd', 'ps1', 'vbs',
        'msi', 'com', 'pif', 'scr', 'bin', 'cgi', 'pl', 'jar',
    ];

    /**
     * Strictly forbidden MIME types (FR-21د).
     */
    protected const FORBIDDEN_MIME_TYPES = [
        'application/x-executable',
        'application/x-msdownload',
        'application/x-sh',
        'application/x-shellscript',
        'application/javascript',
        'text/javascript',
        'application/x-php',
        'text/x-php',
        'text/x-python',
        'application/x-python-code',
        'application/x-dosexec',
        'application/x-elf',
        'application/x-mach-binary',
    ];

    /**
     * Maximum sizes in bytes by category (FR-21).
     */
    protected const MAX_SIZE_DOCS = 52428800;      // 50 MB
    protected const MAX_SIZE_ARCHIVES = 524288000;  // 500 MB
    protected const MAX_SIZE_VIDEOS = 1073741824;  // 1 GB
    protected const MAX_SIZE_IMAGES = 52428800;    // 50 MB

    /**
     * Validate file safety, magic bytes, and size (FR-21, FR-21ج, FR-21د).
     */
    public function validateFileSafety(string $realPath, string $originalFilename, int $sizeBytes): string
    {
        $extension = strtolower(pathinfo($originalFilename, PATHINFO_EXTENSION));

        // 1. Extension check
        if (in_array($extension, self::FORBIDDEN_EXTENSIONS, true)) {
            throw ValidationException::withMessages([
                'file' => ["الملف ذو الامتداد (.{$extension}) محظور تماماً كملف تنفيذي (FR-21د)."],
            ]);
        }

        if (! in_array($extension, self::ALLOWED_EXTENSIONS, true)) {
            throw ValidationException::withMessages([
                'file' => ["الامتداد (.{$extension}) غير مسموح به. الأنواع المسموحة هي المستندات والأرشيف والفيديو والصور (FR-21ج)."],
            ]);
        }

        // 2. Size limit per category (FR-21)
        if (in_array($extension, ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx'], true) && $sizeBytes > self::MAX_SIZE_DOCS) {
            throw ValidationException::withMessages([
                'file' => ['حجم المستندات يجب ألا يتجاوز 50 ميجابايت (FR-21).'],
            ]);
        }

        if (in_array($extension, ['zip', 'rar'], true) && $sizeBytes > self::MAX_SIZE_ARCHIVES) {
            throw ValidationException::withMessages([
                'file' => ['حجم الملف المضغوط يجب ألا يتجاوز 500 ميجابايت (FR-21).'],
            ]);
        }

        if (in_array($extension, ['mp4', 'mov'], true) && $sizeBytes > self::MAX_SIZE_VIDEOS) {
            throw ValidationException::withMessages([
                'file' => ['حجم الفيديو يجب ألا يتجاوز 1 جيجابايت (FR-21).'],
            ]);
        }

        if (in_array($extension, ['png', 'jpg', 'jpeg'], true) && $sizeBytes > self::MAX_SIZE_IMAGES) {
            throw ValidationException::withMessages([
                'file' => ['حجم الصورة يجب ألا يتجاوز 50 ميجابايت (FR-21).'],
            ]);
        }

        // 3. Magic Bytes inspection using finfo (FR-21د)
        $finfo = finfo_open(FILEINFO_MIME_TYPE);
        $detectedMime = finfo_file($finfo, $realPath) ?: 'application/octet-stream';
        finfo_close($finfo);

        foreach (self::FORBIDDEN_MIME_TYPES as $forbiddenMime) {
            if (str_starts_with($detectedMime, $forbiddenMime)) {
                throw ValidationException::withMessages([
                    'file' => ['نوع الملف الفعلي (Magic Bytes) يمثل ملفاً تنفيذياً أو برمجياً محظوراً (FR-21د).'],
                ]);
            }
        }

        // 4. Inspect file header signature bytes
        $handle = fopen($realPath, 'rb');
        $headerBytes = $handle ? fread($handle, 16) : '';
        if ($handle) {
            fclose($handle);
        }

        // Check for DOS/Windows PE executable signature "MZ"
        if (str_starts_with($headerBytes, "MZ")) {
            throw ValidationException::withMessages([
                'file' => ['تم كشف بصمة ملف تنفيذي (MZ header) - التسليم مرفوض (FR-21د).'],
            ]);
        }

        // Check for ELF executable signature "\x7FELF"
        if (str_starts_with($headerBytes, "\x7FELF")) {
            throw ValidationException::withMessages([
                'file' => ['تم كشف بصمة ملف تنفيذي (ELF header) - التسليم مرفوض (FR-21د).'],
            ]);
        }

        // Check for Shell script header "#!"
        if (str_starts_with($headerBytes, "#!")) {
            throw ValidationException::withMessages([
                'file' => ['تم كشف سكربت أوامر تنفيذي - التسليم مرفوض (FR-21د).'],
            ]);
        }

        return $detectedMime;
    }

    /**
     * Submit or revise a deliverable for a stage (FR-19, FR-20, FR-21, FR-22).
     */
    public function submit(User $user, int $stageId, array $data, ?UploadedFile $file = null): Submission
    {
        return DB::transaction(function () use ($user, $stageId, $data, $file) {
            $stage = Stage::with('team.members')->findOrFail($stageId);
            $team = $stage->team;

            // 1. Authorize: user must be an active member of this team or coordinator/admin
            $isMember = $team->members->contains('student_id', $user->id) || $team->leader_id === $user->id;
            $isSupervisor = $team->supervisor && $team->supervisor->user_id === $user->id;
            $isCoordOrAdmin = $user->hasRole(UserRoleScope::Coordinator) || $user->hasRole(UserRoleScope::Admin);

            if (! $isMember && ! $isCoordOrAdmin) {
                throw ValidationException::withMessages([
                    'stage' => ['يحق فقط لأعضاء الفريق المعتمدين رفع تسليمات لهذه المرحلة.'],
                ]);
            }

            // 2. Lock check: FR-23b
            if ($stage->is_locked) {
                throw ValidationException::withMessages([
                    'stage' => ['المرحلة مقفلة حالياً، ولا يمكن رفع تسليمات جديدة إلا بعد تمديد الموعد رسمياً من المنسق (FR-23ب).'],
                ]);
            }

            // 3. Existing submission lock check
            $submission = Submission::where('stage_id', $stageId)
                ->where('team_id', $team->id)
                ->first();

            if ($submission && $submission->status === SubmissionStatus::Locked) {
                throw ValidationException::withMessages([
                    'stage' => ['تم قفل تسليم هذه المرحلة نهائياً ولا يمكن إضافة نسخ جديدة (FR-23ب).'],
                ]);
            }

            // 4. Content requirement (FR-19): at least one of file, text_content, or external_url
            $textContent = isset($data['text_content']) ? trim($data['text_content']) : ($submission?->text_content);
            $externalUrl = isset($data['external_url']) ? trim($data['external_url']) : ($submission?->external_url);

            if (! $file && empty($textContent) && empty($externalUrl) && ! $submission) {
                throw ValidationException::withMessages([
                    'content' => ['يجب تقديم ملف مرفق، أو رابط خارجي، أو نص تسليم داخل المنصة (FR-19).'],
                ]);
            }

            // 5. Late submission calculation (FR-20)
            $isLate = false;
            if ($stage->due_at) {
                $isLate = Carbon::now()->greaterThan($stage->due_at);
            }

            // 6. Create or update Submission master record
            if (! $submission) {
                $submission = Submission::create([
                    'stage_id'     => $stageId,
                    'team_id'      => $team->id,
                    'submitted_by' => $user->id,
                    'status'       => SubmissionStatus::Submitted,
                    'submitted_at' => now(),
                    'is_late'      => $isLate,
                    'text_content' => $textContent ?: null,
                    'external_url' => $externalUrl ?: null,
                ]);

                AuditLog::create([
                    'actor_id'    => $user->id,
                    'action'      => 'submission_created',
                    'entity_type' => 'Submission',
                    'entity_id'   => (string) $submission->id,
                    'old_value'   => null,
                    'new_value'   => [
                        'stage_id'     => $stageId,
                        'team_id'      => $team->id,
                        'is_late'      => $isLate,
                        'submitted_at' => now()->toIso8601String(),
                    ],
                ]);
            } else {
                $oldStatus = $submission->status->value;
                $submission->update([
                    'submitted_by' => $user->id,
                    'status'       => SubmissionStatus::Submitted,
                    'submitted_at' => now(),
                    'is_late'      => $isLate,
                    'text_content' => $textContent ?: null,
                    'external_url' => $externalUrl ?: null,
                ]);

                AuditLog::create([
                    'actor_id'    => $user->id,
                    'action'      => 'submission_updated',
                    'entity_type' => 'Submission',
                    'entity_id'   => (string) $submission->id,
                    'old_value'   => ['status' => $oldStatus],
                    'new_value'   => [
                        'status'       => SubmissionStatus::Submitted->value,
                        'is_late'      => $isLate,
                        'submitted_at' => now()->toIso8601String(),
                    ],
                ]);
            }

            // 7. Handle File Upload and 2-Version Retention Policy (FR-22, FR-22أ)
            if ($file) {
                $this->processUploadedFileVersion($submission, $user, $file);
            }

            // 8. Automatically resolve any open revision requests (FR-23)
            $openRequests = SubmissionRevisionRequest::where('submission_id', $submission->id)
                ->where('status', RevisionRequestStatus::Open)
                ->get();

            foreach ($openRequests as $req) {
                $req->update([
                    'status'      => RevisionRequestStatus::Resolved,
                    'resolved_at' => now(),
                ]);

                AuditLog::create([
                    'actor_id'    => $user->id,
                    'action'      => 'revision_request_resolved',
                    'entity_type' => 'SubmissionRevisionRequest',
                    'entity_id'   => (string) $req->id,
                    'old_value'   => ['status' => 'open'],
                    'new_value'   => [
                        'status'      => 'resolved',
                        'resolved_at' => now()->toIso8601String(),
                    ],
                ]);
            }

            return $submission->fresh([
                'stage',
                'team',
                'versions.createdBy',
                'submittedBy',
                'revisionRequests.requestedBy',
                'latestRevisionRequest.requestedBy',
                'openRevisionRequest.requestedBy',
            ]);
        });
    }

    /**
     * Process uploaded file enforcing 2-version limit and dispatching background S3 purge (FR-22, FR-22أ).
     */
    protected function processUploadedFileVersion(Submission $submission, User $user, UploadedFile $file): SubmissionVersion
    {
        $originalFilename = $file->getClientOriginalName();
        $sizeBytes = $file->getSize();
        $realPath = $file->getRealPath();

        // Safety & Magic Bytes check
        $mimeType = $this->validateFileSafety($realPath, $originalFilename, $sizeBytes);
        $sha256 = hash_file('sha256', $realPath);

        // Store file
        $disk = config('filesystems.default', 'public');
        $storageDir = "submissions/{$submission->team_id}/{$submission->stage_id}";
        $storedPath = $file->store($storageDir, $disk);

        // Fetch existing non-deleted versions
        $existingVersions = SubmissionVersion::where('submission_id', $submission->id)
            ->orderBy('version_number')
            ->get();

        if ($existingVersions->isEmpty()) {
            // Version 1: Original
            return SubmissionVersion::create([
                'submission_id'     => $submission->id,
                'version_number'    => 1,
                'kind'              => SubmissionVersionKind::Original,
                'storage_disk'      => $disk,
                'storage_key'       => $storedPath,
                'original_filename' => $originalFilename,
                'mime_type'         => $mimeType,
                'size_bytes'        => $sizeBytes,
                'sha256'            => $sha256,
                'created_by'        => $user->id,
                'created_at'        => now(),
            ]);
        }

        if ($existingVersions->count() === 1) {
            // Version 2: Latest (Original is preserved)
            return SubmissionVersion::create([
                'submission_id'     => $submission->id,
                'version_number'    => 2,
                'kind'              => SubmissionVersionKind::Latest,
                'storage_disk'      => $disk,
                'storage_key'       => $storedPath,
                'original_filename' => $originalFilename,
                'mime_type'         => $mimeType,
                'size_bytes'        => $sizeBytes,
                'sha256'            => $sha256,
                'created_by'        => $user->id,
                'created_at'        => now(),
            ]);
        }

        // Two versions already exist: original (v1) and previous latest (v2).
        // Under FR-22 & FR-22أ: Max 2 versions allowed (original + latest).
        // We preserve v1 (original), update v2 in-place with new file details,
        // log replaced version metadata in audit_logs, and dispatch background job to purge old file from S3.
        $oldLatest = $existingVersions->firstWhere('kind', SubmissionVersionKind::Latest)
            ?: $existingVersions->where('version_number', 2)->first();

        $oldLatestId = $oldLatest->id;
        $oldLatestDisk = $oldLatest->storage_disk;
        $oldLatestKey = $oldLatest->storage_key;
        $oldLatestFilename = $oldLatest->original_filename;

        AuditLog::create([
            'actor_id'    => $user->id,
            'action'      => 'submission_version_replaced',
            'entity_type' => 'SubmissionVersion',
            'entity_id'   => (string) $oldLatestId,
            'old_value'   => [
                'storage_disk'      => $oldLatestDisk,
                'storage_key'       => $oldLatestKey,
                'original_filename' => $oldLatestFilename,
                'size_bytes'        => $oldLatest->size_bytes,
                'mime_type'         => $oldLatest->mime_type,
            ],
            'new_value'   => [
                'replaced_by_filename' => $originalFilename,
                'size_bytes'           => $sizeBytes,
            ],
        ]);

        $oldLatest->update([
            'kind'              => SubmissionVersionKind::Latest,
            'storage_disk'      => $disk,
            'storage_key'       => $storedPath,
            'original_filename' => $originalFilename,
            'mime_type'         => $mimeType,
            'size_bytes'        => $sizeBytes,
            'sha256'            => $sha256,
            'created_by'        => $user->id,
            'created_at'        => now(),
        ]);

        // Dispatch async S3 deletion via Redis Queue (FR-22a)
        DeleteOldSubmissionVersionJob::dispatch(
            $oldLatestId,
            $oldLatestDisk,
            $oldLatestKey,
            $user->id,
            $submission->id,
            $oldLatestFilename
        );

        return $oldLatest;
    }

    /**
     * Generate presigned upload URL or storage parameters for direct client upload (FR-21ب).
     */
    public function generatePresignedUpload(User $user, int $stageId, string $filename, string $mimeType, int $sizeBytes): array
    {
        $stage = Stage::with('team')->findOrFail($stageId);
        $team = $stage->team;

        $isMember = $team->members()->where('student_id', $user->id)->exists() || $team->leader_id === $user->id;
        $isCoordOrAdmin = $user->hasRole(UserRoleScope::Coordinator) || $user->hasRole(UserRoleScope::Admin);

        if (! $isMember && ! $isCoordOrAdmin) {
            throw ValidationException::withMessages([
                'stage' => ['غير مصرح لك برفع تسليم لهذه المرحلة.'],
            ]);
        }

        if ($stage->is_locked) {
            throw ValidationException::withMessages([
                'stage' => ['المرحلة مقفلة حالياً ولا يمكن بدء رفع جديد (FR-23ب).'],
            ]);
        }

        $extension = strtolower(pathinfo($filename, PATHINFO_EXTENSION));
        if (in_array($extension, self::FORBIDDEN_EXTENSIONS, true)) {
            throw ValidationException::withMessages([
                'filename' => ["امتداد الملف (.{$extension}) محظور تماماً (FR-21د)."],
            ]);
        }

        if (! in_array($extension, self::ALLOWED_EXTENSIONS, true)) {
            throw ValidationException::withMessages([
                'filename' => ["الامتداد (.{$extension}) غير مصرح به (FR-21ج)."],
            ]);
        }

        $uuid = Str::uuid()->toString();
        $safeFilename = Str::slug(pathinfo($filename, PATHINFO_FILENAME)) . '.' . $extension;
        $storageKey = "submissions/{$team->id}/{$stageId}/{$uuid}_{$safeFilename}";
        $disk = config('filesystems.default', 'public');

        $uploadUrl = null;
        if ($disk === 's3') {
            try {
                $client = Storage::disk('s3')->getClient();
                $expiry = now()->addMinutes(30);
                $command = $client->getCommand('PutObject', [
                    'Bucket'      => config('filesystems.disks.s3.bucket'),
                    'Key'         => $storageKey,
                    'ContentType' => $mimeType,
                ]);
                $presignedRequest = $client->createPresignedRequest($command, $expiry);
                $uploadUrl = (string) $presignedRequest->getUri();
            } catch (\Throwable) {
                $uploadUrl = null;
            }
        }

        return [
            'storage_disk' => $disk,
            'storage_key'  => $storageKey,
            'upload_url'   => $uploadUrl,
            'expires_in'   => 1800, // 30 minutes
        ];
    }

    /**
     * Get temporary signed download URL or file stream access (FR-21ب, FR-23أ).
     */
    public function getDownloadAccess(User $user, int $versionId): array
    {
        $version = SubmissionVersion::with('submission.stage.team.supervisor')->findOrFail($versionId);
        $submission = $version->submission;
        $team = $submission->stage->team;

        // Viewing permissions (FR-23أ): Team members, Supervisor, Coordinator, Admin
        $isMember = $team->members()->where('student_id', $user->id)->exists() || $team->leader_id === $user->id;
        $isSupervisor = $team->supervisor && $team->supervisor->user_id === $user->id;
        $isCoordOrAdmin = $user->hasRole(UserRoleScope::Coordinator) || $user->hasRole(UserRoleScope::Admin);

        if (! $isMember && ! $isSupervisor && ! $isCoordOrAdmin) {
            throw ValidationException::withMessages([
                'authorization' => ['غير مصرح لك بتحميل أو استعراض هذا الملف (FR-23أ).'],
            ]);
        }

        $disk = $version->storage_disk;
        $key = $version->storage_key;

        $downloadUrl = null;
        if ($disk === 's3') {
            try {
                $downloadUrl = Storage::disk('s3')->temporaryUrl($key, now()->addMinutes(60));
            } catch (\Throwable) {
                $downloadUrl = null;
            }
        } elseif (Storage::disk($disk)->exists($key)) {
            $downloadUrl = Storage::disk($disk)->url($key);
        }

        return [
            'version'           => $version,
            'download_url'      => $downloadUrl,
            'original_filename' => $version->original_filename,
            'mime_type'         => $version->mime_type,
            'size_bytes'        => $version->size_bytes,
        ];
    }

    /**
     * Get submission details with versions for a stage.
     */
    public function getSubmissionForStage(User $user, int $stageId): ?Submission
    {
        $stage = Stage::with('team.supervisor')->findOrFail($stageId);
        $team = $stage->team;

        $isMember = $team->members()->where('student_id', $user->id)->exists() || $team->leader_id === $user->id;
        $isSupervisor = $team->supervisor && $team->supervisor->user_id === $user->id;
        $isCoordOrAdmin = $user->hasRole(UserRoleScope::Coordinator) || $user->hasRole(UserRoleScope::Admin);

        if (! $isMember && ! $isSupervisor && ! $isCoordOrAdmin) {
            throw ValidationException::withMessages([
                'stage' => ['غير مصرح لك بالاطلاع على تسليمات هذا الفريق (FR-23أ).'],
            ]);
        }

        return Submission::with([
            'stage',
            'team',
            'submittedBy',
            'versions.createdBy',
            'revisionRequests.requestedBy',
            'latestRevisionRequest.requestedBy',
            'openRevisionRequest.requestedBy',
        ])
            ->where('stage_id', $stageId)
            ->where('team_id', $team->id)
            ->first();
    }

    /**
     * Supervisor requests a revision on a deliverable with mandatory notes (FR-23, US-024).
     */
    public function requestRevision(User $supervisor, int $submissionId, string $notes): SubmissionRevisionRequest
    {
        $notes = trim($notes);
        if (empty($notes)) {
            throw ValidationException::withMessages([
                'notes' => ['ملاحظات طلب التعديل إلزامية ولا يمكن أن تكون فارغة (FR-23).'],
            ]);
        }

        return DB::transaction(function () use ($supervisor, $submissionId, $notes) {
            $submission = Submission::with('stage.team.supervisor')->findOrFail($submissionId);
            $team = $submission->stage->team;

            $isSupervisor = $team->supervisor && $team->supervisor->user_id === $supervisor->id;
            $isCoordOrAdmin = $supervisor->hasRole(UserRoleScope::Coordinator) || $supervisor->hasRole(UserRoleScope::Admin);

            if (! $isSupervisor && ! $isCoordOrAdmin) {
                throw ValidationException::withMessages([
                    'authorization' => ['يحق فقط لمشرف الفريق الأكاديمي أو المنسق طلب تعديل على التسليم (FR-23).'],
                ]);
            }

            if ($submission->status === SubmissionStatus::Locked) {
                throw ValidationException::withMessages([
                    'submission' => ['لا يمكن طلب تعديل على تسليم مقفل نهائياً (FR-23ب).'],
                ]);
            }

            // Create revision request record
            $revisionRequest = SubmissionRevisionRequest::create([
                'submission_id' => $submission->id,
                'requested_by'  => $supervisor->id,
                'notes'         => $notes,
                'status'        => RevisionRequestStatus::Open,
            ]);

            // Update submission status to revision_requested
            $oldStatus = $submission->status->value;
            $submission->update([
                'status' => SubmissionStatus::RevisionRequested,
            ]);

            AuditLog::create([
                'actor_id'    => $supervisor->id,
                'action'      => 'revision_requested',
                'entity_type' => 'SubmissionRevisionRequest',
                'entity_id'   => (string) $revisionRequest->id,
                'old_value'   => ['submission_status' => $oldStatus],
                'new_value'   => [
                    'submission_id'     => $submission->id,
                    'notes'             => $notes,
                    'submission_status' => SubmissionStatus::RevisionRequested->value,
                ],
            ]);

            $team = $submission->stage->team;
            $team->loadMissing('activeMembers');
            if ($team && $team->activeMembers) {
                foreach ($team->activeMembers as $member) {
                    app(\App\Services\NotificationService::class)->send(
                        $member->student_id,
                        'notifications.revision_requested',
                        [
                            'stage_title' => $submission->stage->title,
                            'notes'       => $notes,
                        ]
                    );
                }
            }

            return $revisionRequest->fresh(['submission', 'requestedBy']);
        });
    }

    /**
     * Cancel an open revision request.
     */
    public function cancelRevisionRequest(User $user, int $revisionRequestId, ?string $reason = null): SubmissionRevisionRequest
    {
        return DB::transaction(function () use ($user, $revisionRequestId, $reason) {
            $revisionRequest = SubmissionRevisionRequest::with('submission.stage.team.supervisor')->findOrFail($revisionRequestId);
            $submission = $revisionRequest->submission;
            $team = $submission->stage->team;

            $isSupervisor = $team->supervisor && $team->supervisor->user_id === $user->id;
            $isCoordOrAdmin = $user->hasRole(UserRoleScope::Coordinator) || $user->hasRole(UserRoleScope::Admin);

            if (! $isSupervisor && ! $isCoordOrAdmin) {
                throw ValidationException::withMessages([
                    'authorization' => ['غير مصرح لك بإلغاء هذا الطلب.'],
                ]);
            }

            if ($revisionRequest->status !== RevisionRequestStatus::Open) {
                throw ValidationException::withMessages([
                    'status' => ['لا يمكن إلغاء طلب ليس في حالة مفتوح.'],
                ]);
            }

            $revisionRequest->update([
                'status' => RevisionRequestStatus::Cancelled,
            ]);

            // If no other open requests exist, return submission status to submitted
            $otherOpen = SubmissionRevisionRequest::where('submission_id', $submission->id)
                ->where('status', RevisionRequestStatus::Open)
                ->where('id', '!=', $revisionRequest->id)
                ->exists();

            if (! $otherOpen && $submission->status === SubmissionStatus::RevisionRequested) {
                $submission->update([
                    'status' => SubmissionStatus::Submitted,
                ]);
            }

            AuditLog::create([
                'actor_id'    => $user->id,
                'action'      => 'revision_request_cancelled',
                'entity_type' => 'SubmissionRevisionRequest',
                'entity_id'   => (string) $revisionRequest->id,
                'old_value'   => ['status' => 'open'],
                'new_value'   => [
                    'status' => 'cancelled',
                    'reason' => $reason,
                ],
            ]);

            return $revisionRequest->fresh(['submission', 'requestedBy']);
        });
    }

    /**
     * Get all revision requests for a submission (FR-23, FR-23أ).
     */
    public function getRevisionRequests(User $user, int $submissionId): Collection
    {
        $submission = Submission::with('stage.team.supervisor')->findOrFail($submissionId);
        $team = $submission->stage->team;

        $isMember = $team->members()->where('student_id', $user->id)->exists() || $team->leader_id === $user->id;
        $isSupervisor = $team->supervisor && $team->supervisor->user_id === $user->id;
        $isCoordOrAdmin = $user->hasRole(UserRoleScope::Coordinator) || $user->hasRole(UserRoleScope::Admin);

        if (! $isMember && ! $isSupervisor && ! $isCoordOrAdmin) {
            throw ValidationException::withMessages([
                'authorization' => ['غير مصرح لك باستعراض طلبات التعديل لهذا الفريق.'],
            ]);
        }

        return SubmissionRevisionRequest::with('requestedBy')
            ->where('submission_id', $submissionId)
            ->orderByDesc('created_at')
            ->get();
    }
}
