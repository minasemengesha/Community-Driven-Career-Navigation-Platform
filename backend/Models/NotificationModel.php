<?php

declare(strict_types=1);

namespace Models;

use PDO;

class NotificationModel
{
    public function __construct(
        private PDO $pdo
    ) {
    }
// Gets all notifications belonging to a specific user.
    public function getByUserId(int $userId): array
    {
        $query = $this->pdo->prepare("
            SELECT
                notificationId,
                title,
                message,
                isRead,
                createdAt
            FROM notifications
            WHERE userId = :userId
            ORDER BY createdAt DESC, notificationId DESC
        ");

        $query->execute([
            ':userId' => $userId
        ]);

        return $query->fetchAll(PDO::FETCH_ASSOC);
    }

  // Counts how many notifications the user has not read yet.
    public function countUnread(int $userId): int
    {
        $query = $this->pdo->prepare("
            SELECT COUNT(*)
            FROM notifications
            WHERE userId = :userId
              AND isRead = 0
        ");

        $query->execute([
            ':userId' => $userId
        ]);

        return (int) $query->fetchColumn();
    }

    /**
     * Mark one notification as read.
     */
    public function markAsRead(
        int $notificationId,
        int $userId
    ): bool {
        $query = $this->pdo->prepare("
            UPDATE notifications
            SET isRead = 1
            WHERE notificationId = :notificationId
              AND userId = :userId
        ");

        $query->execute([
            ':notificationId' => $notificationId,
            ':userId' => $userId
        ]);

        return $query->rowCount() > 0;
    }

    /**
     * Mark all notifications as read for one user.
     */
    public function markAllAsRead(int $userId): int
    {
        $query = $this->pdo->prepare("
            UPDATE notifications
            SET isRead = 1
            WHERE userId = :userId
              AND isRead = 0
        ");

        $query->execute([
            ':userId' => $userId
        ]);

        return $query->rowCount();
    }
}
