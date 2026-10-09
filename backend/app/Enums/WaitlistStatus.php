<?php

namespace App\Enums;

enum WaitlistStatus: string
{
    case Pending = 'pending';
    case Resolved = 'resolved';
    case Cancelled = 'cancelled';

    public function label(): string
    {
        return match ($this) {
            self::Pending => 'معلق (قيد الانتظار)',
            self::Resolved => 'تمت المعالجة',
            self::Cancelled => 'ملغى',
        };
    }
}
