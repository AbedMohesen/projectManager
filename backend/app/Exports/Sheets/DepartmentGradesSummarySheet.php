<?php

namespace App\Exports\Sheets;

use App\Models\Department;
use App\Models\Team;
use Maatwebsite\Excel\Concerns\FromArray;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithStyles;
use Maatwebsite\Excel\Concerns\WithTitle;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;

class DepartmentGradesSummarySheet implements FromArray, WithHeadings, WithTitle, ShouldAutoSize, WithStyles
{
    protected array $filters;

    public function __construct(array $filters = [])
    {
        $this->filters = $filters;
    }

    public function title(): string
    {
        return 'إحصائيات الأقسام الأكاديمية';
    }

    public function headings(): array
    {
        return [
            '#',
            'القسم الأكاديمي',
            'الكلية الجامعية',
            'إجمالي فرق المشاريع',
            'إجمالي الطلبة المقيدين',
            'متوسط الدرجة الرقمية الموزونة',
            'أعلى درجة رقمية مسجلة',
            'أدنى درجة رقمية مسجلة',
            'نسبة النجاح والاجتياز (%)',
        ];
    }

    public function array(): array
    {
        $deptQuery = Department::query()->with('faculty');

        if (!empty($this->filters['department_id'])) {
            $deptQuery->where('id', $this->filters['department_id']);
        }

        if (!empty($this->filters['faculty_id'])) {
            $deptQuery->where('faculty_id', $this->filters['faculty_id']);
        }

        $departments = $deptQuery->get();
        $rows = [];
        $index = 1;

        foreach ($departments as $dept) {
            $teamsQuery = Team::query()
                ->whereHas('supervisor.user', function ($q) use ($dept) {
                    $q->where('department_id', $dept->id);
                })
                ->with(['members', 'evaluations.stage']);

            if (!empty($this->filters['academic_term_id'])) {
                $teamsQuery->where('academic_term_id', $this->filters['academic_term_id']);
            }

            $teams = $teamsQuery->get();
            $teamsCount = $teams->count();
            $studentsCount = 0;
            $teamScores = [];

            foreach ($teams as $team) {
                $studentsCount += $team->members->count();
                $teamNumericScore = 0.0;
                $hasEvaluations = false;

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
                            $teamNumericScore += ($score * $weight) / 100.0;
                        } else {
                            $teamNumericScore += $score;
                        }
                        $hasEvaluations = true;
                    }
                }

                if ($hasEvaluations) {
                    $teamScores[] = $teamNumericScore;
                }
            }

            $scoresCount = count($teamScores);
            $avgScore = $scoresCount > 0 ? (array_sum($teamScores) / $scoresCount) : 0.0;
            $maxScore = $scoresCount > 0 ? max($teamScores) : 0.0;
            $minScore = $scoresCount > 0 ? min($teamScores) : 0.0;
            $passingCount = count(array_filter($teamScores, fn ($s) => $s >= 50.0));
            $passRate = $scoresCount > 0 ? (($passingCount / $scoresCount) * 100.0) : 0.0;

            $rows[] = [
                $index++,
                $dept->name,
                $dept->faculty?->name ?? 'غير محدد',
                $teamsCount,
                $studentsCount,
                $scoresCount > 0 ? number_format($avgScore, 2) . ' / 100' : 'لا تتوفر درجات',
                $scoresCount > 0 ? number_format($maxScore, 2) : '-',
                $scoresCount > 0 ? number_format($minScore, 2) : '-',
                $scoresCount > 0 ? number_format($passRate, 1) . '%' : '-',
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
