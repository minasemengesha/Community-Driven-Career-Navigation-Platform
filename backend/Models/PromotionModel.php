
<?php

declare(strict_types=1);

namespace Models;

use PDO;
use Throwable;
use RuntimeException;

class PromotionModel
{
    public function __construct(private PDO $db)
    {
    }

    /**
     * Get all active promotion packages.
     */
    public function getActivePackages(): array
    {
        $sql = "
            SELECT
                packageId,
                packageName,
                advertisementFormat,
                durationDays,
                feeAmount
            FROM promotionPackages
            WHERE isActive = 1
            ORDER BY feeAmount ASC
        ";

        $stmt = $this->db->prepare($sql);
        $stmt->execute();

        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    /**
     * Find one active package by its exact name.
     */
    public function getActivePackageByName(string $packageName): ?array
    {
        $sql = "
            SELECT
                packageId,
                packageName,
                advertisementFormat,
                durationDays,
                feeAmount
            FROM promotionPackages
            WHERE packageName = :packageName
              AND isActive = 1
            LIMIT 1
        ";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'packageName' => $packageName
        ]);

        $package = $stmt->fetch(PDO::FETCH_ASSOC);

        return $package ?: null;
    }

    /**
     * Find or create a resource category.
     */
    public function findOrCreateCategoryId(string $categoryName): int
    {
        $sql = "
            INSERT INTO resourceCategories (categoryName)
            VALUES (:categoryName)
            ON DUPLICATE KEY UPDATE
                categoryId = LAST_INSERT_ID(categoryId)
        ";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'categoryName' => trim($categoryName)
        ]);

        return (int) $this->db->lastInsertId();
    }

    /**
     * Find or create a learning topic.
     */
    public function findOrCreateTopicId(string $topicName): int
    {
        $sql = "
            INSERT INTO learningTopics (topicName)
            VALUES (:topicName)
            ON DUPLICATE KEY UPDATE
                topicId = LAST_INSERT_ID(topicId)
        ";

        $stmt = $this->db->prepare($sql);
        $stmt->execute([
            'topicName' => trim($topicName)
        ]);

        return (int) $this->db->lastInsertId();
    }

    /**
     * Save the resource and promotion request together.
     */
    public function createPromotionRequest(
        int $userId,
        int $packageId,
        array $resource
    ): array {

        if ($userId <= 0 || $packageId <= 0) {
            throw new RuntimeException(
                'Invalid user or promotion package.'
            );
        }

        $this->db->beginTransaction();

        try {

            // Confirm that the package is active.
            $packageSql = "
                SELECT packageId, feeAmount
                FROM promotionPackages
                WHERE packageId = :packageId
                  AND isActive = 1
                LIMIT 1
                FOR UPDATE
            ";

            $packageStmt = $this->db->prepare($packageSql);
            $packageStmt->execute([
                'packageId' => $packageId
            ]);

            $package = $packageStmt->fetch(PDO::FETCH_ASSOC);

            if (!$package) {
                throw new RuntimeException(
                    'The selected promotion package is unavailable.'
                );
            }

            // Get or create category and topic records.
            $categoryId = $this->findOrCreateCategoryId(
                $resource['categoryName']
            );

            $topicId = $this->findOrCreateTopicId(
                $resource['topicName']
            );

            // Insert the resource.
            $resourceSql = "
                INSERT INTO resources (
                    categoryId,
                    topicId,
                    title,
                    description,
                    resourceUrl,
                    resourceType,
                    accessType,
                    certificateStatus,
                    resourceStatus
                ) VALUES (
                    :categoryId,
                    :topicId,
                    :title,
                    :description,
                    :resourceUrl,
                    :resourceType,
                    :accessType,
                    'unavailable',
                    'pending'
                )
            ";

            $resourceStmt = $this->db->prepare($resourceSql);

            $resourceStmt->execute([
                'categoryId' => $categoryId,
                'topicId' => $topicId,
                'title' => $resource['title'],
                'description' => $resource['description'],
                'resourceUrl' => $resource['resourceUrl'],
                'resourceType' => $resource['resourceType'],
                'accessType' => $resource['accessType']
            ]);

            $resourceId = (int) $this->db->lastInsertId();

            // Insert the promotion request.
            $requestSql = "
                INSERT INTO promotionRequests (
                    userId,
                    resourceId,
                    packageId,
                    promotionType,
                    promotionStatus,
                    feeAmount
                ) VALUES (
                    :userId,
                    :resourceId,
                    :packageId,
                    'paid',
                    'pending',
                    :feeAmount
                )
            ";

            $requestStmt = $this->db->prepare($requestSql);

            $requestStmt->execute([
                'userId' => $userId,
                'resourceId' => $resourceId,
                'packageId' => $packageId,
                'feeAmount' => $package['feeAmount']
            ]);

            $promotionRequestId =
                (int) $this->db->lastInsertId();

            $this->db->commit();

            return [
                'promotionRequestId' => $promotionRequestId,
                'resourceId' => $resourceId,
                'packageId' => $packageId,
                'feeAmount' => $package['feeAmount'],
                'promotionStatus' => 'pending'
            ];

        } catch (Throwable $e) {

            if ($this->db->inTransaction()) {
                $this->db->rollBack();
            }

            throw $e;
        }
    }
}
