<?php

namespace App\Enums;

enum EvaluationStatus: string
{
    case Draft    = 'draft';
    case Approved = 'approved';
    case Revised  = 'revised';

    public function label(): string
    {
        return match ($this) {
            self::Draft    => 'مسودة',
            self::Approved => 'معتمد',
            self::Revised  => 'مُعدل',
        };
    }
}
