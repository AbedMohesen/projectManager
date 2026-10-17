<?php

namespace App\Services;

use App\Exports\AuditLogsExport;
use App\Exports\FinalListsMultiSheetExport;
use App\Exports\GradesMultiSheetExport;
use App\Models\AcademicTerm;
use App\Models\AuditLog;
use App\Models\Department;
use App\Models\Faculty;
use App\Models\SupervisorProfile;
use App\Models\Team;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Response;
use Maatwebsite\Excel\Facades\Excel;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

/**
 * ExportService
 *
 * Handles Excel (Multi-Sheet) and PDF (Institutional Format) exports.
 * Requirement Phase 1.2.5:
 * - Excel بأوراق منفصلة.
 * - PDF رسمي مع شعار الجامعة.
 * - الدرجات الرقمية فقط.
 */
class ExportService
{
    /**
     * Export student and team grades.
     *
     * @param array $filters
     * @param string $format 'excel'|'xlsx'|'pdf'
     * @return BinaryFileResponse|Response
     */
    public function exportGrades(array $filters, string $format = 'excel')
    {
        $normalizedFormat = strtolower($format);

        if ($normalizedFormat === 'excel' || $normalizedFormat === 'xlsx') {
            $filename = 'grades_report_' . date('Ymd_His') . '.xlsx';
            return Excel::download(new GradesMultiSheetExport($filters), $filename);
        }

        // PDF Export
        $previewData = $this->getGradesPreview($filters);
        $pdf = Pdf::loadView('exports.grades_pdf', $previewData)
            ->setPaper('a4', 'portrait')
            ->setOption('enable_remote', true)
            ->setOption('enable_font_subsetting', true);

        $filename = 'grades_report_' . date('Ymd_His') . '.pdf';
        return $pdf->download($filename);
    }

    /**
     * Export final approved teams and distributions list.
     *
     * @param array $filters
     * @param string $format 'excel'|'xlsx'|'pdf'
     * @return BinaryFileResponse|Response
     */
    public function exportFinalLists(array $filters, string $format = 'excel')
    {
        $normalizedFormat = strtolower($format);

        if ($normalizedFormat === 'excel' || $normalizedFormat === 'xlsx') {
            $filename = 'final_lists_' . date('Ymd_His') . '.xlsx';
            return Excel::download(new FinalListsMultiSheetExport($filters), $filename);
        }

        // PDF Export
        $previewData = $this->getFinalListsPreview($filters);
        $pdf = Pdf::loadView('exports.final_lists_pdf', $previewData)
            ->setPaper('a4', 'portrait')
            ->setOption('enable_remote', true)
            ->setOption('enable_font_subsetting', true);

        $filename = 'final_lists_' . date('Ymd_His') . '.pdf';
        return $pdf->download($filename);
    }

    /**
     * Export administrative audit logs.
     *
     * @param array $filters
     * @param string $format 'excel'|'xlsx'|'pdf'
     * @return BinaryFileResponse|Response
     */
    public function exportAudit(array $filters, string $format = 'excel')
    {
        $normalizedFormat = strtolower($format);

        if ($normalizedFormat === 'excel' || $normalizedFormat === 'xlsx') {
            $filename = 'audit_logs_' . date('Ymd_His') . '.xlsx';
            return Excel::download(new AuditLogsExport($filters), $filename);
        }

        $query = AuditLog::query()->with('actor')->latest('created_at');
        if (!empty($filters['action'])) {
            $query->where('action', $filters['action']);
        }
        if (!empty($filters['entity_type'])) {
            $query->where('entity_type', $filters['entity_type']);
        }
        if (!empty($filters['date_from'])) {
            $query->where('created_at', '>=', $filters['date_from']);
        }
        if (!empty($filters['date_to'])) {
            $query->where('created_at', '<=', $filters['date_to']);
        }

        $logs = $query->limit(500)->get()->map(function ($log) {
            return [
                'created_at' => $log->created_at ? $log->created_at->format('Y-m-d H:i') : '-',
                'actor_name' => $log->actor?->name ?? 'النظام / تلقائي',
                'action' => $log->action,
                'entity_type' => $log->entity_type,
                'entity_id' => $log->entity_id,
                'ip_address' => $log->ip_address ?? '-',
            ];
        })->toArray();

        $pdf = Pdf::loadView('exports.audit_pdf', ['logs' => $logs])
            ->setPaper('a4', 'portrait')
            ->setOption('enable_remote', true);

        $filename = 'audit_logs_' . date('Ymd_His') . '.pdf';
        return $pdf->download($filename);
    }

    /**
     * Get preview data for grades export (and for PDF generation).
     *
     * @param array $filters
     * @return array
     */
    public function getGradesPreview(array $filters): array
    {
        $termName = 'الفصل الدراسي النشط';
        if (!empty($filters['academic_term_id'])) {
            $term = AcademicTerm::find($filters['academic_term_id']);
            if ($term) {
                $termName = $term->name;
            }
        }

        $deptName = 'كافة الأقسام';
        if (!empty($filters['department_id'])) {
            $dept = Department::find($filters['department_id']);
            if ($dept) {
                $deptName = $dept->name;
            }
        }

        $facultyName = 'كلية الحاسوب وتكنولوجيا المعلومات';
        if (!empty($filters['faculty_id'])) {
            $faculty = Faculty::find($filters['faculty_id']);
            if ($faculty) {
                $facultyName = $faculty->name;
            }
        }

        $supervisorName = 'الكل';
        if (!empty($filters['supervisor_id'])) {
            $sp = SupervisorProfile::with('user')->find($filters['supervisor_id']);
            if ($sp && $sp->user) {
                $supervisorName = $sp->user->name;
            }
        }

        $query = Team::query()
            ->with([
                'academicTerm',
                'supervisor.user.department',
                'members.student.department',
                'stages',
                'evaluations.stage',
            ]);

        if (!empty($filters['academic_term_id'])) {
            $query->where('academic_term_id', $filters['academic_term_id']);
        }
        if (!empty($filters['supervisor_id'])) {
            $query->where('supervisor_id', $filters['supervisor_id']);
        }
        if (!empty($filters['department_id'])) {
            $query->whereHas('supervisor.user', function ($q) use ($filters) {
                $q->where('department_id', $filters['department_id']);
            });
        }
        if (!empty($filters['faculty_id'])) {
            $query->whereHas('supervisor.user.department', function ($q) use ($filters) {
                $q->where('faculty_id', $filters['faculty_id']);
            });
        }

        $teams = $query->get();
        $students = [];
        $scoresList = [];

        foreach ($teams as $team) {
            $supName = $team->supervisor?->user?->name ?? 'غير محدد';
            $teamDept = $team->supervisor?->user?->department?->name ?? 'قسم الحاسوب';

            $totalNumericScore = 0.0;
            $hasNumericEvaluations = false;

            foreach ($team->evaluations as $evaluation) {
                $stage = $evaluation->stage;
                if (!$stage) {
                    continue;
                }

                $evalType = $stage->evaluation_type instanceof \App\Enums\EvaluationType
                    ? $stage->evaluation_type->value
                    : (string) $stage->evaluation_type;

                $evalStatus = $evaluation->status instanceof \App\Enums\EvaluationStatus
                    ? $evaluation->status->value
                    : (string) $evaluation->status;

                if ($evalType === 'numeric' && $evaluation->score_numeric !== null && $evalStatus === 'approved') {
                    $score = (float) $evaluation->score_numeric;
                    $weight = $stage->weight ? (float) $stage->weight : 0.0;
                    if ($weight > 0) {
                        $totalNumericScore += ($score * $weight) / 100.0;
                    } else {
                        $totalNumericScore += $score;
                    }
                    $hasNumericEvaluations = true;
                }
            }

            if ($hasNumericEvaluations) {
                $scoresList[] = $totalNumericScore;
            }

            foreach ($team->members as $member) {
                $student = $member->student;
                if (!$student) {
                    continue;
                }

                $students[] = [
                    'student_id' => $student->id,
                    'student_name' => $student->name,
                    'student_email' => $student->email,
                    'department_name' => $student->department?->name ?? $teamDept,
                    'team_id' => $team->id,
                    'team_name' => $team->name ?? 'فريق مشروع',
                    'supervisor_name' => $supName,
                    'numeric_score' => $totalNumericScore,
                    'is_passed' => $totalNumericScore >= 50.0,
                ];
            }
        }

        $scoresCount = count($scoresList);
        $avgScore = $scoresCount > 0 ? (array_sum($scoresList) / $scoresCount) : 0.0;
        $passingCount = count(array_filter($scoresList, fn ($s) => $s >= 50.0));
        $passRate = $scoresCount > 0 ? (($passingCount / $scoresCount) * 100.0) : 0.0;

        return [
            'termName' => $termName,
            'departmentName' => $deptName,
            'facultyName' => $facultyName,
            'supervisorName' => $supervisorName,
            'students' => $students,
            'totalTeams' => $teams->count(),
            'totalStudents' => count($students),
            'avgScore' => $avgScore,
            'passRate' => $passRate,
        ];
    }

    /**
     * Get preview data for final lists export (and for PDF generation).
     *
     * @param array $filters
     * @return array
     */
    public function getFinalListsPreview(array $filters): array
    {
        $termName = 'الفصل الدراسي النشط';
        if (!empty($filters['academic_term_id'])) {
            $term = AcademicTerm::find($filters['academic_term_id']);
            if ($term) {
                $termName = $term->name;
            }
        }

        $deptName = 'كافة الأقسام';
        if (!empty($filters['department_id'])) {
            $dept = Department::find($filters['department_id']);
            if ($dept) {
                $deptName = $dept->name;
            }
        }

        $facultyName = 'كلية الحاسوب وتكنولوجيا المعلومات';
        if (!empty($filters['faculty_id'])) {
            $faculty = Faculty::find($filters['faculty_id']);
            if ($faculty) {
                $facultyName = $faculty->name;
            }
        }

        $supervisorName = 'جميع المشرفين';
        if (!empty($filters['supervisor_id'])) {
            $sp = SupervisorProfile::with('user')->find($filters['supervisor_id']);
            if ($sp && $sp->user) {
                $supervisorName = $sp->user->name;
            }
        }

        $query = Team::query()
            ->with([
                'academicTerm',
                'supervisor.user.department',
                'leader',
                'members',
            ]);

        if (!empty($filters['academic_term_id'])) {
            $query->where('academic_term_id', $filters['academic_term_id']);
        }
        if (!empty($filters['department_id'])) {
            $query->whereHas('supervisor.user', function ($q) use ($filters) {
                $q->where('department_id', $filters['department_id']);
            });
        }
        if (!empty($filters['faculty_id'])) {
            $query->whereHas('supervisor.user.department', function ($q) use ($filters) {
                $q->where('faculty_id', $filters['faculty_id']);
            });
        }
        if (!empty($filters['supervisor_id'])) {
            $query->where('supervisor_id', $filters['supervisor_id']);
        }
        if (!empty($filters['status'])) {
            $query->where('status', $filters['status']);
        }

        $teams = $query->get();
        $formattedTeams = [];
        $totalStudents = 0;
        $lockedCount = 0;

        foreach ($teams as $team) {
            $totalStudents += $team->members->count();
            if ($team->status === 'locked') {
                $lockedCount++;
            }

            $statusLabel = match ($team->status) {
                'locked' => 'مكتمل ومقفل',
                'closed' => 'مغلق',
                default => 'قيد التشكيل',
            };

            $formattedTeams[] = [
                'id' => $team->id,
                'name' => $team->name ?? 'فريق مشروع',
                'department_name' => $team->supervisor?->user?->department?->name ?? 'قسم الحاسوب',
                'supervisor_name' => $team->supervisor?->user?->name ?? 'غير محدد',
                'leader_name' => $team->leader?->name ?? 'غير محدد',
                'members_count' => $team->members->count(),
                'status' => $team->status,
                'status_label' => $statusLabel,
                'locked_at' => $team->locked_at ? $team->locked_at->format('Y-m-d') : null,
            ];
        }

        $teamsCount = count($formattedTeams);
        $completionRate = $teamsCount > 0 ? (($lockedCount / $teamsCount) * 100.0) : 0.0;

        return [
            'termName' => $termName,
            'departmentName' => $deptName,
            'facultyName' => $facultyName,
            'supervisorName' => $supervisorName,
            'teams' => $formattedTeams,
            'totalTeams' => $teamsCount,
            'lockedTeamsCount' => $lockedCount,
            'totalStudentsCount' => $totalStudents,
            'completionRate' => $completionRate,
        ];
    }
}
