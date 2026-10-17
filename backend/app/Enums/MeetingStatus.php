<?php

namespace App\Enums;

enum MeetingStatus: string
{
    case Scheduled = 'scheduled';
    case Cancelled = 'cancelled';
    case Completed = 'completed';

    public function label(): string
    {
        return match ($this) {
            self::Scheduled => 'مجدول',
            self::Cancelled => 'ملغي',
            self::Completed => 'مكتمل',
        };
    }
}
