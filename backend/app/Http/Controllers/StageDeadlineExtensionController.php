<?php

namespace App\Http\Controllers;

use App\Models\StageDeadlineExtension;
use App\Services\StageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use InvalidArgumentException;

class StageDeadlineExtensionController extends Controller
{
    public function __construct(
        protected StageService $stageService
    ) {}

    /**
     * Coordinator officially extends the deadline of a stage (FR-20أ, US-056).
     */
    public function store(Request $request, int $stageId): JsonResponse
    {
        Gate::authorize('extendStageDeadline');

        $validated = $request->validate([
            'new_due_at' => 'required|date',
            'reason'     => 'nullable|string|max:1000',
        ]);

        try {
            $extension = $this->stageService->extendDeadline(
                $request->user(),
                $stageId,
                $validated['new_due_at'],
                $validated['reason'] ?? null
            );

            return response()->json([
                'message' => 'تم تمديد الموعد النهائي للمرحلة بنجاح وتوثيقه رسمياً.',
                'data'    => $extension,
            ], 201);
        } catch (InvalidArgumentException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }
    }

    /**
     * List all deadline extensions for a stage.
     */
    public function index(int $stageId): JsonResponse
    {
        $extensions = StageDeadlineExtension::with('extendedByUser')
            ->where('stage_id', $stageId)
            ->orderByDesc('created_at')
            ->get();

        return response()->json([
            'data' => $extensions,
        ]);
    }
}
