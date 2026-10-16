<?php

namespace App\Http\Controllers;

use App\Services\SubmissionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SubmissionRevisionRequestController extends Controller
{
    public function __construct(
        protected SubmissionService $submissionService
    ) {}

    /**
     * Supervisor creates a revision request with mandatory notes (FR-23, US-024).
     */
    public function store(Request $request, int $submissionId): JsonResponse
    {
        $request->validate([
            'notes' => ['required', 'string', 'min:1', 'max:5000'],
        ], [
            'notes.required' => 'ملاحظات طلب التعديل إلزامية (FR-23).',
        ]);

        $revisionRequest = $this->submissionService->requestRevision(
            $request->user(),
            $submissionId,
            $request->string('notes')
        );

        return response()->json([
            'message' => 'تم إنشاء طلب التعديل وإشعار الفريق بنجاح.',
            'data'    => $revisionRequest,
        ], 201);
    }

    /**
     * List all revision requests for a submission (FR-23أ).
     */
    public function index(Request $request, int $submissionId): JsonResponse
    {
        $requests = $this->submissionService->getRevisionRequests(
            $request->user(),
            $submissionId
        );

        return response()->json([
            'data' => $requests,
        ]);
    }

    /**
     * Cancel an open revision request.
     */
    public function cancel(Request $request, int $id): JsonResponse
    {
        $request->validate([
            'reason' => ['nullable', 'string', 'max:1000'],
        ]);

        $revisionRequest = $this->submissionService->cancelRevisionRequest(
            $request->user(),
            $id,
            $request->input('reason')
        );

        return response()->json([
            'message' => 'تم إلغاء طلب التعديل بنجاح.',
            'data'    => $revisionRequest,
        ]);
    }
}
