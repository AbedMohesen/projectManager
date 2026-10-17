<?php

namespace App\Exports;

use App\Exports\Sheets\DepartmentGradesSummarySheet;
use App\Exports\Sheets\StudentGradesSheet;
use App\Exports\Sheets\TeamGradesSheet;
use Maatwebsite\Excel\Concerns\WithMultipleSheets;

/**
 * Multi-sheet Excel export for student and team grades.
 * Requirement Phase 1.2.5: Excel بأوراق منفصلة + الدرجات الرقمية فقط.
 */
class GradesMultiSheetExport implements WithMultipleSheets
{
    protected array $filters;

    public function __construct(array $filters = [])
    {
        $this->filters = $filters;
    }

    /**
     * @return array
     */
    public function sheets(): array
    {
        return [
            new StudentGradesSheet($this->filters),
            new TeamGradesSheet($this->filters),
            new DepartmentGradesSummarySheet($this->filters),
        ];
    }
}
