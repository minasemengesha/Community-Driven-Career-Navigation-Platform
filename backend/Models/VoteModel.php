<?php

declare(strict_types=1);

namespace Models;

use PDO;
use PDOException;

class VoteModel
{
    public function __construct(
        private PDO $pdo
    ) {
    }

    public function castVote(
        int $resourceId,
        ?int $userId,
        ?int $guestId,
        bool $canEarnPoints = false
    ): array {

        if ($resourceId <= 0) {
            return [
                'success' => false,
                'message' => 'Invalid resource ID.'
            ];
        }

        if (($userId === null) === ($guestId === null)) {
            return [
                'success' => false,
                'message' => 'Invalid voter identity.'
            ];
        }

        try {
            $this->pdo->beginTransaction();

            // Lock the registered user's record.
            if ($userId !== null) {
                $userQuery = $this->pdo->prepare(
                    "SELECT userId
                     FROM users
                     WHERE userId = :userId
                     FOR UPDATE"
                );

                $userQuery->execute([
                    ':userId' => $userId
                ]);

                if (!$userQuery->fetch(PDO::FETCH_ASSOC)) {
                    $this->pdo->rollBack();

                    return [
                        'success' => false,
                        'message' => 'User account not found.'
                    ];
                }
            }

            // Confirm that the resource is published.
            $resourceQuery = $this->pdo->prepare(
                "SELECT resourceId
                 FROM resources
                 WHERE resourceId = :resourceId
                   AND resourceStatus = 'published'
                 FOR UPDATE"
            );

            $resourceQuery->execute([
                ':resourceId' => $resourceId
            ]);

            if (!$resourceQuery->fetch(PDO::FETCH_ASSOC)) {
                $this->pdo->rollBack();

                return [
                    'success' => false,
                    'message' => 'Resource not found or unavailable.'
                ];
            }

            // Record the vote.
            $voteQuery = $this->pdo->prepare(
                "INSERT INTO votes
                    (resourceId, userId, guestId)
                 VALUES
                    (:resourceId, :userId, :guestId)"
            );

            $voteQuery->execute([
                ':resourceId' => $resourceId,
                ':userId' => $userId,
                ':guestId' => $guestId
            ]);

            $pointsAwarded = 0;

            // Only eligible registered users earn points.
            if ($userId !== null && $canEarnPoints) {

                $countQuery = $this->pdo->prepare(
                    "SELECT COUNT(*)
                     FROM votes
                     WHERE userId = :userId"
                );

                $countQuery->execute([
                    ':userId' => $userId
                ]);

                $totalVotes = (int) $countQuery->fetchColumn();

                // One point for every five successful votes.
                $earnedPoints = intdiv($totalVotes, 5);

                // Find previously awarded voting points.
                $awardedQuery = $this->pdo->prepare(
                    "SELECT COALESCE(SUM(points), 0)
                     FROM pointtransactions
                     WHERE userId = :userId
                       AND transactionType = 'award'
                       AND recommendationId IS NULL
                       AND description = 'Voting reward'"
                );

                $awardedQuery->execute([
                    ':userId' => $userId
                ]);
// Checks how many voting points the user has already received.
                $alreadyAwarded = (int) $awardedQuery->fetchColumn();
// Calculates the additional points the user can receive.
                $newPoints = $earnedPoints - $alreadyAwarded;

                if ($newPoints > 0) {
                    $pointQuery = $this->pdo->prepare(
                        "INSERT INTO pointtransactions
                            (userId, recommendationId, points,
                             transactionType, description)
                         VALUES
                            (:userId, NULL, :points,
                             'award', 'Voting reward')"
                    );

                    $pointQuery->execute([
                        ':userId' => $userId,
                        ':points' => $newPoints
                    ]);

                    $pointsAwarded = $newPoints;
                }
            }

            $this->pdo->commit();

            return [
                'success' => true,
                'message' => 'Vote recorded successfully.',
                'pointsAwarded' => $pointsAwarded
            ];

        } catch (PDOException $e) {

            if ($this->pdo->inTransaction()) {
                $this->pdo->rollBack();
            }

            if ($e->getCode() === '23000') {
                return [
                    'success' => false,
                    'message' => 'You have already voted for this resource.'
                ];
            }

            error_log('VoteModel Error: ' . $e->getMessage());

            return [
                'success' => false,
                'message' => 'A database error occurred while recording your vote.'
            ];

        } catch (\Throwable $e) {

            if ($this->pdo->inTransaction()) {
                $this->pdo->rollBack();
            }

            error_log('VoteModel Error: ' . $e->getMessage());

            return [
                'success' => false,
                'message' => 'An unexpected error occurred.'
            ];
        }
    }
}
