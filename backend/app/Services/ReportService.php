<?php

namespace App\Services;

use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * ReportService handles analytical queries and materialized views maintenance.
 * Fulfills FR-30, FR-30أ, FR-30ج, ADR-018, and US-103.
 */
class ReportService
{
    /**
     * Refresh all 4 analytical Materialized Views.
     * In PostgreSQL, uses CONCURRENTLY to avoid read locks during refresh.
     */
    public function refreshViews(): void
    {
        if (DB::getDriverName() === 'pgsql') {
            DB::statement('REFRESH MATERIALIZED VIEW CONCURRENTLY mv_progress_reports');
            DB::statement('REFRESH MATERIALIZED VIEW CONCURRENTLY mv_distribution_reports');
            DB::statement('REFRESH MATERIALIZED VIEW CONCURRENTLY mv_performance_reports');
            DB::statement('REFRESH MATERIALIZED VIEW CONCURRENTLY mv_activity_reports');
        }
    }

    /**
     * Get team progress reports (FR-30, FR-30أ).
     */
    public function getProgressReports(array $filters = []): Collection
    {
        $query = DB::table('mv_progress_reports');

        if (! empty($filters['academic_term_id'])) {
            $query->where('academic_term_id', $filters['academic_term_id']);
        }

        if (! empty($filters['department_id'])) {
            $query->where('department_id', $filters['department_id']);
        }

        if (! empty($filters['faculty_id'])) {
            $query->where('faculty_id', $filters['faculty_id']);
        }

        if (! empty($filters['supervisor_id'])) {
            $query->where('supervisor_id', $filters['supervisor_id']);
        }

        if (! empty($filters['team_id'])) {
            $query->where('team_id', $filters['team_id']);
        }

        if (! empty($filters['team_status'])) {
            $query->where('team_status', $filters['team_status']);
        }

        if (! empty($filters['search'])) {
            $search = '%'.$filters['search'].'%';
            $query->where(function ($q) use ($search) {
                $q->where('team_name', 'LIKE', $search)
                    ->orWhere('supervisor_name', 'LIKE', $search)
                    ->orWhere('leader_name', 'LIKE', $search);
            });
        }

        return $query->orderBy('completion_rate', 'desc')->get();
    }

    /**
     * Get supervisor student distribution and capacity reports (FR-30, FR-30أ, US-083).
     */
    public function getDistributionReports(array $filters = []): Collection
    {
        $query = DB::table('mv_distribution_reports');

        if (! empty($filters['academic_term_id'])) {
            $query->where('academic_term_id', $filters['academic_term_id']);
        }

        if (! empty($filters['department_id'])) {
            $query->where('department_id', $filters['department_id']);
        }

        if (! empty($filters['faculty_id'])) {
            $query->where('faculty_id', $filters['faculty_id']);
        }

        if (! empty($filters['supervisor_id'])) {
            $query->where('supervisor_id', $filters['supervisor_id']);
        }

        if (! empty($filters['search'])) {
            $search = '%'.$filters['search'].'%';
            $query->where(function ($q) use ($search) {
                $q->where('supervisor_name', 'LIKE', $search)
                    ->orWhere('supervisor_email', 'LIKE', $search);
            });
        }

        return $query->orderBy('capacity_utilization', 'desc')->get();
    }

    /**
     * Get academic performance and grade evaluation reports (FR-30, FR-30أ, FR-31).
     */
    public function getPerformanceReports(array $filters = []): Collection
    {
        $query = DB::table('mv_performance_reports');

        if (! empty($filters['academic_term_id'])) {
            $query->where('academic_term_id', $filters['academic_term_id']);
        }

        if (! empty($filters['department_id'])) {
            $query->where('department_id', $filters['department_id']);
        }

        if (! empty($filters['faculty_id'])) {
            $query->where('faculty_id', $filters['faculty_id']);
        }

        if (! empty($filters['supervisor_id'])) {
            $query->where('supervisor_id', $filters['supervisor_id']);
        }

        if (! empty($filters['team_id'])) {
            $query->where('team_id', $filters['team_id']);
        }

        if (! empty($filters['search'])) {
            $search = '%'.$filters['search'].'%';
            $query->where(function ($q) use ($search) {
                $q->where('team_name', 'LIKE', $search)
                    ->orWhere('supervisor_name', 'LIKE', $search);
            });
        }

        return $query->orderBy('average_score', 'desc')->get();
    }

    /**
     * Get collaboration activity reports (FR-30, FR-30أ).
     */
    public function getActivityReports(array $filters = []): Collection
    {
        $query = DB::table('mv_activity_reports');

        if (! empty($filters['academic_term_id'])) {
            $query->where('academic_term_id', $filters['academic_term_id']);
        }

        if (! empty($filters['department_id'])) {
            $query->where('department_id', $filters['department_id']);
        }

        if (! empty($filters['faculty_id'])) {
            $query->where('faculty_id', $filters['faculty_id']);
        }

        if (! empty($filters['supervisor_id'])) {
            $query->where('supervisor_id', $filters['supervisor_id']);
        }

        if (! empty($filters['team_id'])) {
            $query->where('team_id', $filters['team_id']);
        }

        if (! empty($filters['search'])) {
            $search = '%'.$filters['search'].'%';
            $query->where(function ($q) use ($search) {
                $q->where('team_name', 'LIKE', $search)
                    ->orWhere('supervisor_name', 'LIKE', $search);
            });
        }

        return $query->orderBy('total_meetings', 'desc')->get();
    }

    /**
     * Get high-level KPI metrics summary for coordinator dashboard.
     */
    public function getKpiSummary(array $filters = []): array
    {
        $progress = $this->getProgressReports($filters);
        $distribution = $this->getDistributionReports($filters);
        $activity = $this->getActivityReports($filters);
        $performance = $this->getPerformanceReports($filters);

        $totalTeams = $progress->count();
        $lockedTeams = $progress->where('team_status', 'locked')->count();
        $formingTeams = $progress->where('team_status', 'forming')->count();

        $totalStudentsInTeams = $progress->sum('members_count');
        $totalRegisteredStudents = $distribution->sum('registered_students_count');
        $totalWaitlist = $distribution->sum('waitlist_count');
        $totalSupervisors = $distribution->unique('supervisor_id')->count();
        $totalCapacity = $distribution->sum('capacity');

        $averageCompletionRate = $totalTeams > 0
            ? round($progress->avg('completion_rate') ?? 0, 1)
            : 0.0;

        $averageScore = $performance->where('average_score', '>', 0)->count() > 0
            ? round($performance->where('average_score', '>', 0)->avg('average_score') ?? 0, 1)
            : 0.0;

        $totalMeetings = $activity->sum('total_meetings');
        $totalMinutes = $activity->sum('minutes_count');
        $totalMessages = $activity->sum('messages_count');
        $totalRevisions = $activity->sum('revision_requests_count');
        $lateSubmissionsCount = $progress->sum('late_submissions_count');

        $capacityUtilization = $totalCapacity > 0
            ? round(($totalRegisteredStudents * 100.0) / $totalCapacity, 1)
            : 0.0;

        return [
            'total_teams' => $totalTeams,
            'locked_teams' => $lockedTeams,
            'forming_teams' => $formingTeams,
            'total_students_in_teams' => $totalStudentsInTeams,
            'total_registered_students' => $totalRegisteredStudents,
            'total_waitlist' => $totalWaitlist,
            'total_supervisors' => $totalSupervisors,
            'total_capacity' => $totalCapacity,
            'capacity_utilization_rate' => $capacityUtilization,
            'average_completion_rate' => $averageCompletionRate,
            'average_score' => $averageScore,
            'total_meetings' => $totalMeetings,
            'total_minutes' => $totalMinutes,
            'total_messages' => $totalMessages,
            'total_revisions' => $totalRevisions,
            'late_submissions_count' => $lateSubmissionsCount,
        ];
    }
}
