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
     * List promotion requests for the Support Agent review queue.
     */
    public function listPromotionRequests(): array
    {
        $stmt = $this->db->query("
            SELECT
                pr.promotionRequestId AS requestId,
                u.name AS promoterName,
                r.title AS resourceName,
                r.resourceUrl,
                pp.packageName,
                pr.requestedAt,
                pr.promotionStatus
            FROM promotionRequests pr
            INNER JOIN users u
                ON u.userId = pr.userId
            INNER JOIN resources r
                ON r.resourceId = pr.resourceId
            INNER JOIN promotionPackages pp
                ON pp.packageId = pr.packageId
            ORDER BY pr.requestedAt DESC, pr.promotionRequestId DESC
        ");

        return array_map(
            static fn(array $row): array => [
                'requestId' => (string) $row['requestId'],
                'promoterName' => (string) $row['promoterName'],
                'resourceName' => (string) $row['resourceName'],
                'resourceUrl' => (string) $row['resourceUrl'],
                'packageName' => (string) $row['packageName'],
                'requestedAt' => (string) $row['requestedAt'],
                'promotionStatus' => (string) $row['promotionStatus'],
            ],
            $stmt->fetchAll(PDO::FETCH_ASSOC)
        );
    }

        /**
     * List currently active, verified Home Page promotions.
     */
    public function listActiveHomePagePromotions(): array
    {
        $stmt = $this->db->query("
            SELECT
                r.resourceId,
                r.title,
                r.description,
                r.resourceUrl,
                r.resourceType,
                t.topicName
            FROM promotionPlacements pl
            INNER JOIN promotionRequests pr
                ON pr.promotionRequestId = pl.promotionRequestId
            INNER JOIN promotionPackages pp
                ON pp.packageId = pr.packageId
            INNER JOIN resources r
                ON r.resourceId = pr.resourceId
            LEFT JOIN learningTopics t
                ON t.topicId = r.topicId
            WHERE pl.placementLocation = 'Home Page'
              AND pl.placementStatus = 'active'
              AND pl.startDate <= CURRENT_TIMESTAMP
              AND pl.endDate > CURRENT_TIMESTAMP
              AND pr.promotionType = 'paid'
              AND pr.promotionStatus = 'approved'
              AND pp.advertisementFormat = 'Home Page'
              AND r.resourceStatus = 'published'
              AND r.sourceOrigin = 'promoted'
              AND EXISTS (
                  SELECT 1
                  FROM paymentEvidence pe
                  INNER JOIN paymentVerifications pv
                      ON pv.evidenceId = pe.evidenceId
                  WHERE pe.promotionRequestId = pr.promotionRequestId
                    AND pv.verificationStatus = 'verified'
              )
            ORDER BY pl.startDate DESC, pl.placementId DESC
        ");

        return array_map(
            static fn(array $row): array => [
                'resourceId' => (string) $row['resourceId'],
                'title' => (string) $row['title'],
                'description' => (string) ($row['description'] ?? ''),
                'resourceUrl' => (string) $row['resourceUrl'],
                'resourceType' => (string) $row['resourceType'],
                'topicName' => (string) ($row['topicName'] ?? ''),
            ],
            $stmt->fetchAll(PDO::FETCH_ASSOC)
        );
    }

    /**
     * List payment evidence and its most recent verification state.
     */
    public function listPaymentEvidence(): array
    {
        $stmt = $this->db->query("
            SELECT
                pe.evidenceId,
                pe.promotionRequestId AS requestId,
                pe.uploadedAt,
                u.name AS promoterName,
                r.title AS resourceName,
                r.resourceUrl,
                pp.packageName,
                pr.feeAmount,
                pr.promotionStatus,
                COALESCE(pv.verificationStatus, 'pending')
                    AS verificationStatus,
                pv.verificationNote,
                pv.verifiedAt,
                pv.agentId
            FROM paymentEvidence pe
            INNER JOIN promotionRequests pr
                ON pr.promotionRequestId = pe.promotionRequestId
            INNER JOIN users u
                ON u.userId = pr.userId
            INNER JOIN resources r
                ON r.resourceId = pr.resourceId
            INNER JOIN promotionPackages pp
                ON pp.packageId = pr.packageId
            LEFT JOIN (
                SELECT
                    latest.evidenceId,
                    verification.agentId,
                    verification.verificationStatus,
                    verification.verificationNote,
                    verification.verifiedAt
                FROM paymentVerifications verification
                INNER JOIN (
                    SELECT
                        evidenceId,
                        MAX(verificationId) AS verificationId
                    FROM paymentVerifications
                    GROUP BY evidenceId
                ) latest
                    ON latest.verificationId = verification.verificationId
            ) pv
                ON pv.evidenceId = pe.evidenceId
            ORDER BY pe.uploadedAt DESC, pe.evidenceId DESC
        ");

        return array_map(
            static fn(array $row): array => [
                'evidenceId' => (string) $row['evidenceId'],
                'requestId' => (string) $row['requestId'],
                'promoterName' => (string) $row['promoterName'],
                'resourceName' => (string) $row['resourceName'],
                'resourceUrl' => (string) $row['resourceUrl'],
                'packageName' => (string) $row['packageName'],
                'amount' => (string) $row['feeAmount'],
                'promotionStatus' => (string) $row['promotionStatus'],
                'uploadedAt' => (string) $row['uploadedAt'],
                'verificationStatus' => (string) $row['verificationStatus'],
                'verificationNote' => $row['verificationNote'] === null
                    ? null
                    : (string) $row['verificationNote'],
                'verifiedAt' => $row['verifiedAt'] === null
                    ? null
                    : (string) $row['verifiedAt'],
                'agentId' => $row['agentId'] === null
                    ? null
                    : (string) $row['agentId'],
            ],
            $stmt->fetchAll(PDO::FETCH_ASSOC)
        );
    }

    /**
     * Save payment evidence for an approved paid request owned by the promoter.
     *
     * @return array{created: bool, reason?: string, evidenceId?: int, uploadedAt?: string}
     */
    public function createPaymentEvidence(
        int $requestId,
        int $userId,
        string $filePath
    ): array {
        try {
            $this->db->beginTransaction();

            $requestStmt = $this->db->prepare("
                SELECT promotionType, promotionStatus
                FROM promotionRequests
                WHERE promotionRequestId = :requestId
                  AND userId = :userId
                FOR UPDATE
            ");
            $requestStmt->execute([
                'requestId' => $requestId,
                'userId' => $userId,
            ]);
            $request = $requestStmt->fetch(PDO::FETCH_ASSOC);

            if ($request === false) {
                $this->db->rollBack();

                return [
                    'created' => false,
                    'reason' => 'not_found',
                ];
            }

            if (
                $request['promotionType'] !== 'paid'
                || $request['promotionStatus'] !== 'approved'
            ) {
                $this->db->rollBack();

                return [
                    'created' => false,
                    'reason' => 'not_eligible',
                ];
            }

            $latestEvidenceStmt = $this->db->prepare("
                SELECT COALESCE(
                    (
                        SELECT pv.verificationStatus
                        FROM paymentVerifications pv
                        WHERE pv.evidenceId = pe.evidenceId
                        ORDER BY pv.verificationId DESC
                        LIMIT 1
                    ),
                    'pending'
                ) AS verificationStatus
                FROM paymentEvidence pe
                WHERE pe.promotionRequestId = :requestId
                ORDER BY pe.evidenceId DESC
                LIMIT 1
                FOR UPDATE
            ");
            $latestEvidenceStmt->execute([
                'requestId' => $requestId,
            ]);
            $latestStatus = $latestEvidenceStmt->fetchColumn();

            if (
                $latestStatus === 'pending'
                || $latestStatus === 'verified'
            ) {
                $this->db->rollBack();

                return [
                    'created' => false,
                    'reason' => 'already_submitted',
                ];
            }

            $evidenceStmt = $this->db->prepare("
                INSERT INTO paymentEvidence (
                    promotionRequestId,
                    filePath
                ) VALUES (
                    :requestId,
                    :filePath
                )
            ");
            $evidenceStmt->execute([
                'requestId' => $requestId,
                'filePath' => $filePath,
            ]);

            $evidenceId = (int) $this->db->lastInsertId();

            $verificationStmt = $this->db->prepare("
                INSERT INTO paymentVerifications (
                    evidenceId,
                    agentId,
                    verificationStatus,
                    verificationNote,
                    verifiedAt
                ) VALUES (
                    :evidenceId,
                    NULL,
                    'pending',
                    NULL,
                    NULL
                )
            ");
            $verificationStmt->execute([
                'evidenceId' => $evidenceId,
            ]);

            $uploadedAtStmt = $this->db->prepare("
                SELECT uploadedAt
                FROM paymentEvidence
                WHERE evidenceId = :evidenceId
            ");
            $uploadedAtStmt->execute([
                'evidenceId' => $evidenceId,
            ]);
            $uploadedAt = $uploadedAtStmt->fetchColumn();

            if ($uploadedAt === false) {
                throw new RuntimeException(
                    'Payment evidence upload timestamp could not be read.'
                );
            }

            $this->db->commit();

            return [
                'created' => true,
                'evidenceId' => $evidenceId,
                'uploadedAt' => (string) $uploadedAt,
            ];
        } catch (Throwable $e) {
            if ($this->db->inTransaction()) {
                $this->db->rollBack();
            }

            throw $e;
        }
    }

    /**
     * Record a payment evidence decision atomically.
     *
     * @return array{recorded: bool, reason?: string, verificationId?: string, verifiedAt?: string}
     */
    public function recordPaymentVerification(
        int $evidenceId,
        int $agentId,
        string $status,
        ?string $note
    ): array {
        if (!\in_array($status, ['verified', 'rejected'], true)) {
            throw new \InvalidArgumentException(
                'Payment verification status must be verified or rejected.'
            );
        }

        try {
            $this->db->beginTransaction();

            $evidenceStmt = $this->db->prepare("
                SELECT evidenceId
                FROM paymentEvidence
                WHERE evidenceId = :evidenceId
                FOR UPDATE
            ");
            $evidenceStmt->execute([
                'evidenceId' => $evidenceId,
            ]);

            if ($evidenceStmt->fetchColumn() === false) {
                $this->db->rollBack();

                return [
                    'recorded' => false,
                    'reason' => 'not_found',
                ];
            }

            $decisionStmt = $this->db->prepare("
                SELECT verificationId
                FROM paymentVerifications
                WHERE evidenceId = :evidenceId
                  AND verificationStatus IN ('verified', 'rejected')
                LIMIT 1
                FOR UPDATE
            ");
            $decisionStmt->execute([
                'evidenceId' => $evidenceId,
            ]);

            if ($decisionStmt->fetchColumn() !== false) {
                $this->db->rollBack();

                return [
                    'recorded' => false,
                    'reason' => 'already_decided',
                ];
            }

            $pendingStmt = $this->db->prepare("
                SELECT verificationId
                FROM paymentVerifications
                WHERE evidenceId = :evidenceId
                ORDER BY verificationId DESC
                LIMIT 1
                FOR UPDATE
            ");
            $pendingStmt->execute([
                'evidenceId' => $evidenceId,
            ]);
            $pendingVerificationId = $pendingStmt->fetchColumn();

            if ($pendingVerificationId !== false) {
                $updateStmt = $this->db->prepare("
                    UPDATE paymentVerifications
                    SET
                        agentId = :agentId,
                        verificationStatus = :status,
                        verificationNote = :note,
                        verifiedAt = CURRENT_TIMESTAMP
                    WHERE verificationId = :verificationId
                      AND verificationStatus = 'pending'
                ");
                $updateStmt->execute([
                    'agentId' => $agentId,
                    'status' => $status,
                    'note' => $note,
                    'verificationId' => $pendingVerificationId,
                ]);

                if ($updateStmt->rowCount() !== 1) {
                    throw new RuntimeException(
                        'Pending payment verification was not updated.'
                    );
                }

                $verificationId = (string) $pendingVerificationId;
            } else {
                $insertStmt = $this->db->prepare("
                    INSERT INTO paymentVerifications (
                        evidenceId,
                        agentId,
                        verificationStatus,
                        verificationNote,
                        verifiedAt
                    ) VALUES (
                        :evidenceId,
                        :agentId,
                        :status,
                        :note,
                        CURRENT_TIMESTAMP
                    )
                ");
                $insertStmt->execute([
                    'evidenceId' => $evidenceId,
                    'agentId' => $agentId,
                    'status' => $status,
                    'note' => $note,
                ]);

                $verificationId = (string) $this->db->lastInsertId();
            }

            $timeStmt = $this->db->prepare("
                SELECT verifiedAt
                FROM paymentVerifications
                WHERE verificationId = :verificationId
            ");
            $timeStmt->execute([
                'verificationId' => $verificationId,
            ]);
            $verifiedAt = $timeStmt->fetchColumn();

            if ($verifiedAt === false) {
                throw new RuntimeException(
                    'Payment verification timestamp could not be read.'
                );
            }

// Activate approved Home Page promotions only after payment verification.
if ($status === 'verified') {
    $promotionStmt = $this->db->prepare("
        SELECT
            pr.promotionRequestId,
            pr.resourceId,
            pr.promotionType,
            pr.promotionStatus,
            pp.advertisementFormat,
            pp.durationDays
        FROM paymentEvidence pe
        INNER JOIN promotionRequests pr
            ON pr.promotionRequestId = pe.promotionRequestId
        INNER JOIN promotionPackages pp
            ON pp.packageId = pr.packageId
        WHERE pe.evidenceId = :evidenceId
        FOR UPDATE
    ");

    $promotionStmt->execute([
        'evidenceId' => $evidenceId,
    ]);

    $promotion = $promotionStmt->fetch(PDO::FETCH_ASSOC);

    if (
        $promotion
        && $promotion['promotionType'] === 'paid'
        && $promotion['promotionStatus'] === 'approved'
        && $promotion['advertisementFormat'] === 'Home Page'
    ) {
        $durationDays = filter_var(
            $promotion['durationDays'],
            FILTER_VALIDATE_INT
        );

        if ($durationDays === false || $durationDays < 1) {
            throw new RuntimeException(
                'Promotion package duration is invalid.'
            );
        }

        $placementCheck = $this->db->prepare("
            SELECT placementId
            FROM promotionPlacements
            WHERE promotionRequestId = :requestId
            LIMIT 1
            FOR UPDATE
        ");

        $placementCheck->execute([
            'requestId' => $promotion['promotionRequestId'],
        ]);

        if ($placementCheck->fetchColumn() === false) {
            $publishStmt = $this->db->prepare("
                UPDATE resources
                SET
                    resourceStatus = 'published',
                    sourceOrigin = 'promoted'
                WHERE resourceId = :resourceId
            ");

            $publishStmt->execute([
                'resourceId' => $promotion['resourceId'],
            ]);

            $resourceCheck = $this->db->prepare("
                SELECT resourceStatus, sourceOrigin
                FROM resources
                WHERE resourceId = :resourceId
            ");

            $resourceCheck->execute([
                'resourceId' => $promotion['resourceId'],
            ]);

            $resource = $resourceCheck->fetch(PDO::FETCH_ASSOC);

            if (
                !$resource
                || $resource['resourceStatus'] !== 'published'
                || $resource['sourceOrigin'] !== 'promoted'
            ) {
                throw new RuntimeException(
                    'Promoted resource could not be published.'
                );
            }

            $placementStmt = $this->db->prepare("
                INSERT INTO promotionPlacements (
                    promotionRequestId,
                    placementLocation,
                    startDate,
                    endDate,
                    placementStatus
                ) VALUES (
                    :requestId,
                    'Home Page',
                    CURRENT_TIMESTAMP,
                    DATE_ADD(
                        CURRENT_TIMESTAMP,
                        INTERVAL {$durationDays} DAY
                    ),
                    'active'
                )
            ");

            $placementStmt->execute([
                'requestId' => $promotion['promotionRequestId'],
            ]);
        }
    }
}

            $this->db->commit();

            return [
                'recorded' => true,
                'verificationId' => $verificationId,
                'verifiedAt' => (string) $verifiedAt,
            ];
        } catch (Throwable $e) {
            if ($this->db->inTransaction()) {
                $this->db->rollBack();
            }

            error_log(
                'Payment verification write error: '
                . $e->getMessage()
            );

            throw $e;
        }
    }

    /**
     * Return the stored path for an evidence file without exposing it in the API list.
     */
    public function getPaymentEvidenceFilePath(int $evidenceId): ?string
    {
        $stmt = $this->db->prepare("
            SELECT filePath
            FROM paymentEvidence
            WHERE evidenceId = :evidenceId
        ");
        $stmt->execute([
            'evidenceId' => $evidenceId,
        ]);
        $filePath = $stmt->fetchColumn();

        return $filePath === false ? null : (string) $filePath;
    }

    /**
     * Decide a pending promotion request without changing related records.
     *
     * @return array{updated: bool, currentStatus: string|null}
     */
    public function decidePromotionRequest(
        int $requestId,
        string $newStatus
    ): array {
        try {
            $this->db->beginTransaction();

            $statusStmt = $this->db->prepare("
                SELECT promotionStatus
                FROM promotionRequests
                WHERE promotionRequestId = :requestId
                FOR UPDATE
            ");
            $statusStmt->execute([
                'requestId' => $requestId,
            ]);

            $currentStatus = $statusStmt->fetchColumn();

            if ($currentStatus === false) {
                $this->db->rollBack();

                return [
                    'updated' => false,
                    'currentStatus' => null,
                ];
            }

            if ($currentStatus !== 'pending') {
                $this->db->rollBack();

                return [
                    'updated' => false,
                    'currentStatus' => (string) $currentStatus,
                ];
            }

            $updateStmt = $this->db->prepare("
                UPDATE promotionRequests
                SET promotionStatus = :newStatus
                WHERE promotionRequestId = :requestId
                  AND promotionStatus = 'pending'
            ");
            $updateStmt->execute([
                'newStatus' => $newStatus,
                'requestId' => $requestId,
            ]);

            if ($updateStmt->rowCount() !== 1) {
                throw new RuntimeException(
                    'Promotion request status was not updated.'
                );
            }

            $this->db->commit();

            return [
                'updated' => true,
                'currentStatus' => $newStatus,
            ];
        } catch (Throwable $e) {
            if ($this->db->inTransaction()) {
                $this->db->rollBack();
            }

            error_log(
                'PromotionModel decision error: '
                . $e->getMessage()
            );

            throw $e;
        }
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

            'home-1-week' => ['Home Page - 1 week', 'Home Page', 7, 3000],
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
