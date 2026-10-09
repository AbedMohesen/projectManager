<?php

namespace App\Enums;

/**
 * Represents the lifecycle status of a user account.
 * Maps to PostgreSQL ENUM user_status.
 */
enum UserStatus: string
{
    case Pending   = 'pending';    // Registered, awaiting admin approval
    case Active    = 'active';     // Fully functional account
    case Suspended = 'suspended';  // Temporarily blocked by admin
    case Disabled  = 'disabled';   // Permanently deactivated

    public function label(): string
    {
        return match($this) {
            self::Pending   => 'قيد المراجعة',
            self::Active    => 'نشط',
            self::Suspended => 'موقوف',
            self::Disabled  => 'معطل',
        };
    }

    public function isAccessAllowed(): bool
    {
        return $this === self::Active;
    }
}
