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

class ApprovedTeamsSheet implements FromArray, WithHeadings, WithTitle, ShouldAutoSize, WithStyles
{
    protected array $filters;

    public function __construct(array $filters = [])
    {
        $this->filters = $filters;
    }

    public function title(): string
    {
        return 'قوائم الفرق المعتمدة';
    }

    public function headings(): array
    {
        return [
            '#',
            'اسم الفريق',
            'القسم الأكاديمي',
            'المشرف الأكاديمي',
            'قائد الفريق',
            'عدد الأعضاء الفعلي',
            'الحد الأقصى لحجم الفريق',
            'حالة الفريق الأكاديمية',
            'تاريخ القفل والاعتماد',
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
            ]);

        if (!empty($this->filters['academic_term_id'])) {
            $query->where('academic_term_id', $this->filters['academic_term_id']);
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

        if (!empty($this->filters['supervisor_id'])) {
            $query->where('supervisor_id', $this->filters['supervisor_id']);
        }

        if (!empty($this->filters['status'])) {
            $query->where('status', $this->filters['status']);
        }

        $teams = $query->get();
        $rows = [];
        $index = 1;

        foreach ($teams as $team) {
            $statusLabel = match ($team->status) {
                'locked' => 'مكتمل ومقفل رسمياً',
                'closed' => 'مغلق نهائياً',
                default => 'قيد التشكيل',
            };

            $lockedAtStr = $team->locked_at
                ? $team->locked_at->format('Y-m-d H:i')
                : ($team->status === 'locked' ? 'معتمد' : 'غير مقفل');

            $rows[] = [
                $index++,
                $team->name ?? 'فريق مشروع',
                $team->supervisor?->user?->department?->name ?? 'قسم الحاسوب',
                $team->supervisor?->user?->name ?? 'غير محدد',
                $team->leader?->name ?? 'غير محدد',
                $team->members->count(),
                $team->team_size_limit,
                $statusLabel,
                $lockedAtStr,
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
