<?php

namespace App\Exports\Sheets;

use App\Models\Team;
use Maatwebsite\Excel\Concerns\FromArray;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithStyles;
use Maatwebsite\Excel\Concerns\WithTitle;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;

class TeamGradesSheet implements FromArray, WithHeadings, WithTitle, ShouldAutoSize, WithStyles
{
    protected array $filters;

    public function __construct(array $filters = [])
    {
        $this->filters = $filters;
    }

    public function title(): string
    {
        return 'درجات فرق المشاريع';
    }

    public function headings(): array
    {
        return [
            '#',
            'اسم الفريق',
            'قائد الفريق',
            'المشرف الأكاديمي',
            'القسم الأكاديمي',
            'عدد الأعضاء',
            'المراحل الرقمية المقيمة',
            'الدرجة الرقمية الموزونة (من 100)',
            'حالة التقييم',
            'حالة قفل الفريق',
        ];
    }

    public function array(): array
    {
        $query = Team::query()
            ->with([
                'academicTerm',
                'supervisor.user.department',
                'leader',
                'members',
                'stages',
                'evaluations.stage',
            ]);

        if (!empty($this->filters['academic_term_id'])) {
            $query->where('academic_term_id', $this->filters['academic_term_id']);
        }

        if (!empty($this->filters['supervisor_id'])) {
            $query->where('supervisor_id', $this->filters['supervisor_id']);
        }

        if (!empty($this->filters['department_id'])) {
            $query->whereHas('supervisor.user', function ($q) {
                $q->where('department_id', $this->filters['department_id']);
            });
        }

        if (!empty($this->filters['faculty_id'])) {
            $query->whereHas('supervisor.user.department', function ($q) {
                $q->where('faculty_id', $this->filters['faculty_id']);
            });
        }

        $teams = $query->get();
        $rows = [];
        $index = 1;

        foreach ($teams as $team) {
            $supervisorName = $team->supervisor?->user?->name ?? 'غير محدد';
            $departmentName = $team->supervisor?->user?->department?->name ?? 'قسم الحاسوب';
            $leaderName = $team->leader?->name ?? 'غير محدد';

            $totalNumericScore = 0.0;
            $numericStagesCount = 0;

            foreach ($team->evaluations as $evaluation) {
                $stage = $evaluation->stage;
                if (!$stage) {
                    continue;
                }

                $evalStatus = $evaluation->status instanceof \App\Enums\EvaluationStatus
                    ? $evaluation->status->value
                    : (string) $evaluation->status;

                if ($evalStatus !== 'approved') {
                    continue;
                }

                $evalType = $stage->evaluation_type instanceof \App\Enums\EvaluationType
                    ? $stage->evaluation_type->value
                    : (string) $stage->evaluation_type;

                if ($evalType === 'numeric' && $evaluation->score_numeric !== null) {
                    $score = (float) $evaluation->score_numeric;
                    $weight = $stage->weight ? (float) $stage->weight : 0.0;
                    if ($weight > 0) {
                        $totalNumericScore += ($score * $weight) / 100.0;
                    } else {
                        $totalNumericScore += $score;
                    }
                    $numericStagesCount++;
                }
            }

            $evalStatus = $numericStagesCount > 0 ? 'معتمد جزئياً / كلياً' : 'بانتظار التقييم';
            $lockStatus = $team->status === 'locked' ? 'مكتمل ومقفل' : 'قيد التشكيل';

            $rows[] = [
                $index++,
                $team->name ?? 'فريق مشروع',
                $leaderName,
                $supervisorName,
                $departmentName,
                $team->members->count(),
                $numericStagesCount,
                number_format($totalNumericScore, 2),
                $evalStatus,
                $lockStatus,
            ];
        }

        return $rows;
    }

    public function styles(Worksheet $sheet): array
    {
        $sheet->setRightToLeft(true);

        return [
            1 => [
                'font' => ['bold' => true, 'color' => ['rgb' => 'FFFFFF'], 'size' => 11],
                'fill' => [
                    'fillType' => Fill::FILL_SOLID,
                    'startColor' => ['rgb' => '1E40AF'],
                ],
                'alignment' => [
                    'horizontal' => Alignment::HORIZONTAL_CENTER,
                    'vertical' => Alignment::VERTICAL_CENTER,
                ],
            ],
        ];
    }
}
