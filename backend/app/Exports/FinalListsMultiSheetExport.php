<?php

namespace App\Exports;

use App\Exports\Sheets\ApprovedTeamsSheet;
use App\Exports\Sheets\StudentsDistributionSheet;
use App\Exports\Sheets\SupervisorsCapacitiesSheet;
use Maatwebsite\Excel\Concerns\WithMultipleSheets;

/**
 * Multi-sheet Excel export for final approved lists.
 * Requirement Phase 1.2.5: Excel بأوراق منفصلة.
 */
class FinalListsMultiSheetExport implements WithMultipleSheets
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
            new ApprovedTeamsSheet($this->filters),
            new StudentsDistributionSheet($this->filters),
            new SupervisorsCapacitiesSheet($this->filters),
        ];
    }
}
