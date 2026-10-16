<?php

namespace App\Services;

use App\Events\NotificationSent;
use App\Models\Notification;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * Notification Service (Phase 1.1.5, FR-32, FR-32a, FR-32b, FR-32c, FR-32d).
 * Manages notification persistence, translation metadata, real-time WebSocket broadcasting, and read status.
 */
class NotificationService
{
    /**
     * Send a new real-time notification to a user with translation key and parameters.
     * Enforces FR-32d (translation_key + variables JSONB) and FR-32a (WebSocket broadcast).
     *
     * @param User|int $recipient
     * @param string $translationKey
     * @param array<string, mixed> $variables
     * @return Notification
     */
    public function send(User|int $recipient, string $translationKey, array $variables = []): Notification
    {
        $userId = $recipient instanceof User ? $recipient->id : (int) $recipient;

        $notification = Notification::create([
            'user_id' => $userId,
            'translation_key' => $translationKey,
            'variables' => $variables,
        ]);

        try {
            NotificationSent::dispatch($notification);
        } catch (Throwable $e) {
            // Log broadcast failure without disrupting transaction / core workflow
            Log::warning("WebSocket notification broadcast failed: {$e->getMessage()}", [
                'notification_id' => $notification->id,
                'user_id' => $userId,
            ]);
        }

        return $notification;
    }

    /**
     * Get paginated notifications for a specific user.
     *
     * @param int $userId
     * @param string|null $status 'unread' | 'read' | null (all)
     * @param int $perPage
     * @return LengthAwarePaginator
     */
    public function getUserNotifications(int $userId, ?string $status = null, int $perPage = 15): LengthAwarePaginator
    {
        $query = Notification::forUser($userId)->latest('created_at');

        if ($status === 'unread') {
            $query->unread();
        } elseif ($status === 'read') {
            $query->read();
        }

        return $query->paginate($perPage);
    }

    /**
     * Get unread notifications count for a user.
     *
     * @param int $userId
     * @return int
     */
    public function getUnreadCount(int $userId): int
    {
        return Notification::forUser($userId)->unread()->count();
    }

    /**
     * Mark a single notification as read.
     *
     * @param Notification $notification
     * @return Notification
     */
    public function markAsRead(Notification $notification): Notification
    {
        $notification->markAsRead();
        return $notification->fresh();
    }

    /**
     * Mark all unread notifications as read for a user.
     *
     * @param int $userId
     * @return int Number of updated notifications
     */
    public function markAllAsRead(int $userId): int
    {
        return Notification::forUser($userId)->unread()->update([
            'read_at' => now(),
            'updated_at' => now(),
        ]);
    }

    /**
     * Delete a notification.
     *
     * @param Notification $notification
     * @return bool
     */
    public function delete(Notification $notification): bool
    {
        return (bool) $notification->delete();
    }
}
