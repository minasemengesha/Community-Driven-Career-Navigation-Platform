
<?php

declare(strict_types=1);

namespace Models;

use PDO;
use PDOException;
use RuntimeException;
use Throwable;

class PromotionModel
{
    public function __construct(private PDO $db)
    {
    }

    /**
     * Create a resource and its promotion request.
     * Both records are saved in one transaction.
     */
    public function createPromotionRequest(
        int $userId,
        array $data
    ): int {
        try {
            $this->db->beginTransaction();

            // 1. Find the programming topic.
            $topicName = trim($data['topic']);

            $topicStmt = $this->db->prepare("
                SELECT topicId
                FROM learningTopics
                WHERE topicName = :topicName
                LIMIT 1
            ");

            $topicStmt->execute([
                'topicName' => $topicName
            ]);

            $topicId = $topicStmt->fetchColumn();

            if (!$topicId && $topicName === 'Other programming topic') {
                $topicStmt->execute([
                    'topicName' => 'Other'
                ]);

                $topicId = $topicStmt->fetchColumn();
            }

            if (!$topicId) {
                throw new RuntimeException(
                    'The selected programming topic is not available.'
                );
            }

            // 2. Find the Programming category.
            $categoryStmt = $this->db->prepare("
                SELECT categoryId
                FROM resourceCategories
                WHERE categoryName = 'Programming'
                LIMIT 1
            ");

            $categoryStmt->execute();

            $categoryId = $categoryStmt->fetchColumn();

            if (!$categoryId) {
                throw new RuntimeException(
                    'The Programming category is not available.'
                );
            }

            // 3. Get trusted package details.
            $package = $this->getPackageDetails(
                $data['promotionOption'],
                $data['customLevel'] ?? null
            );

            // 4. Find or create the corresponding package.
            $packageStmt = $this->db->prepare("
                SELECT packageId
                FROM promotionPackages
                WHERE packageName = :packageName
                LIMIT 1
            ");

            $packageStmt->execute([
                'packageName' => $package['name']
            ]);

            $packageId = $packageStmt->fetchColumn();

            if (!$packageId) {
                $insertPackage = $this->db->prepare("
                    INSERT INTO promotionPackages
                    (
                        packageName,
                        advertisementFormat,
                        durationDays,
                        feeAmount
                    )
                    VALUES
                    (
                        :packageName,
                        :format,
                        :durationDays,
                        :feeAmount
                    )
                ");

                $insertPackage->execute([
                    'packageName' => $package['name'],
                    'format' => $package['format'],
                    'durationDays' => $package['durationDays'],
                    'feeAmount' => $package['price']
                ]);

                $packageId = (int) $this->db->lastInsertId();
            }

            // 5. Save the resource as pending.
            $resourceStmt = $this->db->prepare("
                INSERT INTO resources
                (
                    categoryId,
                    topicId,
                    title,
                    description,
                    resourceUrl,
                    resourceType,
                    accessType,
                    resourceStatus
                )
                VALUES
                (
                    :categoryId,
                    :topicId,
                    :title,
                    :description,
                    :resourceUrl,
                    :resourceType,
                    :accessType,
                    'pending'
                )
            ");

            $resourceStmt->execute([
                'categoryId' => $categoryId,
                'topicId' => $topicId,
                'title' => trim($data['resourceName']),
                'description' => trim($data['description'] ?? ''),
                'resourceUrl' => trim($data['resourceUrl']),
                'resourceType' => $data['resourceType'] === 'youtube'
                    ? 'youtube_channel'
                    : 'website',
                'accessType' => $data['accessType']
            ]);

            $resourceId = (int) $this->db->lastInsertId();

            // 6. Save the promotion request as pending.
            $promotionStmt = $this->db->prepare("
                INSERT INTO promotionRequests
                (
                    userId,
                    resourceId,
                    packageId,
                    promotionType,
                    promotionStatus,
                    feeAmount
                )
                VALUES
                (
                    :userId,
                    :resourceId,
                    :packageId,
                    'paid',
                    'pending',
                    :feeAmount
                )
            ");

            $promotionStmt->execute([
                'userId' => $userId,
                'resourceId' => $resourceId,
                'packageId' => $packageId,
                'feeAmount' => $package['price']
            ]);

            $promotionRequestId = (int) $this->db->lastInsertId();

            $this->db->commit();

            return $promotionRequestId;

        } catch (Throwable $e) {
            if ($this->db->inTransaction()) {
                $this->db->rollBack();
            }

            error_log(
                'PromotionModel Error: '
                . $e->getMessage()
            );

            throw $e;
        }
    }

    /**
     * Calculate package price and duration on the server.
     */
    private function getPackageDetails(
        string $option,
        mixed $customLevel = null
    ): array {
        $packages = [
            'browse-level-1' => ['Browse Page - Level 1', 'Browse Page', 30, 120000],
            'browse-level-2' => ['Browse Page - Level 2', 'Browse Page', 30, 115000],
            'browse-level-3' => ['Browse Page - Level 3', 'Browse Page', 30, 110000],

            'home-1-week' => ['Home Page - 1 Week', 'Home Page', 7, 3000],
            'home-1-month' => ['Home Page - 1 Month', 'Home Page', 30, 10000],
            'home-3-months' => ['Home Page - 3 Months', 'Home Page', 90, 28000],
            'home-6-months' => ['Home Page - 6 Months', 'Home Page', 180, 50000],
            'home-1-year' => ['Home Page - 1 Year', 'Home Page', 365, 95000],

            'popup-1-week' => ['Popup - 1 Week', 'Popup', 7, 2000],
            'popup-1-month' => ['Popup - 1 Month', 'Popup', 30, 6000],
            'popup-3-months' => ['Popup - 3 Months', 'Popup', 90, 16000],
            'popup-6-months' => ['Popup - 6 Months', 'Popup', 180, 26000],
            'popup-1-year' => ['Popup - 1 Year', 'Popup', 365, 48000],
        ];

        if (isset($packages[$option])) {
            [$name, $format, $days, $price] = $packages[$option];

            return [
                'name' => $name,
                'format' => $format,
                'durationDays' => $days,
                'price' => $price
            ];
        }

        if ($option === 'browse-custom') {
            $level = filter_var(
                $customLevel,
                FILTER_VALIDATE_INT
            );

            if ($level === false || $level < 4 || $level > 24) {
                throw new RuntimeException(
                    'Choose a Browse Page level between 4 and 24.'
                );
            }

            $price = 120000 - (($level - 1) * 5000);

            return [
                'name' => "Browse Page - Level {$level}",
                'format' => 'Browse Page',
                'durationDays' => 30,
                'price' => $price
            ];
        }

        throw new RuntimeException(
            'The selected promotion package is invalid.'
        );
    }
}
