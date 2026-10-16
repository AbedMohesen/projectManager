<?php

namespace App\Http\Controllers;

use App\Http\Resources\NotificationResource;
use App\Models\Notification;
use App\Services\NotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/**
 * In-Platform Notification Controller (Phase 1.1.5, FR-32, FR-32a, FR-32b, FR-32d).
 */
class NotificationController extends Controller
{
    public function __construct(
        protected NotificationService $notificationService
    ) {}

    /**
     * List current user's notifications.
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $status = $request->query('status');
        if ($request->boolean('unread')) {
            $status = 'unread';
        }

        $perPage = (int) $request->query('per_page', 15);
        $notifications = $this->notificationService->getUserNotifications(
            $request->user()->id,
            $status,
            $perPage
        );

        return NotificationResource::collection($notifications)->additional([
            'unread_count' => $this->notificationService->getUnreadCount($request->user()->id),
        ]);
    }

    /**
     * Get unread notification count.
     */
    public function unreadCount(Request $request): JsonResponse
    {
        return response()->json([
            'unread_count' => $this->notificationService->getUnreadCount($request->user()->id),
        ]);
    }

    /**
     * Mark a specific notification as read.
     */
    public function markAsRead(Request $request, string $id): JsonResponse
    {
        $notification = Notification::findOrFail($id);

        if ((int) $request->user()->id !== (int) $notification->user_id) {
            abort(403, 'Unauthorized.');
        }

        $updated = $this->notificationService->markAsRead($notification);

        return response()->json([
            'message' => 'Notification marked as read.',
            'data'    => new NotificationResource($updated),
            'unread_count' => $this->notificationService->getUnreadCount($request->user()->id),
        ]);
    }

    /**
     * Mark all notifications as read for current user.
     */
    public function markAllAsRead(Request $request): JsonResponse
    {
        $count = $this->notificationService->markAllAsRead($request->user()->id);

        return response()->json([
            'message'       => 'All notifications marked as read.',
            'updated_count' => $count,
            'unread_count'  => 0,
        ]);
    }

    /**
     * Delete a notification.
     */
    public function destroy(Request $request, string $id): JsonResponse
    {
        $notification = Notification::findOrFail($id);

        if ((int) $request->user()->id !== (int) $notification->user_id) {
            abort(403, 'Unauthorized.');
        }

        $this->notificationService->delete($notification);

        return response()->json([
            'message' => 'Notification deleted successfully.',
            'unread_count' => $this->notificationService->getUnreadCount($request->user()->id),
        ]);
    }
}
