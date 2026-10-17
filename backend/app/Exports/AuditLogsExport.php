<?php

namespace App\Exports;

use App\Models\AuditLog;
use Maatwebsite\Excel\Concerns\FromArray;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithStyles;
use Maatwebsite\Excel\Concerns\WithTitle;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;

class AuditLogsExport implements FromArray, WithHeadings, WithTitle, ShouldAutoSize, WithStyles
{
    protected array $filters;

    public function __construct(array $filters = [])
    {
        $this->filters = $filters;
    }

    public function title(): string
    {
        return 'سجل التدقيق الإداري';
    }

    public function headings(): array
    {
        return [
            '#',
            'التاريخ والوقت',
            'المنفّذ (Actor)',
            'البريد الإلكتروني',
            'نوع الإجراء (Action)',
            'الكيان (Entity)',
            'معرف الكيان',
            'عنوان IP',
            'تفاصيل التغييرات',
        ];
    }

    public function array(): array
    {
        $query = AuditLog::query()->with('actor')->latest('created_at');

        if (!empty($this->filters['action'])) {
            $query->where('action', $this->filters['action']);
        }

        if (!empty($this->filters['entity_type'])) {
            $query->where('entity_type', $this->filters['entity_type']);
        }

        if (!empty($this->filters['date_from'])) {
            $query->where('created_at', '>=', $this->filters['date_from']);
        }

        if (!empty($this->filters['date_to'])) {
            $query->where('created_at', '<=', $this->filters['date_to']);
        }

        $logs = $query->limit(1000)->get();
        $rows = [];
        $index = 1;

        foreach ($logs as $log) {
            $changes = '';
            if (!empty($log->new_value)) {
                $changes = json_encode($log->new_value, JSON_UNESCAPED_UNICODE);
            }

            $rows[] = [
                $index++,
                $log->created_at ? $log->created_at->format('Y-m-d H:i:s') : '-',
                $log->actor?->name ?? 'النظام / تلقائي',
                $log->actor?->email ?? '-',
                $log->action,
                $log->entity_type,
                $log->entity_id,
                $log->ip_address ?? '-',
                $changes,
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
