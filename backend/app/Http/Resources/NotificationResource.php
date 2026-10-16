<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Transforms a Notification model into the API response shape.
 * Conforms to FR-32d (translation_key + variables JSONB).
 *
 * @mixin \App\Models\Notification
 */
class NotificationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'              => (string) $this->id,
            'user_id'         => $this->user_id,
            'translation_key' => $this->translation_key,
            'variables'       => $this->variables ?? [],
            'read_at'         => $this->read_at?->toIso8601String(),
            'is_read'         => $this->read_at !== null,
            'created_at'      => $this->created_at->toIso8601String(),
            'updated_at'      => $this->updated_at->toIso8601String(),
        ];
    }
}
