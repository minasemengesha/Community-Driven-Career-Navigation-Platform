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
// Gets pending language suggestions and their vote information.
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
                    FROM languagesuggestionvotes v
                    WHERE v.suggestionId = s.suggestionId
                ) AS voteCount,
                CASE WHEN EXISTS (
                    SELECT 1
                    FROM languagesuggestionvotes v
                    WHERE v.suggestionId = s.suggestionId
                      AND (
                        (:viewerUserId IS NOT NULL
                         AND v.userId = :viewerUserIdMatch)
                        OR
                        (:viewerGuestId IS NOT NULL
                         AND v.guestId = :viewerGuestIdMatch)
                      )
                ) THEN 1 ELSE 0 END AS hasVoted
             FROM languagesuggestions s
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

    public function createSuggestion(
        string $languageName,
        ?int $userId,
        ?int $guestId
    ): array {
        if ($userId !== null && $guestId !== null) {
            return [
                'success' => false,
                'message' => 'Invalid submitter identity.'
            ];
        }

        try {
            $query = $this->pdo->prepare(
                "INSERT INTO languagesuggestions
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
// Records a user's or guest's vote for a language suggestion.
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
                 FROM languagesuggestions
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
                "INSERT INTO languagesuggestionvotes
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

    /**
     * Retrieve pending suggestions for administrators.
     */
    public function getAdminSuggestions(): array
    {
        $query = $this->pdo->query(
            "SELECT
                s.suggestionId,
                s.languageName,
                s.description,
                s.createdAt,
                s.suggestedByUserId,
                s.suggestedByGuestId,
                (
                    SELECT COUNT(*)
                    FROM languagesuggestionvotes v
                    WHERE v.suggestionId = s.suggestionId
                ) AS voteCount
             FROM languagesuggestions s
             WHERE s.suggestionStatus = 'pending'
             ORDER BY voteCount DESC, s.createdAt ASC"
        );

        return $query->fetchAll(PDO::FETCH_ASSOC);
    }

    /**
     * Approve/reject a suggestion.
     * Approval and topic creation happen in one transaction.
     */
    public function reviewSuggestion(
        int $suggestionId,
        string $decision
    ): array {
        if (
            $suggestionId <= 0 ||
            !in_array($decision, ['approved', 'rejected'], true)
        ) {
            return [
                'success' => false,
                'message' => 'Invalid suggestion review.'
            ];
        }

        try {
            $this->pdo->beginTransaction();

            $find = $this->pdo->prepare(
                "SELECT suggestionId, languageName
                 FROM languagesuggestions
                 WHERE suggestionId = :id
                   AND suggestionStatus = 'pending'
                 FOR UPDATE"
            );

            $find->execute([':id' => $suggestionId]);
            $suggestion = $find->fetch(PDO::FETCH_ASSOC);

            if (!$suggestion) {
                $this->pdo->rollBack();

                return [
                    'success' => false,
                    'message' => 'Suggestion not found or already reviewed.'
                ];
            }

            if ($decision === 'approved') {
                // Do not duplicate an existing directory topic.
                $topicCheck = $this->pdo->prepare(
                    "SELECT topicId
                     FROM learningtopics
                     WHERE topicName = :name
                     LIMIT 1"
                );

                $topicCheck->execute([
                    ':name' => $suggestion['languageName']
                ]);

                if (!$topicCheck->fetchColumn()) {
                    $insertTopic = $this->pdo->prepare(
                        "INSERT INTO learningtopics (topicName)
                         VALUES (:name)"
                    );

                    $insertTopic->execute([
                        ':name' => $suggestion['languageName']
                    ]);
                }
            }

            $update = $this->pdo->prepare(
                "UPDATE languagesuggestions
                 SET suggestionStatus = :status
                 WHERE suggestionId = :id
                   AND suggestionStatus = 'pending'"
            );

            $update->execute([
                ':status' => $decision,
                ':id' => $suggestionId
            ]);

            $this->pdo->commit();

            return [
                'success' => true,
                'message' => $decision === 'approved'
                    ? 'Suggestion approved and added to the directory.'
                    : 'Suggestion rejected successfully.'
            ];

        } catch (\Throwable $e) {
            if ($this->pdo->inTransaction()) {
                $this->pdo->rollBack();
            }

            error_log('Language suggestion review error: ' . $e->getMessage());

            return [
                'success' => false,
                'message' => 'Could not complete the suggestion review.'
            ];
        }
    }

    /**
     * Return the actual directory topics.
     */
    public function getDirectoryLanguages(): array
    {
        $query = $this->pdo->query(
            "SELECT topicId, topicName
             FROM learningtopics
             ORDER BY topicName ASC"
        );

        return $query->fetchAll(PDO::FETCH_ASSOC);
    }

    /**
     * Add a directory topic.
     */
    public function addDirectoryLanguage(string $name): array
    {
        try {
            $query = $this->pdo->prepare(
                "INSERT INTO learningtopics (topicName)
                 VALUES (:name)"
            );

            $query->execute([':name' => $name]);

            return [
                'success' => true,
                'topicId' => (int) $this->pdo->lastInsertId(),
                'message' => 'Directory language added successfully.'
            ];

        } catch (PDOException $e) {
            if ($e->getCode() === '23000') {
                return [
                    'success' => false,
                    'message' => 'This language already exists in the directory.'
                ];
            }

            error_log('Directory language insert error: ' . $e->getMessage());

            return [
                'success' => false,
                'message' => 'Could not add the directory language.'
            ];
        }
    }
}
