<?php

declare(strict_types=1);

namespace Models;

use PDO;
use Throwable;
use RuntimeException;
use InvalidArgumentException;

class RecommendationModel
{
    public function __construct(private PDO $db)
    {
    }

    /**
     * Retrieve recommendations for admin review.
     */
    public function getPendingRecommendations(): array
    {
        $sql = "
            SELECT
                r.recommendationId,
                r.resourceId,
                r.userId,
                r.guestId,
                r.submittedTitle,
                r.submittedUrl,
                r.description,
                r.recommendationStatus,
                r.submittedAt,

                COALESCE(u.name, 'Guest User') AS submitterName,
                u.email AS submitterEmail,

                res.title AS linkedResourceTitle,
                t.topicName

            FROM recommendations AS r

            LEFT JOIN users AS u
                ON r.userId = u.userId

            LEFT JOIN resources AS res
                ON r.resourceId = res.resourceId

            LEFT JOIN learningtopics AS t
                ON res.topicId = t.topicId

            WHERE r.recommendationStatus = 'pending'

            ORDER BY r.submittedAt ASC,
                     r.recommendationId ASC
        ";

        $stmt = $this->db->query($sql);

        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    /**
     * Approve or reject a pending recommendation.
     *
     * Registered users receive 25 points and a notification
     * when their recommendation is approved.
     * Guests receive no points.
     */
    public function reviewRecommendation(
        int $recommendationId,
        string $decision
    ): array {
        if ($recommendationId <= 0) {
            throw new \InvalidArgumentException(
                'Invalid recommendation ID.'
            );
        }

        if (!in_array($decision, ['approved', 'rejected'], true)) {
            throw new \InvalidArgumentException(
                'Invalid recommendation decision.'
            );
        }

        try {
            $this->db->beginTransaction();

            // Lock the recommendation to prevent simultaneous reviews.
            $stmt = $this->db->prepare("
                SELECT
                    recommendationId,
                    userId,
                    guestId,
                    submittedTitle,
                    recommendationStatus
                FROM recommendations
                WHERE recommendationId = :recommendationId
                FOR UPDATE
            ");

            $stmt->execute([
                'recommendationId' => $recommendationId
            ]);

            $recommendation = $stmt->fetch(PDO::FETCH_ASSOC);

            if (!$recommendation) {
                throw new RuntimeException(
                    'Recommendation not found.'
                );
            }

            if ($recommendation['recommendationStatus'] !== 'pending') {
                throw new RuntimeException(
                    'This recommendation has already been reviewed.'
                );
            }

            // Update the recommendation status.
            $update = $this->db->prepare("
                UPDATE recommendations
                SET recommendationStatus = :decision
                WHERE recommendationId = :recommendationId
            ");

            $update->execute([
                'decision' => $decision,
                'recommendationId' => $recommendationId
            ]);

            $rewarded = false;

            // Award points and notify registered users only.
            if (
                $decision === 'approved' &&
                $recommendation['userId'] !== null
            ) {
                $userId = (int) $recommendation['userId'];

                // The unique recommendationId constraint prevents
                // a second reward for the same recommendation.
                $points = $this->db->prepare("
                    INSERT INTO pointtransactions (
                        userId,
                        recommendationId,
                        points,
                        transactionType,
                        description
                    )
                    VALUES (
                        :userId,
                        :recommendationId,
                        25,
                        'award',
                        :description
                    )
                ");

                $points->execute([
                    'userId' => $userId,
                    'recommendationId' => $recommendationId,
                    'description' => 'Approved resource recommendation.'
                ]);

                $notification = $this->db->prepare("
                    INSERT INTO notifications (
                        userId,
                        title,
                        message
                    )
                    VALUES (
                        :userId,
                        :title,
                        :message
                    )
                ");

                $notification->execute([
                    'userId' => $userId,
                    'title' => 'Recommendation approved',
                    'message' =>
                        'Your recommendation "' .
                        $recommendation['submittedTitle'] .
                        '" was approved. You received 25 points.'
                ]);

                $rewarded = true;
            }

            $this->db->commit();

            return [
                'recommendationId' => $recommendationId,
                'status' => $decision,
                'rewarded' => $rewarded
            ];

        } catch (Throwable $e) {
            if ($this->db->inTransaction()) {
                $this->db->rollBack();
            }

            throw $e;
        }
    }

    /**
     * Create a pending recommendation from a registered user or guest.
     */
    public function createRecommendation(
        string $title,
        string $url,
        ?string $description,
        ?int $userId,
        ?string $guestToken
    ): int {
        if ($userId !== null && $guestToken !== null) {
            throw new InvalidArgumentException(
                'A recommendation cannot have two submitter identities.'
            );
        }

        if ($this->db->inTransaction()) {
            throw new RuntimeException(
                'Cannot create a recommendation during another transaction.'
            );
        }

        try {
            $this->db->beginTransaction();

            $guestId = null;

            if ($guestToken !== null) {
                if (!preg_match('/^[a-f0-9]{32}$/', $guestToken)) {
                    throw new InvalidArgumentException(
                        'Invalid guest identity token.'
                    );
                }
// Protects the guest identity by storing a hashed token.
                $identifierHash = hash('sha256', $guestToken);

                $guestStmt = $this->db->prepare("
                    INSERT INTO guestidentifiers (identifierHash)
                    VALUES (:identifierHash)
                    ON DUPLICATE KEY UPDATE
                        lastSeenAt = CURRENT_TIMESTAMP
                ");

                $guestStmt->execute([
                    ':identifierHash' => $identifierHash
                ]);

                $findGuest = $this->db->prepare("
                    SELECT guestId
                    FROM guestidentifiers
                    WHERE identifierHash = :identifierHash
                    LIMIT 1
                ");

                $findGuest->execute([
                    ':identifierHash' => $identifierHash
                ]);

                $guestId = (int) $findGuest->fetchColumn();

                if ($guestId <= 0) {
                    throw new RuntimeException(
                        'Unable to identify the guest submitter.'
                    );
                }
            }

            $stmt = $this->db->prepare("
                INSERT INTO recommendations (
                    resourceId,
                    userId,
                    guestId,
                    submittedTitle,
                    submittedUrl,
                    description,
                    recommendationStatus
                ) VALUES (
                    NULL,
                    :userId,
                    :guestId,
                    :submittedTitle,
                    :submittedUrl,
                    :description,
                    'pending'
                )
            ");

            $stmt->execute([
                ':userId' => $userId,
                ':guestId' => $guestId,
                ':submittedTitle' => $title,
                ':submittedUrl' => $url,
                ':description' => $description
            ]);
// Gets the ID of the newly saved recommendation.
            $recommendationId = (int) $this->db->lastInsertId();

            $this->db->commit();

            return $recommendationId;

        } catch (Throwable $e) {
            if ($this->db->inTransaction()) {
                $this->db->rollBack();
            }

            throw $e;
        }
    }
}