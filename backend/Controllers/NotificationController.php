<?php

declare(strict_types=1);

namespace Controllers;

use Core\Response;
use Models\NotificationModel;
// Validates the construct
class NotificationController
{
    public function __construct(
        private NotificationModel $notifications
    ) {
    }

 // Gets the notifications and unread count for the logged-in user.
    public function index(): never
    {
        if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
            Response::json(405, [
                'success' => false,
                'message' => 'Method not allowed.'
            ]);
        }

        $userId = $this->getAuthenticatedUserId();

        if ($userId === null) {
            Response::json(401, [
                'success' => false,
                'message' => 'Please log in first.'
            ]);
        }

        Response::json(200, [
            'success' => true,
            'notifications' =>
                $this->notifications->getByUserId($userId),
            'unreadCount' =>
                $this->notifications->countUnread($userId)
        ]);
    }

   // Marks a specific notification as read after checking the user's access.
    public function markAsRead(int $notificationId): never
    {
        if ($_SERVER['REQUEST_METHOD'] !== 'PUT') {
            Response::json(405, [
                'success' => false,
                'message' => 'Method not allowed.'
            ]);
        }

        $this->validateCsrfToken();
        $userId = $this->getAuthenticatedUserId();

        if ($userId === null) {
            Response::json(401, [
                'success' => false,
                'message' => 'Please log in first.'
            ]);
        }

        if ($notificationId <= 0) {
            Response::json(400, [
                'success' => false,
                'message' => 'Invalid notification ID.'
            ]);
        }

        $updated = $this->notifications->markAsRead(
            $notificationId,
            $userId
        );

        if (!$updated) {
            Response::json(404, [
                'success' => false,
                'message' => 'Notification not found or already read.'
            ]);
        }

        Response::json(200, [
            'success' => true,
            'message' => 'Notification marked as read.'
        ]);
    }
// Marks all notifications belonging to the logged-in user as read.
    public function markAllAsRead(): never
    {
        if ($_SERVER['REQUEST_METHOD'] !== 'PUT') {
            Response::json(405, [
                'success' => false,
                'message' => 'Method not allowed.'
            ]);
        }

        $this->validateCsrfToken();
        $userId = $this->getAuthenticatedUserId();

        if ($userId === null) {
            Response::json(401, [
                'success' => false,
                'message' => 'Please log in first.'
            ]);
        }

        $updated = $this->notifications->markAllAsRead($userId);

        Response::json(200, [
            'success' => true,
            'message' => 'Notifications marked as read.',
            'updatedCount' => $updated
        ]);
    }

    /**
     * Get the authenticated user ID from the session.
     */
    private function getAuthenticatedUserId(): ?int
    {
        $userId = $_SESSION['auth_user']['id'] ?? null;

        if (!is_numeric($userId) || (int) $userId <= 0) {
            return null;
        }

        return (int) $userId;
    }
    /**
     * Validate the session CSRF token for write requests.
     */
    private function validateCsrfToken(): void
    {
        $token = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';

        if (
            !isset($_SESSION['csrf_token']) ||
            !hash_equals($_SESSION['csrf_token'], $token)
        ) {
            Response::json(403, [
                'success' => false,
                'message' => 'Invalid security token.'
            ]);
        }
    }
}
