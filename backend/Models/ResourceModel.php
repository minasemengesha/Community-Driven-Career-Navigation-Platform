<?php

declare(strict_types=1);

namespace Models;

use PDO;
use PDOException;
use InvalidArgumentException;
use Throwable;

class ResourceModel
{
    public function __construct(private PDO $db)
    {
    }

/**
 * SQL condition that protects paid promotions from appearing
 * in the public Browse Directory before an authorized placement.
 *
 * Ordinary resources remain publicly accessible when published.
 */
private function publicResourceVisibilityCondition(): string
{
    return "
        AND (
            NOT EXISTS (
                SELECT 1
                FROM promotionrequests existingRequest
                WHERE existingRequest.resourceId = r.resourceId
                  AND existingRequest.promotionType = 'paid'
            )

            OR EXISTS (
                SELECT 1
                FROM promotionrequests pr

                INNER JOIN promotionpackages pp
                    ON pp.packageId = pr.packageId

                INNER JOIN promotionplacements pl
                    ON pl.promotionRequestId = pr.promotionRequestId

                INNER JOIN paymentevidence pe
                    ON pe.evidenceId = (
                        SELECT pe2.evidenceId
                        FROM paymentevidence pe2
                        WHERE pe2.promotionRequestId = pr.promotionRequestId
                        ORDER BY pe2.uploadedAt DESC, pe2.evidenceId DESC
                        LIMIT 1
                    )

                INNER JOIN paymentverifications pv
                    ON pv.verificationId = (
                        SELECT MAX(pv2.verificationId)
                        FROM paymentverifications pv2
                        WHERE pv2.evidenceId = pe.evidenceId
                    )

                WHERE pr.resourceId = r.resourceId
                  AND pr.promotionType = 'paid'
                  AND pr.promotionStatus = 'approved'
                  AND pp.advertisementFormat = 'Browse Page'
                  AND pl.placementLocation = 'Browse Page'
                  AND pl.placementStatus IN ('active', 'scheduled')
                  AND pl.startDate <= CURRENT_TIMESTAMP
                  AND pl.endDate > CURRENT_TIMESTAMP
                  AND pv.verificationStatus = 'verified'
            )
        )
    ";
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

            INNER JOIN learningtopics AS t
                ON r.topicId = t.topicId

            INNER JOIN resourcecategories AS c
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
$sql .= $this->publicResourceVisibilityCondition();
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

            INNER JOIN learningtopics AS t
                ON r.topicId = t.topicId

            INNER JOIN resourcecategories AS c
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
" . $this->publicResourceVisibilityCondition() . "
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
// Creates a secure hash to identify the guest voter.
    $identifierHash = hash('sha256', $guestToken);

    try {
        $this->db->beginTransaction();

        // Confirm that the resource is published.
        $resourceStmt = $this->db->prepare(
    "SELECT r.resourceId
     FROM resources r
     WHERE r.resourceId = :resourceId
       AND r.resourceStatus = 'published'"
     . $this->publicResourceVisibilityCondition() .
    " LIMIT 1"
);

        $resourceStmt->execute(['resourceId' => $resourceId]);

        if (!$resourceStmt->fetchColumn()) {
            $this->db->rollBack();
            return false;
        }

        // Register or retrieve the guest identity.
        $guestStmt = $this->db->prepare(
            "INSERT INTO guestidentifiers (identifierHash)
             VALUES (:identifierHash)
             ON DUPLICATE KEY UPDATE lastSeenAt = CURRENT_TIMESTAMP"
        );

        $guestStmt->execute(['identifierHash' => $identifierHash]);

        $guestLookup = $this->db->prepare(
            "SELECT guestId
             FROM guestidentifiers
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
    "SELECT r.resourceId
     FROM resources r
     WHERE r.resourceId = :resourceId
       AND r.resourceStatus = 'published'"
     . $this->publicResourceVisibilityCondition() .
    " LIMIT 1"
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
/**
 * Retrieve all resources for the admin Browse Directory Builder.
 * Includes pending, published, rejected, and archived resources.
 */
public function getAdminResources(): array
{
    $sql = "
        SELECT
            r.resourceId,
            r.categoryId,
            r.topicId,
            r.title,
            r.description,
            r.content,
            r.resourceUrl,
            r.resourceType,
            r.sourceOrigin,
            r.accessType,
            r.accessDescription,
            r.certificateStatus,
            r.resourceStatus,
            r.resourceRank,
            r.isFeatured,
            r.createdAt,
            t.topicName,
            c.categoryName
        FROM resources AS r
        INNER JOIN learningtopics AS t
            ON r.topicId = t.topicId
        INNER JOIN resourcecategories AS c
            ON r.categoryId = c.categoryId
        ORDER BY
            r.isFeatured DESC,
            r.resourceRank ASC,
            r.resourceId ASC
    ";

    try {
        $stmt = $this->db->query($sql);

        return $stmt->fetchAll(PDO::FETCH_ASSOC);

    } catch (PDOException $e) {
        error_log('ResourceModel Admin Error: ' . $e->getMessage());
        throw $e;
    }
}
/**
 * Create a resource directly from the administrator dashboard.
 * Administrator-created resources are published immediately.
 */
public function createAdminResource(array $data): int
{
    try {
        $this->db->beginTransaction();

        // Lock every resource, including pending and archived resources.
        $lockStmt = $this->db->query(
            "SELECT resourceId
             FROM resources
             ORDER BY isFeatured DESC, resourceRank ASC, resourceId ASC
             FOR UPDATE"
        );

        $existingIds = array_map(
            'intval',
            $lockStmt->fetchAll(PDO::FETCH_COLUMN)
        );
// Counts existing resources before assigning the new display position.
        $totalResources = count($existingIds);
        $newRank = (int) ($data['resourceRank'] ?? 0);

        if ($newRank < 1 || $newRank > $totalResources + 1) {
            throw new InvalidArgumentException(
                'Display rank must be between 1 and ' . ($totalResources + 1) . '.'
            );
        }

        // Normalize existing ranks to prevent gaps or duplicates.
        $rankStmt = $this->db->prepare(
            'UPDATE resources
             SET resourceRank = :resourceRank
             WHERE resourceId = :resourceId'
        );

        foreach ($existingIds as $index => $existingId) {
            $rankStmt->execute([
                ':resourceRank' => $index + 1,
                ':resourceId' => $existingId
            ]);
        }

        // Make room at the administrator-selected position.
        $shiftStmt = $this->db->prepare(
            'UPDATE resources
             SET resourceRank = resourceRank + 1
             WHERE resourceRank >= :resourceRank'
        );

        $shiftStmt->execute([
            ':resourceRank' => $newRank
        ]);

        // Insert the new resource at the requested rank.
        $sql = "
            INSERT INTO resources (
                categoryId,
                topicId,
                title,
                description,
                resourceUrl,
                resourceType,
                sourceOrigin,
                accessType,
                accessDescription,
                certificateStatus,
                resourceStatus,
                resourceRank,
                isFeatured
            ) VALUES (
                :categoryId,
                :topicId,
                :title,
                :description,
                :resourceUrl,
                :resourceType,
                :sourceOrigin,
                :accessType,
                :accessDescription,
                :certificateStatus,
                'published',
                :resourceRank,
                0
            )
        ";

        $stmt = $this->db->prepare($sql);

        $stmt->execute([
            ':categoryId' => $data['categoryId'],
            ':topicId' => $data['topicId'],
            ':title' => $data['title'],
            ':description' => $data['description'],
            ':resourceUrl' => $data['resourceUrl'],
            ':resourceType' => $data['resourceType'],
            ':sourceOrigin' => $data['sourceOrigin'],
            ':accessType' => $data['accessType'],
            ':accessDescription' => $data['accessDescription'] ?? null,
            ':certificateStatus' => $data['certificateStatus'],
            ':resourceRank' => $newRank
        ]);

        $resourceId = (int) $this->db->lastInsertId();

        $this->db->commit();

        return $resourceId;

    } catch (Throwable $e) {
        if ($this->db->inTransaction()) {
            $this->db->rollBack();
        }

        error_log(
            'ResourceModel Create Admin Resource Error: '
            . $e->getMessage()
        );

        throw $e;
    }
}
/**
 * Update an existing resource from the administrator dashboard.
 */
public function updateAdminResource(int $resourceId, array $data): bool
{
    try {
        $this->db->beginTransaction();

        // Lock all resources so rank changes remain consistent.
        $lockStmt = $this->db->query(
            "SELECT resourceId
             FROM resources
             ORDER BY isFeatured DESC, resourceRank ASC, resourceId ASC
             FOR UPDATE"
        );

        $existingIds = array_map(
            'intval',
            $lockStmt->fetchAll(PDO::FETCH_COLUMN)
        );

        $totalResources = count($existingIds);
        $newRank = (int) ($data['resourceRank'] ?? 0);

        if (!in_array($resourceId, $existingIds, true)) {
            throw new InvalidArgumentException(
                'The requested resource was not found.'
            );
        }

        if ($newRank < 1 || $newRank > $totalResources) {
            throw new InvalidArgumentException(
                'Display rank must be between 1 and ' . $totalResources . '.'
            );
        }

        // Normalize existing ranks before moving the resource.
        $rankStmt = $this->db->prepare(
            'UPDATE resources
             SET resourceRank = :resourceRank
             WHERE resourceId = :resourceId'
        );

        foreach ($existingIds as $index => $existingId) {
            $rankStmt->execute([
                ':resourceRank' => $index + 1,
                ':resourceId' => $existingId
            ]);
        }

        $oldRank = array_search($resourceId, $existingIds, true) + 1;

        // Move other resources to close the old position or open the new one.
        if ($newRank < $oldRank) {
            $shiftStmt = $this->db->prepare(
                'UPDATE resources
                 SET resourceRank = resourceRank + 1
                 WHERE resourceRank >= :newRank
                   AND resourceRank < :oldRank
                   AND resourceId <> :resourceId'
            );

            $shiftStmt->execute([
                ':newRank' => $newRank,
                ':oldRank' => $oldRank,
                ':resourceId' => $resourceId
            ]);

        } elseif ($newRank > $oldRank) {
            $shiftStmt = $this->db->prepare(
                'UPDATE resources
                 SET resourceRank = resourceRank - 1
                 WHERE resourceRank > :oldRank
                   AND resourceRank <= :newRank
                   AND resourceId <> :resourceId'
            );

            $shiftStmt->execute([
                ':oldRank' => $oldRank,
                ':newRank' => $newRank,
                ':resourceId' => $resourceId
            ]);
        }

        // Update the selected resource and its other details.
        $sql = "
            UPDATE resources
            SET
                categoryId = :categoryId,
                topicId = :topicId,
                title = :title,
                description = :description,
                resourceUrl = :resourceUrl,
                resourceType = :resourceType,
                sourceOrigin = :sourceOrigin,
                accessType = :accessType,
                accessDescription = :accessDescription,
                certificateStatus = :certificateStatus,
                resourceRank = :resourceRank
            WHERE resourceId = :resourceId
        ";

        $stmt = $this->db->prepare($sql);

        $stmt->execute([
            ':categoryId' => $data['categoryId'],
            ':topicId' => $data['topicId'],
            ':title' => $data['title'],
            ':description' => $data['description'],
            ':resourceUrl' => $data['resourceUrl'],
            ':resourceType' => $data['resourceType'],
            ':sourceOrigin' => $data['sourceOrigin'],
            ':accessType' => $data['accessType'],
            ':accessDescription' => $data['accessDescription'] ?? null,
            ':certificateStatus' => $data['certificateStatus'],
            ':resourceRank' => $newRank,
            ':resourceId' => $resourceId
        ]);

        $this->db->commit();

        return true;

    } catch (Throwable $e) {
        if ($this->db->inTransaction()) {
            $this->db->rollBack();
        }

        error_log(
            'ResourceModel Update Admin Resource Error: '
            . $e->getMessage()
        );

        throw $e;
    }
}
/**
 * Update the publication status of an admin resource.
 */
public function updateAdminResourceStatus(
    int $resourceId,
    string $status
): bool {
    $allowedStatuses = [
        'pending',
        'published',
        'rejected',
        'archived'
    ];

    if (!in_array($status, $allowedStatuses, true)) {
        throw new InvalidArgumentException(
            'Invalid resource status.'
        );
    }

    try {
        $stmt = $this->db->prepare(
            "UPDATE resources
             SET resourceStatus = :status
             WHERE resourceId = :resourceId"
        );

        $stmt->execute([
            ':status' => $status,
            ':resourceId' => $resourceId
        ]);

        return $stmt->rowCount() > 0;

    } catch (PDOException $e) {
        error_log(
            'ResourceModel Update Status Error: '
            . $e->getMessage()
        );

        throw $e;
    }
}
/**
 * Persist the display order of admin resources.
 */
public function reorderAdminResources(array $resourceIds): bool
{
    if (empty($resourceIds)) {
        throw new InvalidArgumentException(
            'Resource order cannot be empty.'
        );
    }

    foreach ($resourceIds as $resourceId) {
    if (
        filter_var($resourceId, FILTER_VALIDATE_INT) === false ||
        (int) $resourceId < 1
    ) {
        throw new InvalidArgumentException(
            'Resource IDs must be valid positive integers.'
        );
    }
}

$resourceIds = array_map('intval', $resourceIds);

if (count($resourceIds) !== count(array_unique($resourceIds))) {
    throw new InvalidArgumentException(
        'Resource IDs must be unique.'
    );
}

    try {
        $this->db->beginTransaction();

        $stmt = $this->db->query(
            'SELECT resourceId
             FROM resources
             ORDER BY resourceId
             FOR UPDATE'
        );

        $existingIds = array_map(
            'intval',
            $stmt->fetchAll(PDO::FETCH_COLUMN)
        );

        $submittedIds = $resourceIds;
        sort($existingIds);
        sort($submittedIds);

        if ($existingIds !== $submittedIds) {
            throw new InvalidArgumentException(
                'The resource list has changed. Reload and try again.'
            );
        }

        $updateStmt = $this->db->prepare(
            'UPDATE resources
             SET resourceRank = :resourceRank
             WHERE resourceId = :resourceId'
        );

        foreach ($resourceIds as $index => $resourceId) {
            $updateStmt->execute([
                ':resourceRank' => $index + 1,
                ':resourceId' => $resourceId
            ]);
        }

        $this->db->commit();

        return true;

    } catch (Throwable $e) {
        if ($this->db->inTransaction()) {
            $this->db->rollBack();
        }

        error_log(
            'ResourceModel Reorder Admin Resources Error: '
            . $e->getMessage()
        );

        throw $e;
    }
}
}
