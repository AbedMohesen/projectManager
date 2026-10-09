<?php

namespace App\Enums;

enum RegistrationStatus: string
{
    case Active = 'active';
    case Cancelled = 'cancelled';
    case Completed = 'completed';

    public function label(): string
    {
        return match ($this) {
            self::Active => 'نشط',
            self::Cancelled => 'ملغى',
            self::Completed => 'مكتمل',
        };
    }
}
