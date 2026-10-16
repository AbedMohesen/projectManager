<?php

namespace App\Http\Controllers;

use App\Services\EvaluationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class EvaluationController extends Controller
{
    public function __construct(
        protected EvaluationService $evaluationService
    ) {}

    /**
     * Store or update stage evaluation by the supervisor (FR-24, FR-25).
     */
    public function store(Request $request, int $stageId): JsonResponse
    {
        $validated = $request->validate([
            'score_numeric' => ['nullable'],
            'pass_fail'     => ['nullable'],
            'comments'      => ['nullable', 'string', 'max:5000'],
            'status'        => ['nullable', 'string', 'in:draft,approved,revised'],
        ]);

        $evaluation = $this->evaluationService->evaluate($request->user(), $stageId, $validated);

        return response()->json([
            'message' => $evaluation->isApproved() ? 'تم اعتماد التقييم بنجاح.' : 'تم حفظ مسودة التقييم بنجاح.',
            'data'    => $evaluation,
        ], 200);
    }

    /**
     * Show evaluation for a given stage (FR-26).
     */
    public function show(Request $request, int $stageId): JsonResponse
    {
        $evaluation = $this->evaluationService->getEvaluationForStage($request->user(), $stageId);

        return response()->json([
            'data' => $evaluation,
        ]);
    }

    /**
     * Approve draft evaluation (FR-26).
     */
    public function approve(Request $request, int $evaluationId): JsonResponse
    {
        $evaluation = $this->evaluationService->approveEvaluation($request->user(), $evaluationId);

        return response()->json([
            'message' => 'تم اعتماد التقييم ونشره للفريق بنجاح.',
            'data'    => $evaluation,
        ]);
    }

    /**
     * List evaluations for all stages of a team.
     */
    public function indexByTeam(Request $request, int $teamId): JsonResponse
    {
        $evaluations = $this->evaluationService->getTeamEvaluations($request->user(), $teamId);

        return response()->json([
            'data' => $evaluations,
        ]);
    }
}
