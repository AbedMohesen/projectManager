<?php

namespace App\Http\Controllers;

use App\Services\SubmissionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class SubmissionController extends Controller
{
    public function __construct(
        protected SubmissionService $submissionService
    ) {}

    /**
     * Submit or revise a deliverable for a stage (FR-19, FR-20, FR-21, FR-22).
     */
    public function store(Request $request, int $stageId): JsonResponse
    {
        $request->validate([
            'file'         => ['nullable', 'file'],
            'text_content' => ['nullable', 'string', 'max:10000'],
            'external_url' => ['nullable', 'url', 'max:2048'],
        ]);

        $submission = $this->submissionService->submit(
            $request->user(),
            $stageId,
            $request->only(['text_content', 'external_url']),
            $request->file('file')
        );

        return response()->json([
            'message' => 'تم حفظ التسليم بنجاح.',
            'data'    => $submission,
        ], 201);
    }

    /**
     * Get submission details and versions for a stage.
     */
    public function show(Request $request, int $stageId): JsonResponse
    {
        $submission = $this->submissionService->getSubmissionForStage($request->user(), $stageId);

        return response()->json([
            'data' => $submission,
        ]);
    }

    /**
     * Generate presigned URL for direct S3 upload (FR-21ب).
     */
    public function presignedUpload(Request $request, int $stageId): JsonResponse
    {
        $request->validate([
            'filename'   => ['required', 'string', 'max:255'],
            'mime_type'  => ['required', 'string', 'max:150'],
            'size_bytes' => ['required', 'integer', 'min:1'],
        ]);

        $result = $this->submissionService->generatePresignedUpload(
            $request->user(),
            $stageId,
            $request->string('filename'),
            $request->string('mime_type'),
            $request->integer('size_bytes')
        );

        return response()->json([
            'data' => $result,
        ]);
    }

    /**
     * Download or retrieve signed URL for a submission version (FR-21ب, FR-23أ).
     */
    public function download(Request $request, int $versionId)
    {
        $result = $this->submissionService->getDownloadAccess($request->user(), $versionId);

        if ($request->wantsJson() || $request->query('json')) {
            return response()->json([
                'data' => $result,
            ]);
        }

        if (! empty($result['download_url'])) {
            return redirect()->away($result['download_url']);
        }

        // Direct stream fallback from local/public disk
        $version = $result['version'];
        if (\Illuminate\Support\Facades\Storage::disk($version->storage_disk)->exists($version->storage_key)) {
            return \Illuminate\Support\Facades\Storage::disk($version->storage_disk)
                ->download($version->storage_key, $version->original_filename);
        }

        return response()->json(['message' => 'الملف غير موجود في وحدة التخزين.'], 404);
    }
}
