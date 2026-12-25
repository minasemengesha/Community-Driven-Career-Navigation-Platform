<?php
declare(strict_types=1);

namespace Models;

use PDO;

class PromoterProfileModel
{
    public function __construct(private PDO $pdo)
    {
    }

    /**
     * Check whether the user is an active promoter.
     */
    public function isActivePromoter(int $userId): bool
    {
        $sql = "
            SELECT 1
            FROM users u
            INNER JOIN userRoles ur ON ur.userId = u.userId
            INNER JOIN roles r ON r.roleId = ur.roleId
            WHERE u.userId = :userId
              AND u.isActive = 1
              AND r.isActive = 1
              AND LOWER(r.roleName) = 'promoter'
            LIMIT 1
        ";

        $stmt = $this->pdo->prepare($sql);
        $stmt->execute([
            'userId' => $userId,
        ]);

        return (bool) $stmt->fetchColumn();
    }

    /**
     * Retrieve promoter profile information.
     */
    public function getProfile(int $userId): array|false
    {
        $sql = "
            SELECT
                userId,
                name,
                email,
                username,
                phoneNumber,
                profilePhotoPath,
                createdAt
            FROM users
            WHERE userId = :userId
              AND isActive = 1
            LIMIT 1
        ";

        $stmt = $this->pdo->prepare($sql);
        $stmt->execute([
            'userId' => $userId,
        ]);

        return $stmt->fetch(PDO::FETCH_ASSOC);
    }

    /**
     * Update promoter profile information.
     */
    public function updateProfile(
        int $userId,
        string $name,
        string $email,
        ?string $phoneNumber
    ): bool {
        $sql = "
            UPDATE users
            SET name = :name,
                email = :email,
                phoneNumber = :phoneNumber
            WHERE userId = :userId
              AND isActive = 1
        ";

        $stmt = $this->pdo->prepare($sql);

        return $stmt->execute([
            'name' => $name,
            'email' => $email,
            'phoneNumber' => $phoneNumber,
            'userId' => $userId,
        ]);
    }

    /**
     * Check whether another user already uses an email address.
     */
    public function emailIsUsedByAnotherUser(
        string $email,
        int $userId
    ): bool {
        $sql = "
            SELECT 1
            FROM users
            WHERE email = :email
              AND userId <> :userId
            LIMIT 1
        ";

        $stmt = $this->pdo->prepare($sql);

        $stmt->execute([
            'email' => $email,
            'userId' => $userId,
        ]);

        return (bool) $stmt->fetchColumn();
    }

    /**
     * Retrieve the user's current password hash.
     */
    public function getPasswordHash(int $userId): string|false
    {
        $stmt = $this->pdo->prepare("
            SELECT passwordHash
            FROM users
            WHERE userId = :userId
            LIMIT 1
        ");

        $stmt->execute([
            'userId' => $userId,
        ]);

        return $stmt->fetchColumn();
    }

    /**
     * Update the user's password hash.
     */
    public function updatePassword(
        int $userId,
        string $passwordHash
    ): bool {
        $stmt = $this->pdo->prepare("
            UPDATE users
            SET passwordHash = :passwordHash
            WHERE userId = :userId
        ");

        return $stmt->execute([
            'passwordHash' => $passwordHash,
            'userId' => $userId,
        ]);
    }

    /**
     * Save the profile photo path.
     */
    public function updateProfilePhoto(
        int $userId,
        string $photoPath
    ): bool {
        $stmt = $this->pdo->prepare("
            UPDATE users
            SET profilePhotoPath = :photoPath
            WHERE userId = :userId
        ");

        return $stmt->execute([
            'photoPath' => $photoPath,
            'userId' => $userId,
        ]);
    }

    /**
     * Remove the profile photo path.
     */
    public function removeProfilePhoto(int $userId): bool
    {
        $stmt = $this->pdo->prepare("
            UPDATE users
            SET profilePhotoPath = NULL
            WHERE userId = :userId
        ");

        return $stmt->execute([
            'userId' => $userId,
        ]);
    }

    /**
     * Retrieve promoter dashboard statistics.
     */
    public function getOverview(int $userId): array
    {
        $sql = "
            SELECT
                (
                    SELECT COUNT(*)
                    FROM promotionRequests
                    WHERE userId = :userId1
                ) AS totalRequests,

                (
                    SELECT COUNT(*)
                    FROM promotionPlacements pp
                    INNER JOIN promotionRequests pr
                        ON pr.promotionRequestId = pp.promotionRequestId
                    WHERE pr.userId = :userId2
                      AND pp.placementStatus IN (
                          'scheduled',
                          'active',
                          'completed'
                      )
                ) AS approvedPlacements,

                (
                    SELECT COUNT(DISTINCT pe.evidenceId)
                    FROM paymentEvidence pe
                    INNER JOIN promotionRequests pr
                        ON pr.promotionRequestId = pe.promotionRequestId
                    INNER JOIN paymentVerifications pv
                        ON pv.evidenceId = pe.evidenceId
                    WHERE pr.userId = :userId3
                      AND pv.verificationStatus = 'pending'
                ) AS pendingVerification,

                (
                    SELECT COALESCE(
                        SUM(
                            CASE
                                WHEN transactionType = 'award'
                                    THEN points
                                WHEN transactionType = 'deduction'
                                    THEN -points
                                ELSE 0
                            END
                        ),
                        0
                    )
                    FROM pointTransactions
                    WHERE userId = :userId4
                ) AS contributorPoints
        ";

        $stmt = $this->pdo->prepare($sql);

        $stmt->execute([
            'userId1' => $userId,
            'userId2' => $userId,
            'userId3' => $userId,
            'userId4' => $userId,
        ]);

        $result = $stmt->fetch(PDO::FETCH_ASSOC);

        return $result ?: [
            'totalRequests' => 0,
            'approvedPlacements' => 0,
            'pendingVerification' => 0,
            'contributorPoints' => 0,
        ];
    }

    /**
     * Retrieve the promoter's promotion history.
     */
    public function getPromotionHistory(int $userId): array
    {
        $sql = "
            SELECT
                pr.promotionRequestId,
                pr.promotionType,
                pr.promotionStatus,
                pr.feeAmount,
                pr.requestedAt,
                r.title AS resourceTitle,
                r.resourceUrl,
                r.resourceType,
                r.accessType,
                r.description,
                lt.topicName AS programmingLanguage,
                pp.packageName,
                pp.advertisementFormat,
                pp.durationDays,

                (
                    SELECT placementStatus
                    FROM promotionPlacements
                    WHERE promotionRequestId = pr.promotionRequestId
                    ORDER BY placementId DESC
                    LIMIT 1
                ) AS placementStatus,

                (
                    SELECT startDate
                    FROM promotionPlacements
                    WHERE promotionRequestId = pr.promotionRequestId
                    ORDER BY placementId DESC
                    LIMIT 1
                ) AS placementStartDate,

                (
                    SELECT verificationStatus
                    FROM paymentVerifications pv
                    INNER JOIN paymentEvidence pe
                        ON pe.evidenceId = pv.evidenceId
                    WHERE pe.promotionRequestId = pr.promotionRequestId
                    ORDER BY pv.verificationId DESC
                    LIMIT 1
                ) AS verificationStatus

            FROM promotionRequests pr

            LEFT JOIN resources r
                ON r.resourceId = pr.resourceId

            LEFT JOIN learningTopics lt
                ON lt.topicId = r.topicId

            LEFT JOIN promotionPackages pp
                ON pp.packageId = pr.packageId

            WHERE pr.userId = :userId

            ORDER BY pr.requestedAt DESC

            LIMIT 100
        ";

        $stmt = $this->pdo->prepare($sql);

        $stmt->execute([
            'userId' => $userId,
        ]);

        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }
}

