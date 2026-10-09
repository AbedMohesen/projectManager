<?php

namespace App\Http\Resources;

use App\Enums\TeamStatus;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TeamResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $statusEnum = TeamStatus::tryFrom($this->status);
        $activeMembersCount = $this->relationLoaded('members') ? $this->members->count() : $this->members()->count();

        return [
            'id'                   => $this->id,
            'academic_term_id'     => $this->academic_term_id,
            'supervisor_id'        => $this->supervisor_id,
            'leader_id'            => $this->leader_id,
            'name'                 => $this->name,
            'team_size_limit'      => $this->team_size_limit,
            'status'               => $this->status,
            'status_label'         => $statusEnum ? $statusEnum->label() : $this->status,
            'active_members_count' => $activeMembersCount,
            'remaining_spots'      => max(0, $this->team_size_limit - $activeMembersCount),
            'is_locked'            => $this->isLocked(),
            'locked_at'            => $this->locked_at?->toISOString(),
            'closed_at'            => $this->closed_at?->toISOString(),
            'created_at'           => $this->created_at?->toISOString(),
            'updated_at'           => $this->updated_at?->toISOString(),
            'leader'               => new UserResource($this->whenLoaded('leader')),
            'supervisor'           => new SupervisorProfileResource($this->whenLoaded('supervisor')),
            'academic_term'        => new AcademicTermResource($this->whenLoaded('academicTerm')),
            'members'              => TeamMemberResource::collection($this->whenLoaded('members')),
            'pending_invitations'  => TeamInvitationResource::collection($this->whenLoaded('pendingInvitations')),
        ];
    }
}
