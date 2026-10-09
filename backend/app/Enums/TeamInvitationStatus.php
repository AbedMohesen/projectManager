<?php

namespace App\Enums;

enum TeamInvitationStatus: string
{
    case Pending   = 'pending';
    case Accepted  = 'accepted';
    case Rejected  = 'rejected';
    case Expired   = 'expired';
    case Cancelled = 'cancelled';

    public function label(): string
    {
        return match ($this) {
            self::Pending   => 'قيد الانتظار',
            self::Accepted  => 'مقبولة',
            self::Rejected  => 'مرفوضة',
            self::Expired   => 'منتهية الصلاحية',
            self::Cancelled => 'ملغاة',
        };
    }
}
