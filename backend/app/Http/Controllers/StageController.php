<?php

namespace App\Http\Controllers;

use App\Exceptions\TeamLockedException;
use App\Models\Stage;
use App\Services\StageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use InvalidArgumentException;

class StageController extends Controller
{
    public function __construct(
        protected StageService $stageService
    ) {}

    /**
     * Get operational stages for a team.
     */
    public function index(Request $request, int $teamId): JsonResponse
    {
        $stages = $this->stageService->getTeamStages($teamId);

        return response()->json([
            'data' => $stages,
        ]);
    }

    /**
     * Get single stage details.
     */
    public function show(int $id): JsonResponse
    {
        $stage = Stage::with(['template', 'team.supervisor.user', 'deadlineExtensions.extendedByUser'])
            ->findOrFail($id);

        return response()->json([
            'data' => $stage,
        ]);
    }

    /**
     * Supervisor or Coordinator updates an operational stage (FR-18, FR-18أ, FR-18ب, US-055, US-093).
     */
    public function update(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'name'            => 'sometimes|string|max:255',
            'description'     => 'nullable|string',
            'due_at'          => 'sometimes|date',
            'weight'          => 'nullable|numeric|min:0|max:100',
            'evaluation_type' => 'sometimes|in:pass_fail,numeric',
        ]);

        try {
            $stage = $this->stageService->updateStage($request->user(), $id, $validated);

            return response()->json([
                'message' => 'تم تعديل المرحلة بنجاح وتسجيل التعديل في سجل التدقيق.',
                'data'    => $stage,
            ]);
        } catch (TeamLockedException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        } catch (InvalidArgumentException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }
    }

    /**
     * Lock a stage when completed or closed.
     */
    public function lock(Request $request, int $id): JsonResponse
    {
        $stage = $this->stageService->lockStage($request->user(), $id);

        return response()->json([
            'message' => 'تم قفل المرحلة بنجاح.',
            'data'    => $stage,
        ]);
    }
}
