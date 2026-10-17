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

class StudentsDistributionSheet implements FromArray, WithHeadings, WithTitle, ShouldAutoSize, WithStyles
{
    protected array $filters;

    public function __construct(array $filters = [])
    {
        $this->filters = $filters;
    }

    public function title(): string
    {
        return 'توزيع الطلبة على الفرق';
    }

    public function headings(): array
    {
        return [
            '#',
            'الرقم الجامعي',
            'اسم الطالب',
            'البريد الأكاديمي',
            'القسم الأكاديمي',
            'اسم الفريق المسكن به',
            'المشرف الأكاديمي',
            'الصفة في الفريق',
            'حالة الفريق',
            'تاريخ الانضمام',
        ];
    }

    public function array(): array
    {
        $query = Team::query()
            ->with([
                'academicTerm',
                'supervisor.user.department',
                'leader',
                'members.student.department',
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

        $teams = $query->get();
        $rows = [];
        $index = 1;

        foreach ($teams as $team) {
            $supervisorName = $team->supervisor?->user?->name ?? 'غير محدد';
            $departmentName = $team->supervisor?->user?->department?->name ?? 'قسم الحاسوب';
            $teamStatus = match ($team->status) {
                'locked' => 'مكتمل ومقفل',
                'closed' => 'مغلق نهائياً',
                default => 'قيد التشكيل',
            };

            foreach ($team->members as $member) {
                $student = $member->student;
                if (!$student) {
                    continue;
                }

                $isLeader = $team->leader_id === $student->id;
                $memberRole = $isLeader ? 'قائد الفريق (Leader)' : 'عضو بالفريق (Member)';
                $studentDept = $student->department?->name ?? $departmentName;
                $joinedAtStr = $member->joined_at ? $member->joined_at->format('Y-m-d') : '-';

                $rows[] = [
                    $index++,
                    $student->id,
                    $student->name,
                    $student->email,
                    $studentDept,
                    $team->name ?? 'فريق مشروع',
                    $supervisorName,
                    $memberRole,
                    $teamStatus,
                    $joinedAtStr,
                ];
            }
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
