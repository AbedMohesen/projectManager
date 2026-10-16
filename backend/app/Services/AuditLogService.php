<?php

namespace App\Services;

use App\Models\AuditLog;
use Illuminate\Support\Facades\Request;

class AuditLogService
{
    /**
     * Record an append-only audit log entry (FR-40).
     */
    public static function log(
        ?int $actorId,
        string $action,
        string $entityType,
        string|int $entityId,
        ?array $oldValue = null,
        ?array $newValue = null,
        ?string $ipAddress = null,
        ?string $userAgent = null
    ): AuditLog {
        return AuditLog::create([
            'actor_id'    => $actorId,
            'action'      => $action,
            'entity_type' => $entityType,
            'entity_id'   => (string) $entityId,
            'old_value'   => $oldValue,
            'new_value'   => $newValue,
            'ip_address'  => $ipAddress ?? Request::ip(),
            'user_agent'  => $userAgent ?? Request::userAgent(),
            'created_at'  => now(),
        ]);
    }
}
