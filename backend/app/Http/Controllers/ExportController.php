<?php

namespace App\Http\Controllers;

use App\Services\ExportService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

/**
 * ExportController
 *
 * Handles export endpoints for Grades (Excel Multi-sheet, PDF) and Final Lists.
 * Requirements Phase 1.2.5:
 * - Service: ExportService (Excel + PDF)
 * - Controllers: ExportController
 * - Excel بأوراق منفصلة.
 * - PDF رسمي مع شعار الجامعة.
 * - الدرجات الرقمية فقط.
 */
class ExportController extends Controller
{
    public function __construct(
        protected ExportService $exportService
    ) {}

    /**
     * Export student and team grades (Excel or PDF).
     */
    public function grades(Request $request)
    {
        Gate::authorize('exportGrades');

        $validated = $request->validate([
            'format' => 'nullable|string|in:excel,xlsx,pdf',
            'academic_term_id' => 'nullable|integer',
            'department_id' => 'nullable|integer',
            'faculty_id' => 'nullable|integer',
            'supervisor_id' => 'nullable|integer',
        ]);

        $format = $validated['format'] ?? 'excel';
        $filters = $request->only([
            'academic_term_id',
            'department_id',
            'faculty_id',
            'supervisor_id',
        ]);

        return $this->exportService->exportGrades($filters, $format);
    }

    /**
     * Preview grades data before export.
     */
    public function gradesPreview(Request $request): JsonResponse
    {
        Gate::authorize('exportGrades');

        $filters = $request->only([
            'academic_term_id',
            'department_id',
            'faculty_id',
            'supervisor_id',
        ]);

        $preview = $this->exportService->getGradesPreview($filters);

        return response()->json([
            'data' => $preview,
        ]);
    }

    /**
     * Export final lists (approved teams, student distribution, supervisor capacities).
     */
    public function finalLists(Request $request)
    {
        Gate::authorize('exportFinalLists');

        $validated = $request->validate([
            'format' => 'nullable|string|in:excel,xlsx,pdf',
            'academic_term_id' => 'nullable|integer',
            'department_id' => 'nullable|integer',
            'faculty_id' => 'nullable|integer',
            'supervisor_id' => 'nullable|integer',
            'status' => 'nullable|string',
        ]);

        $format = $validated['format'] ?? 'excel';
        $filters = $request->only([
            'academic_term_id',
            'department_id',
            'faculty_id',
            'supervisor_id',
            'status',
        ]);

        return $this->exportService->exportFinalLists($filters, $format);
    }

    /**
     * Preview final lists data before export.
     */
    public function finalListsPreview(Request $request): JsonResponse
    {
        Gate::authorize('exportFinalLists');

        $filters = $request->only([
            'academic_term_id',
            'department_id',
            'faculty_id',
            'supervisor_id',
            'status',
        ]);

        $preview = $this->exportService->getFinalListsPreview($filters);

        return response()->json([
            'data' => $preview,
        ]);
    }

    /**
     * Export administrative audit logs (Admin only).
     */
    public function audit(Request $request)
    {
        Gate::authorize('exportAudit');

        $validated = $request->validate([
            'format' => 'nullable|string|in:excel,xlsx,pdf',
            'action' => 'nullable|string',
            'entity_type' => 'nullable|string',
            'date_from' => 'nullable|date',
            'date_to' => 'nullable|date',
        ]);

        $format = $validated['format'] ?? 'excel';
        $filters = $request->only([
            'action',
            'entity_type',
            'date_from',
            'date_to',
        ]);

        return $this->exportService->exportAudit($filters, $format);
    }
}
