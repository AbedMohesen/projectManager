<?php

use App\Models\Conversation;
use Illuminate\Support\Facades\Broadcast;

Broadcast::channel('App.Models.User.{id}', function ($user, $id) {
    return (int) $user->id === (int) $id;
});

Broadcast::channel('users.{id}', function ($user, $id) {
    return (int) $user->id === (int) $id;
});

Broadcast::channel('conversations.{id}', function ($user, $id) {
    // Coordinators and administrators are strictly prohibited from viewing conversation content (FR-27a, US-100)
    $roleName = $user->role?->name;
    if ($roleName === 'coordinator' || $roleName === 'admin') {
        return false;
    }

    $conversation = Conversation::with(['team.members', 'team.supervisor'])->find($id);
    if (! $conversation || ! $conversation->team) {
        return false;
    }

    $isMember = $conversation->team->members->contains('student_id', $user->id);
    $isSupervisor = (int) ($conversation->team->supervisor?->user_id) === (int) $user->id;

    return $isMember || $isSupervisor;
});
