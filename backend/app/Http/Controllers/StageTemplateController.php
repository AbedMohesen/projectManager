<?php

namespace App\Http\Controllers;

use App\Models\StageTemplate;
use App\Services\StageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use InvalidArgumentException;

class StageTemplateController extends Controller
{
    public function __construct(
        protected StageService $stageService
    ) {}

    /**
     * List all stage templates with filters (FR-18).
     */
    public function index(Request $request): JsonResponse
    {
        $templates = $this->stageService->getTemplates(
            $request->only(['faculty_id', 'department_id', 'academic_term_id', 'is_active', 'search'])
        );

        return response()->json([
            'data' => $templates,
        ]);
    }

    /**
     * Coordinator creates a new stage template (FR-18, US-055).
     */
    public function store(Request $request): JsonResponse
    {
        Gate::authorize('manageStageTemplates');

        $validated = $request->validate([
            'faculty_id'       => 'required|exists:faculties,id',
            'department_id'    => 'nullable|exists:departments,id',
            'academic_term_id' => 'required|exists:academic_terms,id',
            'name'             => 'required|string|max:255',
            'evaluation_type'  => 'required|in:pass_fail,numeric',
            'is_active'        => 'boolean',
            'stages_data'      => 'nullable|array',
            'stages_data.*.name'          => 'required|string|max:255',
            'stages_data.*.description'   => 'nullable|string',
            'stages_data.*.relative_days' => 'nullable|integer|min:1',
            'stages_data.*.weight'        => 'nullable|numeric|min:0|max:100',
            'stages_data.*.evaluation_type' => 'nullable|in:pass_fail,numeric',
        ]);

        $template = $this->stageService->createTemplate($request->user(), $validated);

        return response()->json([
            'message' => 'تم إنشاء قالب المراحل بنجاح.',
            'data'    => $template,
        ], 201);
    }

    /**
     * View a single template.
     */
    public function show(int $id): JsonResponse
    {
        $template = StageTemplate::with(['faculty', 'department', 'academicTerm', 'stages'])
            ->findOrFail($id);

        return response()->json([
            'data' => $template,
        ]);
    }

    /**
     * Coordinator updates an existing stage template.
     */
    public function update(Request $request, int $id): JsonResponse
    {
        Gate::authorize('manageStageTemplates');

        $validated = $request->validate([
            'name'             => 'sometimes|string|max:255',
            'evaluation_type'  => 'sometimes|in:pass_fail,numeric',
            'is_active'        => 'sometimes|boolean',
            'stages_data'      => 'nullable|array',
            'department_id'    => 'nullable|exists:departments,id',
            'faculty_id'       => 'sometimes|exists:faculties,id',
            'academic_term_id' => 'sometimes|exists:academic_terms,id',
        ]);

        $template = $this->stageService->updateTemplate($request->user(), $id, $validated);

        return response()->json([
            'message' => 'تم تحديث قالب المراحل بنجاح.',
            'data'    => $template,
        ]);
    }

    /**
     * Coordinator deletes a stage template.
     */
    public function destroy(Request $request, int $id): JsonResponse
    {
        Gate::authorize('manageStageTemplates');

        try {
            $this->stageService->deleteTemplate($request->user(), $id);

            return response()->json([
                'message' => 'تم حذف قالب المراحل بنجاح.',
            ]);
        } catch (InvalidArgumentException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }
    }

    /**
     * Apply a stage template to a project team.
     */
    public function applyToTeam(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'team_id' => 'required|exists:teams,id',
        ]);

        $stages = $this->stageService->applyTemplateToTeam($id, $validated['team_id']);

        return response()->json([
            'message' => 'تم تطبيق قالب المراحل على الفريق بنجاح.',
            'data'    => $stages,
        ]);
    }
}
