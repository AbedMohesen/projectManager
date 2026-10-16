<?php

namespace App\Enums;

enum EvaluationType: string
{
    case PassFail = 'pass_fail';
    case Numeric  = 'numeric';

    public function label(): string
    {
        return match ($this) {
            self::PassFail => 'اجتياز / إخفاق (Pass/Fail)',
            self::Numeric  => 'رقمي (0-100)',
        };
    }
}
