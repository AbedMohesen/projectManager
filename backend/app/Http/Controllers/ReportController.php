<?php

namespace App\Http\Controllers;

use App\Services\ReportService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

/**
 * ReportController handles Coordinator & Admin analytical reports and metrics.
 * Fulfills FR-30, FR-30أ, FR-30ج, and US-037, US-038, US-083, US-103.
 */
class ReportController extends Controller
{
    public function __construct(
        protected ReportService $reportService
    ) {}

    /**
     * Get overarching KPI summary for coordinator dashboard.
     */
    public function kpis(Request $request): JsonResponse
    {
        Gate::authorize('viewReports');

        $filters = $request->only([
            'academic_term_id',
            'department_id',
            'faculty_id',
            'supervisor_id',
        ]);

        $kpis = $this->reportService->getKpiSummary($filters);

        return response()->json([
            'data' => $kpis,
        ]);
    }

    /**
     * Get team stage progress reports.
     */
    public function progress(Request $request): JsonResponse
    {
        Gate::authorize('viewReports');

        $filters = $request->only([
            'academic_term_id',
            'department_id',
            'faculty_id',
            'supervisor_id',
            'team_id',
            'team_status',
            'search',
        ]);

        $reports = $this->reportService->getProgressReports($filters);

        return response()->json([
            'data' => $reports,
        ]);
    }

    /**
     * Get supervisor student distribution reports.
     */
    public function distribution(Request $request): JsonResponse
    {
        Gate::authorize('viewReports');

        $filters = $request->only([
            'academic_term_id',
            'department_id',
            'faculty_id',
            'supervisor_id',
            'search',
        ]);

        $reports = $this->reportService->getDistributionReports($filters);

        return response()->json([
            'data' => $reports,
        ]);
    }

    /**
     * Get academic performance and evaluation grades reports.
     */
    public function performance(Request $request): JsonResponse
    {
        Gate::authorize('viewReports');

        $filters = $request->only([
            'academic_term_id',
            'department_id',
            'faculty_id',
            'supervisor_id',
            'team_id',
            'search',
        ]);

        $reports = $this->reportService->getPerformanceReports($filters);

        return response()->json([
            'data' => $reports,
        ]);
    }

    /**
     * Get team collaboration and activity reports.
     */
    public function activity(Request $request): JsonResponse
    {
        Gate::authorize('viewReports');

        $filters = $request->only([
            'academic_term_id',
            'department_id',
            'faculty_id',
            'supervisor_id',
            'team_id',
            'search',
        ]);

        $reports = $this->reportService->getActivityReports($filters);

        return response()->json([
            'data' => $reports,
        ]);
    }

    /**
     * Refresh Materialized Views on demand (FR-30ج, US-103).
     */
    public function refresh(): JsonResponse
    {
        Gate::authorize('viewReports');

        $this->reportService->refreshViews();

        return response()->json([
            'message' => 'Materialized Views refreshed successfully',
            'refreshed_at' => now()->toIso8601String(),
        ]);
    }
}
