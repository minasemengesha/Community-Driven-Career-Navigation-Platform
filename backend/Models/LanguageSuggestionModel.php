<?php

declare(strict_types=1);

namespace Models;

use PDO;
use PDOException;

class LanguageSuggestionModel
{
    public function __construct(
        private PDO $pdo
    ) {
    }

    /**
     * Return pending suggestions and their real vote counts.
     */
    public function getPendingSuggestions(
        ?int $userId,
        ?int $guestId
    ): array {
        $query = $this->pdo->prepare(
            "SELECT
                s.suggestionId,
                s.languageName,
                s.description,
                s.createdAt,
                (
                    SELECT COUNT(*)
                    FROM languageSuggestionVotes v
                    WHERE v.suggestionId = s.suggestionId
                ) AS voteCount,
                CASE WHEN EXISTS (
                    SELECT 1
                    FROM languageSuggestionVotes v
                    WHERE v.suggestionId = s.suggestionId
                      AND (
                        (:viewerUserId IS NOT NULL
                         AND v.userId = :viewerUserIdMatch)
                        OR
                        (:viewerGuestId IS NOT NULL
                         AND v.guestId = :viewerGuestIdMatch)
                      )
                ) THEN 1 ELSE 0 END AS hasVoted
             FROM languageSuggestions s
             WHERE s.suggestionStatus = 'pending'
             ORDER BY voteCount DESC, s.createdAt ASC"
        );

        $query->execute([
            ':viewerUserId' => $userId,
            ':viewerUserIdMatch' => $userId,
            ':viewerGuestId' => $guestId,
            ':viewerGuestIdMatch' => $guestId
        ]);

        return $query->fetchAll(PDO::FETCH_ASSOC);
    }

    /**
     * Create a pending suggestion.
     */
    public function createSuggestion(
        string $languageName,
        ?int $userId,
        ?int $guestId
    ): array {
        if (($userId === null) === ($guestId === null)) {
            return [
                'success' => false,
                'message' => 'Invalid submitter identity.'
            ];
        }

        try {
            $query = $this->pdo->prepare(
                "INSERT INTO languageSuggestions
                    (languageName, suggestedByUserId, suggestedByGuestId)
                 VALUES
                    (:languageName, :userId, :guestId)"
            );

            $query->execute([
                ':languageName' => $languageName,
                ':userId' => $userId,
                ':guestId' => $guestId
            ]);

            return [
                'success' => true,
                'suggestionId' => (int) $this->pdo->lastInsertId(),
                'message' => 'Your language suggestion was submitted for review.'
            ];

        } catch (PDOException $e) {
            if ($e->getCode() === '23000') {
                return [
                    'success' => false,
                    'message' => 'This language has already been suggested.'
                ];
            }

            error_log('LanguageSuggestionModel create error: ' . $e->getMessage());

            return [
                'success' => false,
                'message' => 'A database error occurred while submitting the suggestion.'
            ];
        }
    }

    /**
     * Record one vote for a pending suggestion.
     */
    public function castVote(
        int $suggestionId,
        ?int $userId,
        ?int $guestId
    ): array {
        if (
            $suggestionId <= 0 ||
            (($userId === null) === ($guestId === null))
        ) {
            return [
                'success' => false,
                'message' => 'Invalid suggestion or voter identity.'
            ];
        }

        try {
            $this->pdo->beginTransaction();

            $suggestionQuery = $this->pdo->prepare(
                "SELECT suggestionId
                 FROM languageSuggestions
                 WHERE suggestionId = :suggestionId
                   AND suggestionStatus = 'pending'
                 FOR UPDATE"
            );

            $suggestionQuery->execute([
                ':suggestionId' => $suggestionId
            ]);

            if (!$suggestionQuery->fetch(PDO::FETCH_ASSOC)) {
                $this->pdo->rollBack();

                return [
                    'success' => false,
                    'message' => 'Suggestion not found or no longer available.'
                ];
            }

            $voteQuery = $this->pdo->prepare(
                "INSERT INTO languageSuggestionVotes
                    (suggestionId, userId, guestId)
                 VALUES
                    (:suggestionId, :userId, :guestId)"
            );

            $voteQuery->execute([
                ':suggestionId' => $suggestionId,
                ':userId' => $userId,
                ':guestId' => $guestId
            ]);

            $this->pdo->commit();

            return [
                'success' => true,
                'message' => 'Your vote was recorded successfully.'
            ];

        } catch (PDOException $e) {
            if ($this->pdo->inTransaction()) {
                $this->pdo->rollBack();
            }

            if ($e->getCode() === '23000') {
                return [
                    'success' => false,
                    'message' => 'You have already voted for this suggestion.'
                ];
            }

            error_log('LanguageSuggestionModel vote error: ' . $e->getMessage());

            return [
                'success' => false,
                'message' => 'A database error occurred while recording your vote.'
            ];

        } catch (\Throwable $e) {
            if ($this->pdo->inTransaction()) {
                $this->pdo->rollBack();
            }

            error_log('LanguageSuggestionModel vote error: ' . $e->getMessage());

            return [
                'success' => false,
                'message' => 'An unexpected error occurred.'
            ];
        }
    }
}