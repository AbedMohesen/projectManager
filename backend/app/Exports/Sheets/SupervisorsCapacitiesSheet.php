<?php

namespace App\Exports\Sheets;

use App\Models\SupervisorProfile;
use App\Models\Team;
use Maatwebsite\Excel\Concerns\FromArray;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithStyles;
use Maatwebsite\Excel\Concerns\WithTitle;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;

class SupervisorsCapacitiesSheet implements FromArray, WithHeadings, WithTitle, ShouldAutoSize, WithStyles
{
    protected array $filters;

    public function __construct(array $filters = [])
    {
        $this->filters = $filters;
    }

    public function title(): string
    {
        return 'سعات المشرفين الأكاديميين';
    }

    public function headings(): array
    {
        return [
            '#',
            'اسم المشرف الأكاديمي',
            'البريد الأكاديمي',
            'القسم الأكاديمي',
            'الكلية الجامعية',
            'السعة المعتمدة (الفرق)',
            'الفرق المسجلة',
            'إجمالي الطلبة المسجلين',
            'الشواغر المتبقية',
            'نسبة الإشغال (%)',
            'حالة استقبال التسجيل',
        ];
    }

    public function array(): array
    {
        $query = SupervisorProfile::query()
            ->with(['user.department.faculty']);

        if (!empty($this->filters['department_id'])) {
            $query->whereHas('user', function ($q) {
                $q->where('department_id', $this->filters['department_id']);
            });
        }

        if (!empty($this->filters['faculty_id'])) {
            $query->whereHas('user.department', function ($q) {
                $q->where('faculty_id', $this->filters['faculty_id']);
            });
        }

        if (!empty($this->filters['supervisor_id'])) {
            $query->where('id', $this->filters['supervisor_id']);
        }

        $supervisors = $query->get();
        $rows = [];
        $index = 1;

        foreach ($supervisors as $supervisor) {
            $user = $supervisor->user;
            $dept = $user?->department;
            $faculty = $dept?->faculty;

            $teamsQuery = Team::query()->where('supervisor_id', $supervisor->id);
            if (!empty($this->filters['academic_term_id'])) {
                $teamsQuery->where('academic_term_id', $this->filters['academic_term_id']);
            }
            $teams = $teamsQuery->with('members')->get();

            $registeredTeamsCount = $teams->count();
            $registeredStudentsCount = $teams->sum(fn ($t) => $t->members->count());
            $capacity = (int) $supervisor->capacity;
            $remaining = max(0, $capacity - $registeredTeamsCount);
            $utilization = $capacity > 0 ? round(($registeredTeamsCount / $capacity) * 100, 1) : 0;
            $acceptingStatus = $supervisor->is_accepting_registrations ? 'مفتوح للاستقبال' : 'مغلق';

            $rows[] = [
                $index++,
                $user?->name ?? 'غير محدد',
                $user?->email ?? '-',
                $dept?->name ?? 'قسم الحاسوب',
                $faculty?->name ?? 'كلية تكنولوجيا المعلومات',
                $capacity,
                $registeredTeamsCount,
                $registeredStudentsCount,
                $remaining,
                "{$utilization}%",
                $acceptingStatus,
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
