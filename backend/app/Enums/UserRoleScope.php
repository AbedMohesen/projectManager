<?php

namespace App\Enums;

/**
 * Represents the five roles defined in the SRS v1.3.
 * Maps to PostgreSQL ENUM user_role_scope.
 *
 * Note: team_leader is a derived role from teams.leader_id,
 * NOT stored in users.role_id directly (per ADR & DB Schema §11).
 */
enum UserRoleScope: string
{
    case Student     = 'student';
    case TeamLeader  = 'team_leader';   // Derived — for Gate/Policy logic only
    case Supervisor  = 'supervisor';
    case Coordinator = 'coordinator';
    case Admin       = 'admin';

    public function displayName(): string
    {
        return match($this) {
            self::Student     => 'طالب',
            self::TeamLeader  => 'قائد فريق',
            self::Supervisor  => 'مشرف أكاديمي',
            self::Coordinator => 'منسق الكلية',
            self::Admin       => 'مسؤول النظام',
        };
    }
}
