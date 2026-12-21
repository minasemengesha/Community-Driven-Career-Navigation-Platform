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
}