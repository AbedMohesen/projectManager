<?php

namespace App\Enums;

enum TeamStatus: string
{
    case Forming = 'forming';
    case Locked  = 'locked';
    case Closed  = 'closed';

    public function label(): string
    {
        return match ($this) {
            self::Forming => 'قيد التشكيل',
            self::Locked  => 'مكتمل ومقفل',
            self::Closed  => 'مغلق',
        };
    }
}
