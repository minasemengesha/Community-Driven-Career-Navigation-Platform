<?php

declare(strict_types=1);

namespace Models;

use PDO;
use PDOException;

class ResourceModel
{
    public function __construct(private PDO $db)
    {
    }

    /**
     * Retrieve published resources with optional filters.
     */
    public function getPublishedResources(
        ?string $type = null,
        ?string $language = null,
        ?string $search = null
    ): array {
        $sql = "
            SELECT
                r.resourceId,
                r.title,
                r.description,
                r.content,
                r.resourceUrl,
                r.resourceType,
                r.accessType,
                r.accessDescription,
                r.certificateStatus,
                r.isFeatured,
                r.resourceRank,
                t.topicName,
                c.categoryName,
                COALESCE(v.voteCount, 0) AS votes

            FROM resources AS r

            INNER JOIN learningTopics AS t
                ON r.topicId = t.topicId

            INNER JOIN resourceCategories AS c
                ON r.categoryId = c.categoryId

            LEFT JOIN (
                SELECT
                    resourceId,
                    COUNT(*) AS voteCount
                FROM votes
                GROUP BY resourceId
            ) AS v
                ON r.resourceId = v.resourceId

            WHERE r.resourceStatus = 'published'
        ";

        $params = [];

        // Resource type filter.
        if ($type !== null && $type !== '') {
            $sql .= " AND r.resourceType = :resourceType";
            $params['resourceType'] = $type;
        }

        // Programming language filter.
        if ($language !== null && $language !== '') {
            $sql .= " AND t.topicName = :topicName";
            $params['topicName'] = $language;
        }

        // Search filter.
        if ($search !== null && $search !== '') {
            $sql .= "
                AND (
                    r.title LIKE :searchTitle
                    OR r.description LIKE :searchDescription
                    OR r.content LIKE :searchContent
                )
            ";

            $searchTerm = '%' . $search . '%';

            $params['searchTitle'] = $searchTerm;
            $params['searchDescription'] = $searchTerm;
            $params['searchContent'] = $searchTerm;
        }

        // Featured resources first.
        $sql .= "
            ORDER BY
                r.isFeatured DESC,
                r.resourceRank ASC,
                r.resourceId ASC
        ";

        try {
            $stmt = $this->db->prepare($sql);
            $stmt->execute($params);

            return $stmt->fetchAll(PDO::FETCH_ASSOC);

        } catch (PDOException $e) {
            error_log('ResourceModel Error: ' . $e->getMessage());
            throw $e;
        }
    }

    /**
     * Retrieve one published resource by ID.
     */
    public function getResourceById(int $resourceId): ?array
    {
        $sql = "
            SELECT
                r.resourceId,
                r.title,
                r.description,
                r.content,
                r.resourceUrl,
                r.resourceType,
                r.accessType,
                r.accessDescription,
                r.certificateStatus,
                r.isFeatured,
                r.resourceRank,
                t.topicName,
                c.categoryName,
                COALESCE(v.voteCount, 0) AS votes

            FROM resources AS r

            INNER JOIN learningTopics AS t
                ON r.topicId = t.topicId

            INNER JOIN resourceCategories AS c
                ON r.categoryId = c.categoryId

            LEFT JOIN (
                SELECT
                    resourceId,
                    COUNT(*) AS voteCount
                FROM votes
                GROUP BY resourceId
            ) AS v
                ON r.resourceId = v.resourceId

            WHERE r.resourceId = :resourceId
              AND r.resourceStatus = 'published'

            LIMIT 1
        ";

        try {
            $stmt = $this->db->prepare($sql);

            $stmt->execute([
                'resourceId' => $resourceId
            ]);

            $resource = $stmt->fetch(PDO::FETCH_ASSOC);

            return $resource ?: null;

        } catch (PDOException $e) {
            error_log('ResourceModel Error: ' . $e->getMessage());
            throw $e;
        }
    }

/**
 * Save a resource vote from a guest.
 */
public function voteAsGuest(int $resourceId, string $guestToken): bool
{
    if ($resourceId <= 0 || !preg_match('/^[a-f0-9]{32}$/', $guestToken)) {
        throw new \InvalidArgumentException('Invalid resource ID or guest token.');
    }

    $identifierHash = hash('sha256', $guestToken);

    try {
        $this->db->beginTransaction();

        // Confirm that the resource is published.
        $resourceStmt = $this->db->prepare(
            "SELECT resourceId
             FROM resources
             WHERE resourceId = :resourceId
               AND resourceStatus = 'published'
             LIMIT 1"
        );

        $resourceStmt->execute(['resourceId' => $resourceId]);

        if (!$resourceStmt->fetchColumn()) {
            $this->db->rollBack();
            return false;
        }

        // Register or retrieve the guest identity.
        $guestStmt = $this->db->prepare(
            "INSERT INTO guestIdentifiers (identifierHash)
             VALUES (:identifierHash)
             ON DUPLICATE KEY UPDATE lastSeenAt = CURRENT_TIMESTAMP"
        );

        $guestStmt->execute(['identifierHash' => $identifierHash]);

        $guestLookup = $this->db->prepare(
            "SELECT guestId
             FROM guestIdentifiers
             WHERE identifierHash = :identifierHash
             LIMIT 1"
        );

        $guestLookup->execute(['identifierHash' => $identifierHash]);
        $guestId = (int) $guestLookup->fetchColumn();

        // Record the vote. The database unique key prevents duplicates.
        $voteStmt = $this->db->prepare(
            "INSERT INTO votes (resourceId, guestId)
             VALUES (:resourceId, :guestId)"
        );

        $voteStmt->execute([
            'resourceId' => $resourceId,
            'guestId' => $guestId
        ]);

        $this->db->commit();

        return true;

    } catch (\PDOException $e) {
        if ($this->db->inTransaction()) {
            $this->db->rollBack();
        }

        // MySQL duplicate-key error.
        if (isset($e->errorInfo[1]) && (int) $e->errorInfo[1] === 1062) {
            return false;
        }

throw $e;

    } catch (\Throwable $e) {
        if ($this->db->inTransaction()) {
            $this->db->rollBack();
        }

        throw $e;
    }
}

/**
 * Save a resource vote from a registered user.
 */
public function voteAsUser(int $resourceId, int $userId): bool
{
    if ($resourceId <= 0 || $userId <= 0) {
        throw new \InvalidArgumentException(
            'Invalid resource ID or user ID.'
        );
    }

    try {
        $this->db->beginTransaction();

        // Confirm that the resource is published.
        $resourceStmt = $this->db->prepare(
            "SELECT resourceId
             FROM resources
             WHERE resourceId = :resourceId
               AND resourceStatus = 'published'
             LIMIT 1"
        );

        $resourceStmt->execute([
            'resourceId' => $resourceId
        ]);

        if (!$resourceStmt->fetchColumn()) {
            $this->db->rollBack();
            return false;
        }

        // Record the registered user's vote.
        $voteStmt = $this->db->prepare(
            "INSERT INTO votes (resourceId, userId)
             VALUES (:resourceId, :userId)"
        );

        $voteStmt->execute([
            'resourceId' => $resourceId,
            'userId' => $userId
        ]);

        $this->db->commit();

        return true;

    } catch (PDOException $e) {
        if ($this->db->inTransaction()) {
            $this->db->rollBack();
        }

        // Prevent duplicate votes.
        if (
            isset($e->errorInfo[1]) &&
            (int) $e->errorInfo[1] === 1062
        ) {
            return false;
        }

        throw $e;

    } catch (\Throwable $e) {
        if ($this->db->inTransaction()) {
            $this->db->rollBack();
        }

        throw $e;
    }
}
}