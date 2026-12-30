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
            FROM promotionrequests pr
            INNER JOIN users u
                ON u.userId = pr.userId
            INNER JOIN resources r
                ON r.resourceId = pr.resourceId
            INNER JOIN promotionpackages pp
                ON pp.packageId = pr.packageId
            WHERE pr.promotionType = 'paid'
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
 * List paid promotion requests eligible for Admin scheduling.
 *
 * Eligibility requires:
 * - Support Agent approval.
 * - The newest payment evidence to have a latest verified decision.
 * - No existing placement for the request.
 */
public function listAdminEligiblePromotions(): array
{
    $stmt = $this->db->query("
        SELECT
            pr.promotionRequestId AS requestId,
            pr.resourceId,
            pr.userId,
            u.name AS promoterName,
            r.title AS resourceName,
            r.resourceUrl,
            r.resourceStatus,
            pp.packageName,
            pp.advertisementFormat,
            pp.durationDays,
            pr.feeAmount,
            pr.requestedAt,
            pe.evidenceId,
            pe.uploadedAt,
            pv.verificationId,
            pv.verifiedAt,
            pv.verificationNote
        FROM promotionrequests pr

        INNER JOIN users u
            ON u.userId = pr.userId

        INNER JOIN resources r
            ON r.resourceId = pr.resourceId

        INNER JOIN promotionpackages pp
            ON pp.packageId = pr.packageId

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

        WHERE pr.promotionType = 'paid'
          AND pr.promotionStatus = 'approved'
          AND pv.verificationStatus = 'verified'

          AND NOT EXISTS (
              SELECT 1
              FROM promotionplacements existingPlacement
              WHERE existingPlacement.promotionRequestId =
                    pr.promotionRequestId
          )

        ORDER BY pr.requestedAt DESC, pr.promotionRequestId DESC
    ");

    return array_map(
        static fn(array $row): array => [
            'requestId' => (string) $row['requestId'],
            'resourceId' => (string) $row['resourceId'],
            'promoterName' => (string) $row['promoterName'],
            'resourceName' => (string) $row['resourceName'],
            'resourceUrl' => (string) $row['resourceUrl'],
            'resourceStatus' => (string) $row['resourceStatus'],
            'packageName' => (string) $row['packageName'],
            'placementLocation' => (string) $row['advertisementFormat'],
            'durationDays' => (int) $row['durationDays'],
            'feeAmount' => (string) $row['feeAmount'],
            'requestedAt' => (string) $row['requestedAt'],
            'evidenceId' => (string) $row['evidenceId'],
            'uploadedAt' => (string) $row['uploadedAt'],
            'verifiedAt' => (string) $row['verifiedAt'],
            'verificationNote' => $row['verificationNote'],
        ],
        $stmt->fetchAll(PDO::FETCH_ASSOC)
    );
}


/**
 * Create a scheduled placement after Admin authorization.
 *
 * Payment verification alone never creates a placement.
 * The Admin must explicitly schedule the approved promotion.
 */
public function scheduleAdminPromotion(
    int $requestId,
    string $placementLocation,
    string $startDate,
    string $endDate
): array {
    if (
        $requestId <= 0 ||
        !in_array(
            $placementLocation,
            ['Home Page', 'Popup', 'Browse Page'],
            true
        )
    ) {
        throw new RuntimeException('Invalid promotion scheduling details.');
    }

    // Accept datetime-local values: YYYY-MM-DDTHH:mm
    $start = \DateTimeImmutable::createFromFormat(
        '!Y-m-d\TH:i',
        $startDate
    );

    $end = \DateTimeImmutable::createFromFormat(
        '!Y-m-d\TH:i',
        $endDate
    );

    $startErrors = \DateTimeImmutable::getLastErrors();
    $endErrors = \DateTimeImmutable::getLastErrors();

    if (
        !$start ||
        !$end ||
        ($startErrors !== false &&
            ($startErrors['warning_count'] > 0 || $startErrors['error_count'] > 0)) ||
        ($endErrors !== false &&
            ($endErrors['warning_count'] > 0 || $endErrors['error_count'] > 0)) ||
        $end <= $start
    ) {
        throw new RuntimeException(
            'Enter valid dates. The end date must be after the start date.'
        );
    }

    $startSql = $start->format('Y-m-d H:i:s');
    $endSql = $end->format('Y-m-d H:i:s');

    try {
       // Starts a transaction to save the payment verification result.
        $this->db->beginTransaction();

        // Lock and validate the promotion request and its package.
        $requestStmt = $this->db->prepare("
            SELECT
                pr.promotionRequestId,
                pr.resourceId,
                pr.promotionType,
                pr.promotionStatus,
                pp.advertisementFormat
            FROM promotionrequests pr
            INNER JOIN promotionpackages pp
                ON pp.packageId = pr.packageId
            WHERE pr.promotionRequestId = :requestId
            LIMIT 1
            FOR UPDATE
        ");

        $requestStmt->execute(['requestId' => $requestId]);
        $request = $requestStmt->fetch(PDO::FETCH_ASSOC);

        if (!$request) {
            throw new RuntimeException('Promotion request not found.');
        }

        if (
            $request['promotionType'] !== 'paid' ||
            $request['promotionStatus'] !== 'approved'
        ) {
            throw new RuntimeException(
                'Only approved paid promotions can be scheduled.'
            );
        }

        if ($request['advertisementFormat'] !== $placementLocation) {
            throw new RuntimeException(
                'The placement location must match the purchased package.'
            );
        }

        // Find the newest payment evidence.
        $evidenceStmt = $this->db->prepare("
            SELECT evidenceId
            FROM paymentevidence
            WHERE promotionRequestId = :requestId
            ORDER BY uploadedAt DESC, evidenceId DESC
            LIMIT 1
        ");

        $evidenceStmt->execute(['requestId' => $requestId]);
        $evidenceId = $evidenceStmt->fetchColumn();

        if (!$evidenceId) {
            throw new RuntimeException(
                'Payment evidence is missing.'
            );
        }

        // Check the latest decision for that evidence.
        $verificationStmt = $this->db->prepare("
            SELECT verificationStatus
            FROM paymentverifications
            WHERE evidenceId = :evidenceId
            ORDER BY verificationId DESC
            LIMIT 1
        ");

        $verificationStmt->execute(['evidenceId' => $evidenceId]);

        if ($verificationStmt->fetchColumn() !== 'verified') {
            throw new RuntimeException(
                'The latest payment evidence must be verified.'
            );
        }

        // Prevent duplicate placements.
        $existingStmt = $this->db->prepare("
            SELECT placementId
            FROM promotionplacements
            WHERE promotionRequestId = :requestId
            LIMIT 1
        ");

        $existingStmt->execute(['requestId' => $requestId]);

        if ($existingStmt->fetchColumn()) {
            throw new RuntimeException(
                'This promotion already has a placement.'
            );
        }

        // Admin scheduling creates a scheduled placement, not an active one.
        $insertStmt = $this->db->prepare("
            INSERT INTO promotionplacements (
                promotionRequestId,
                placementLocation,
                startDate,
                endDate,
                placementStatus
            ) VALUES (
                :requestId,
                :placementLocation,
                :startDate,
                :endDate,
                'scheduled'
            )
        ");

        $insertStmt->execute([
            'requestId' => $requestId,
            'placementLocation' => $placementLocation,
            'startDate' => $startSql,
            'endDate' => $endSql,
        ]);

        $placementId = (int) $this->db->lastInsertId();

        // Publish the resource only now, after Admin scheduling.
        $resourceStmt = $this->db->prepare("
            UPDATE resources
            SET
                resourceStatus = 'published',
                sourceOrigin = 'promoted'
            WHERE resourceId = :resourceId
        ");

        $resourceStmt->execute([
            'resourceId' => $request['resourceId'],
        ]);

        $this->db->commit();

        return [
            'placementId' => (string) $placementId,
            'requestId' => (string) $requestId,
            'placementLocation' => $placementLocation,
            'startDate' => $startSql,
            'endDate' => $endSql,
            'placementStatus' => 'scheduled',
        ];

    } catch (Throwable $e) {
        if ($this->db->inTransaction()) {
            $this->db->rollBack();
        }

        throw $e;
    }
}


/**
 * List currently visible, verified Home Page promotions.
 *
 * Scheduled placements become visible automatically when their
 * start date arrives. Their database status remains scheduled.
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
        FROM promotionplacements pl

        INNER JOIN promotionrequests pr
            ON pr.promotionRequestId = pl.promotionRequestId

        INNER JOIN promotionpackages pp
            ON pp.packageId = pr.packageId

        INNER JOIN resources r
            ON r.resourceId = pr.resourceId

        LEFT JOIN learningtopics t
            ON t.topicId = r.topicId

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

        WHERE pl.placementLocation = 'Home Page'
          AND pl.placementStatus IN ('active', 'scheduled')
          AND pl.startDate <= CURRENT_TIMESTAMP
          AND pl.endDate > CURRENT_TIMESTAMP

          AND pr.promotionType = 'paid'
          AND pr.promotionStatus = 'approved'

          AND pp.advertisementFormat = 'Home Page'

          AND r.resourceStatus = 'published'
          AND r.sourceOrigin = 'promoted'

          AND pv.verificationStatus = 'verified'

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
            FROM paymentevidence pe
            INNER JOIN promotionrequests pr
                ON pr.promotionRequestId = pe.promotionRequestId
            INNER JOIN users u
                ON u.userId = pr.userId
            INNER JOIN resources r
                ON r.resourceId = pr.resourceId
            INNER JOIN promotionpackages pp
                ON pp.packageId = pr.packageId
            LEFT JOIN (
                SELECT
                    latest.evidenceId,
                    verification.agentId,
                    verification.verificationStatus,
                    verification.verificationNote,
                    verification.verifiedAt
                FROM paymentverifications verification
                INNER JOIN (
                    SELECT
                        evidenceId,
                        MAX(verificationId) AS verificationId
                    FROM paymentverifications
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
    string $verificationCode,
    string $filePath
): array {
    try {
        $this->db->beginTransaction();

        $requestStmt = $this->db->prepare("
            SELECT
                promotionType,
                promotionStatus,
                paymentVerificationCode,
                paymentVerificationCodeUsedAt
            FROM promotionrequests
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

        if (
            !preg_match('/^\d{12}$/', $verificationCode)
            || empty($request['paymentVerificationCode'])
            || !hash_equals(
                (string) $request['paymentVerificationCode'],
                $verificationCode
            )
        ) {
            $this->db->rollBack();

            return [
                'created' => false,
                'reason' => 'invalid_code',
            ];
        }

        if ($request['paymentVerificationCodeUsedAt'] !== null) {
            $this->db->rollBack();

            return [
                'created' => false,
                'reason' => 'code_used',
            ];
        }

        $latestEvidenceStmt = $this->db->prepare("
            SELECT COALESCE(
                (
                    SELECT pv.verificationStatus
                    FROM paymentverifications pv
                    WHERE pv.evidenceId = pe.evidenceId
                    ORDER BY pv.verificationId DESC
                    LIMIT 1
                ),
                'pending'
            ) AS verificationStatus
            FROM paymentevidence pe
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
            INSERT INTO paymentevidence (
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
            INSERT INTO paymentverifications (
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
            FROM paymentevidence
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

// Lock the evidence and its promotion request together.
$evidenceStmt = $this->db->prepare("
SELECT
pe.evidenceId,
pr.promotionRequestId,
pr.userId,
pr.promotionType,
pr.promotionStatus,
pr.paymentVerificationCode,
pr.paymentVerificationCodeUsedAt
FROM paymentevidence pe
INNER JOIN promotionrequests pr
ON pr.promotionRequestId = pe.promotionRequestId
WHERE pe.evidenceId = :evidenceId
FOR UPDATE
");
$evidenceStmt->execute([
'evidenceId' => $evidenceId,
]);

$evidence = $evidenceStmt->fetch(PDO::FETCH_ASSOC);

if (!$evidence) {
$this->db->rollBack();

return [
'recorded' => false,
'reason' => 'not_found',
];
}

$userId = (int) $evidence['userId'];
$promotionType = (string) $evidence['promotionType'];

// Paid promotions must still be approved and have an unused ID.
if ($promotionType === 'paid') {
if (
$evidence['promotionStatus'] !== 'approved'
|| empty($evidence['paymentVerificationCode'])
) {
$this->db->rollBack();

return [
'recorded' => false,
'reason' => 'not_eligible',
];
}

if (
$status === 'verified'
&& $evidence['paymentVerificationCodeUsedAt'] !== null
) {
$this->db->rollBack();

return [
'recorded' => false,
'reason' => 'code_used',
];
}
}

// Prevent a second final decision for the same evidence.
$decisionStmt = $this->db->prepare("
SELECT verificationId
FROM paymentverifications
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

// Find the pending verification record.
$pendingStmt = $this->db->prepare("
SELECT verificationId
FROM paymentverifications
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
UPDATE paymentverifications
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
INSERT INTO paymentverifications (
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

// Consume the ID only after successful payment verification.
if ($promotionType === 'paid' && $status === 'verified') {
$consumeCodeStmt = $this->db->prepare("
UPDATE promotionrequests
SET paymentVerificationCodeUsedAt = CURRENT_TIMESTAMP
WHERE promotionRequestId = :requestId
AND paymentVerificationCodeUsedAt IS NULL
");
$consumeCodeStmt->execute([
'requestId' => $evidence['promotionRequestId'],
]);

if ($consumeCodeStmt->rowCount() !== 1) {
throw new RuntimeException(
'Payment verification ID could not be consumed.'
);
}
}

// Notify the promoter about the payment decision.
if ($promotionType === 'paid') {
if ($status === 'verified') {
$notificationTitle = 'Payment verified';
$notificationMessage =
'Your payment evidence has been verified successfully. '
. 'Your promotion is now eligible for Admin scheduling. '
. 'It will not become active until Admin schedules and activates it.';
} else {
$notificationTitle = 'Payment evidence rejected';
$notificationMessage =
'Your payment evidence was rejected.'
. ($note !== null && trim($note) !== ''
? ' Reason: ' . trim($note)
: '')
. ' You may submit corrected payment evidence using the same 12-digit verification ID.';
}

$notificationStmt = $this->db->prepare("
INSERT INTO notifications (
userId,
title,
message
) VALUES (
:userId,
:title,
:message
)
");
$notificationStmt->execute([
'userId' => $userId,
'title' => $notificationTitle,
'message' => $notificationMessage,
]);
}

$timeStmt = $this->db->prepare("
SELECT verifiedAt
FROM paymentverifications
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
            FROM paymentevidence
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
    if (!in_array($newStatus, ['approved', 'rejected'], true)) {
        throw new \InvalidArgumentException('Invalid promotion decision.');
    }

    try {
        $this->db->beginTransaction();

        $statusStmt = $this->db->prepare("
            SELECT userId, promotionType, promotionStatus
            FROM promotionrequests
            WHERE promotionRequestId = :requestId
            FOR UPDATE
        ");
        $statusStmt->execute(['requestId' => $requestId]);
        $request = $statusStmt->fetch(PDO::FETCH_ASSOC);

        if ($request === false) {
            $this->db->rollBack();
            return ['updated' => false, 'currentStatus' => null];
        }

        if ($request['promotionStatus'] !== 'pending') {
            $this->db->rollBack();
            return [
                'updated' => false,
                'currentStatus' => (string) $request['promotionStatus'],
            ];
        }

        $verificationCode = null;

        // Generate an ID only when a paid request is approved.
        if (
            $request['promotionType'] === 'paid'
            && $newStatus === 'approved'
        ) {
            for ($attempt = 0; $attempt < 10; $attempt++) {
                $candidate = '';
                for ($digit = 0; $digit < 12; $digit++) {
                    $candidate .= (string) random_int(0, 9);
                }

                $checkStmt = $this->db->prepare("
                    SELECT 1
                    FROM promotionrequests
                    WHERE paymentVerificationCode = :code
                    LIMIT 1
                ");
                $checkStmt->execute(['code' => $candidate]);

                if ($checkStmt->fetchColumn() === false) {
                    $verificationCode = $candidate;
                    break;
                }
            }

            if ($verificationCode === null) {
                throw new RuntimeException(
                    'Could not generate a unique payment verification code.'
                );
            }
        }

        $updateStmt = $this->db->prepare("
            UPDATE promotionrequests
            SET
                promotionStatus = :newStatus,
                paymentVerificationCode = :verificationCode
            WHERE promotionRequestId = :requestId
              AND promotionStatus = 'pending'
        ");
        $updateStmt->execute([
            'newStatus' => $newStatus,
            'verificationCode' => $verificationCode,
            'requestId' => $requestId,
        ]);

        if ($updateStmt->rowCount() !== 1) {
            throw new RuntimeException('Promotion request status was not updated.');
        }

        if ($verificationCode !== null) {
            $notification = $this->db->prepare("
                INSERT INTO notifications (userId, title, message)
                VALUES (:userId, :title, :message)
            ");
            $notification->execute([
                'userId' => (int) $request['userId'],
                'title' => 'Paid promotion approved — payment required',
                'message' => 'Your paid promotion request #' . $requestId
                    . ' has been approved. Your 12-digit payment verification ID is: '
                    . $verificationCode
                    . '. Submit your payment receipt at /frontend/pages/promotions/submit-promotions.html.',
            ]);
        }

        $this->db->commit();

        return [
            'updated' => true,
            'currentStatus' => $newStatus,
            'verificationCodeGenerated' => $verificationCode !== null,
        ];
    } catch (Throwable $e) {
        if ($this->db->inTransaction()) {
            $this->db->rollBack();
        }

        error_log('PromotionModel decision error: ' . $e->getMessage());
        throw $e;
    }
}


/**
 * List pending points-based promotion requests for Admin.
 */
public function listAdminPointsPromotions(): array
{
    $stmt = $this->db->query("
        SELECT
            pr.promotionRequestId,
            pr.userId,
            pr.resourceId,
            pr.promotionStatus,
            pr.requestedAt,
            r.title AS resourceTitle,
            r.resourceUrl,
            r.resourceType,
            r.accessType,
            r.description,
            lt.topicName AS programmingLanguage,
            u.name AS promoterName,
            COALESCE(
                (
                    SELECT SUM(
                        CASE
                            WHEN pt.transactionType = 'award' THEN pt.points
                            WHEN pt.transactionType = 'deduction' THEN -pt.points
                            ELSE 0
                        END
                    )
                    FROM pointtransactions pt
                    WHERE pt.userId = pr.userId
                ),
                0
            ) AS availablePoints
        FROM promotionrequests pr
        INNER JOIN users u ON u.userId = pr.userId
        INNER JOIN resources r ON r.resourceId = pr.resourceId
        LEFT JOIN learningtopics lt ON lt.topicId = r.topicId
        WHERE pr.promotionType = 'points'
          AND pr.promotionStatus = 'pending'
        ORDER BY pr.requestedAt ASC, pr.promotionRequestId ASC
    ");

    return $stmt->fetchAll(PDO::FETCH_ASSOC);
}

/**
 * Approve or reject a points promotion.
 * Approval deducts exactly 20 points atomically.
 * It does not publish the resource or create a placement.
 */
public function decidePointsPromotionRequest(
    int $requestId,
    string $decision
): array {
    if (
        $requestId <= 0 ||
        !in_array($decision, ['approved', 'rejected'], true)
    ) {
        throw new RuntimeException('Invalid promotion decision.');
    }

    try {
        $this->db->beginTransaction();

        $requestStmt = $this->db->prepare("
            SELECT promotionRequestId, userId, promotionType, promotionStatus
            FROM promotionrequests
            WHERE promotionRequestId = :requestId
            FOR UPDATE
        ");
        $requestStmt->execute(['requestId' => $requestId]);
        $request = $requestStmt->fetch(PDO::FETCH_ASSOC);

        if (
            !$request ||
            $request['promotionType'] !== 'points'
        ) {
            throw new RuntimeException('Points promotion request not found.');
        }

        if ($request['promotionStatus'] !== 'pending') {
            throw new RuntimeException('This request has already been reviewed.');
        }

        $userId = (int) $request['userId'];

        // Serialize point-balance changes for this account.
        $userStmt = $this->db->prepare("
            SELECT userId
            FROM users
            WHERE userId = :userId
            FOR UPDATE
        ");
        $userStmt->execute(['userId' => $userId]);

        if (!$userStmt->fetchColumn()) {
            throw new RuntimeException('Promoter account was not found.');
        }

        $deducted = 0;

        if ($decision === 'approved') {
            $balanceStmt = $this->db->prepare("
                SELECT COALESCE(
                    SUM(
                        CASE
                            WHEN transactionType = 'award' THEN points
                            WHEN transactionType = 'deduction' THEN -points
                            ELSE 0
                        END
                    ),
                    0
                )
                FROM pointtransactions
                WHERE userId = :userId
            ");
            $balanceStmt->execute(['userId' => $userId]);

            $balance = (int) $balanceStmt->fetchColumn();

            if ($balance < 20) {
                throw new RuntimeException(
                    'Approval failed: the promoter no longer has the required 20 points.'
                );
            }

            $transactionStmt = $this->db->prepare("
                INSERT INTO pointtransactions
                (
                    userId,
                    recommendationId,
                    points,
                    transactionType,
                    description
                )
                VALUES
                (
                    :userId,
                    NULL,
                    20,
                    'deduction',
                    'Points promotion approval'
                )
            ");
            $transactionStmt->execute(['userId' => $userId]);

            $deducted = 20;
        }

        $updateStmt = $this->db->prepare("
            UPDATE promotionrequests
            SET promotionStatus = :status
            WHERE promotionRequestId = :requestId
              AND promotionType = 'points'
              AND promotionStatus = 'pending'
        ");
        $updateStmt->execute([
            'status' => $decision,
            'requestId' => $requestId,
        ]);

        if ($updateStmt->rowCount() !== 1) {
            throw new RuntimeException('The promotion request could not be updated.');
        }

        $this->db->commit();

        return [
            'promotionRequestId' => $requestId,
            'promotionStatus' => $decision,
            'pointsDeducted' => $deducted,
        ];
    } catch (Throwable $e) {
        if ($this->db->inTransaction()) {
            $this->db->rollBack();
        }
        throw $e;
    }
}

/**
 * Allow a promoter to cancel their own pending points request.
 */
public function cancelPointsPromotionRequest(
    int $userId,
    int $requestId
): array {
    if ($userId <= 0 || $requestId <= 0) {
        throw new RuntimeException('Invalid promotion request.');
    }

    try {
        $this->db->beginTransaction();

        $stmt = $this->db->prepare("
            SELECT promotionRequestId, promotionStatus
            FROM promotionrequests
            WHERE promotionRequestId = :requestId
              AND userId = :userId
              AND promotionType = 'points'
            FOR UPDATE
        ");
        $stmt->execute([
            'requestId' => $requestId,
            'userId' => $userId,
        ]);

        $request = $stmt->fetch(PDO::FETCH_ASSOC);

        if (!$request) {
            throw new RuntimeException('Your points promotion request was not found.');
        }

        if ($request['promotionStatus'] !== 'pending') {
            throw new RuntimeException('Only pending requests can be cancelled.');
        }

        $update = $this->db->prepare("
            UPDATE promotionrequests
            SET promotionStatus = 'cancelled'
            WHERE promotionRequestId = :requestId
              AND userId = :userId
              AND promotionType = 'points'
              AND promotionStatus = 'pending'
        ");
        $update->execute([
            'requestId' => $requestId,
            'userId' => $userId,
        ]);

        if ($update->rowCount() !== 1) {
            throw new RuntimeException('The request could not be cancelled.');
        }

        $this->db->commit();

        return [
            'promotionRequestId' => $requestId,
            'promotionStatus' => 'cancelled',
            'pointsDeducted' => 0,
        ];
    } catch (Throwable $e) {
        if ($this->db->inTransaction()) {
            $this->db->rollBack();
        }
        throw $e;
    }
}

/**
 * Create a five-day, points-based promotion request.
 * Points are checked at submission but are NOT deducted here.
 */
public function createPointsPromotionRequest(
    int $userId,
    array $data
): array {
    if ($userId <= 0) {
        throw new RuntimeException('Invalid promoter account.');
    }

    $resourceName = trim((string) ($data['resourceName'] ?? ''));
    $resourceUrl = trim((string) ($data['resourceUrl'] ?? ''));
    $resourceType = (string) ($data['resourceType'] ?? '');
    $topic = trim((string) ($data['topic'] ?? ''));
    $accessType = (string) ($data['accessType'] ?? '');
    $description = trim((string) ($data['description'] ?? ''));

    if ($resourceName === '' || mb_strlen($resourceName) > 120) {
        throw new RuntimeException('Resource name is required and must not exceed 120 characters.');
    }

    if (
        !filter_var($resourceUrl, FILTER_VALIDATE_URL)
        || !in_array(
            strtolower((string) parse_url($resourceUrl, PHP_URL_SCHEME)),
            ['http', 'https'],
            true
        )
    ) {
        throw new RuntimeException('Enter a valid website or YouTube URL.');
    }

    if (!in_array($resourceType, ['website', 'youtube'], true)) {
        throw new RuntimeException('Select a valid resource type.');
    }

    $allowedTopics = [
        'JavaScript',
        'Python',
        'Java',
        'HTML & CSS',
        'PHP',
        'SQL',
        'Other programming topic',
    ];

    if (!in_array($topic, $allowedTopics, true)) {
        throw new RuntimeException('Select a valid programming topic.');
    }

    if (!in_array($accessType, ['free', 'paid'], true)) {
        throw new RuntimeException('Select whether the resource is free or paid.');
    }

    if (mb_strlen($description) > 1000) {
        throw new RuntimeException('Description must not exceed 1000 characters.');
    }

    try {
        $this->db->beginTransaction();

        // Lock the promoter row while checking the current balance.
        $userStmt = $this->db->prepare("
            SELECT userId
            FROM users
            WHERE userId = :userId
            FOR UPDATE
        ");
        $userStmt->execute(['userId' => $userId]);

        if (!$userStmt->fetchColumn()) {
            throw new RuntimeException('Promoter account was not found.');
        }

        // Calculate available points without deducting anything.
        $pointsStmt = $this->db->prepare("
            SELECT COALESCE(
                SUM(
                    CASE
                        WHEN transactionType = 'award' THEN points
                        WHEN transactionType = 'deduction' THEN -points
                        ELSE 0
                    END
                ),
                0
            )
            FROM pointtransactions
            WHERE userId = :userId
        ");
        $pointsStmt->execute(['userId' => $userId]);

        $availablePoints = (int) $pointsStmt->fetchColumn();

        if ($availablePoints < 20) {
            throw new RuntimeException(
                'You need at least 20 points to submit a free promotion request.'
            );
        }

        // Find the selected programming topic.
        $topicStmt = $this->db->prepare("
            SELECT topicId
            FROM learningtopics
            WHERE topicName = :topicName
            LIMIT 1
        ");
        $topicStmt->execute(['topicName' => $topic]);

        $topicId = $topicStmt->fetchColumn();

        if (!$topicId && $topic === 'Other programming topic') {
            $topicStmt->execute(['topicName' => 'Other']);
            $topicId = $topicStmt->fetchColumn();
        }

        if (!$topicId) {
            throw new RuntimeException('The selected programming topic is not available.');
        }

            // 2. Find the category matching the selected resource type.
            $categoryName = $resourceType === 'youtube'
                ? 'YouTube Channel'
                : 'Tutorial Website';

$categoryStmt = $this->db->prepare("
    SELECT categoryId
    FROM resourcecategories
    WHERE categoryName = :categoryName
    LIMIT 1
");

$categoryStmt->execute([
    'categoryName' => $categoryName
]);

$categoryId = $categoryStmt->fetchColumn();

if (!$categoryId) {
    throw new RuntimeException(
        'The selected resource category is not available.'
    );
}

        // Find or create the five-day free promotion package.
        $packageName = 'Free Promotion - 5 Days';

        $packageStmt = $this->db->prepare("
            SELECT packageId, advertisementFormat, durationDays, feeAmount
            FROM promotionpackages
            WHERE packageName = :packageName
            LIMIT 1
        ");
        $packageStmt->execute(['packageName' => $packageName]);

        $package = $packageStmt->fetch(PDO::FETCH_ASSOC);

        if (!$package) {
            $insertPackage = $this->db->prepare("
                INSERT INTO promotionpackages
                (
                    packageName,
                    advertisementFormat,
                    durationDays,
                    feeAmount
                )
                VALUES
                (
                    :packageName,
                    'Browse Page',
                    5,
                    0
                )
            ");
            $insertPackage->execute(['packageName' => $packageName]);

            $packageId = (int) $this->db->lastInsertId();
        } else {
            if (
                $package['advertisementFormat'] !== 'Browse Page'
                || (int) $package['durationDays'] !== 5
                || (float) $package['feeAmount'] !== 0.0
            ) {
                throw new RuntimeException(
                    'The free promotion package configuration is invalid.'
                );
            }

            $packageId = (int) $package['packageId'];
        }

        // Save the resource as pending. It is not published here.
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
            'title' => $resourceName,
            'description' => $description,
            'resourceUrl' => $resourceUrl,
            'resourceType' => $resourceType === 'youtube'
                ? 'youtube_channel'
                : 'website',
            'accessType' => $accessType,
        ]);

        $resourceId = (int) $this->db->lastInsertId();

        // Save the points-based request with zero fee.
        $promotionStmt = $this->db->prepare("
            INSERT INTO promotionrequests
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
                'points',
                'pending',
                0
            )
        ");

        $promotionStmt->execute([
            'userId' => $userId,
            'resourceId' => $resourceId,
            'packageId' => $packageId,
        ]);

        $requestId = (int) $this->db->lastInsertId();

        $this->db->commit();

        return [
            'promotionRequestId' => $requestId,
            'resourceId' => $resourceId,
            'availablePoints' => $availablePoints,
            'pointsRequired' => 20,
            'pointsDeducted' => 0,
        ];

    } catch (Throwable $e) {
        if ($this->db->inTransaction()) {
            $this->db->rollBack();
        }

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
            $resourceType = (string) ($data['resourceType'] ?? '');

if (!in_array($resourceType, ['website', 'youtube'], true)) {
    throw new RuntimeException('Select a valid resource type.');
}

            // 1. Find the programming topic.
            $topicName = trim($data['topic']);

            $topicStmt = $this->db->prepare("
                SELECT topicId
                FROM learningtopics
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

            // 2. Find the category matching the selected resource type.
            $categoryName = $resourceType === 'youtube'
                ? 'YouTube Channel'
                : 'Tutorial Website';
$categoryStmt = $this->db->prepare("
    SELECT categoryId
    FROM resourcecategories
    WHERE categoryName = :categoryName
    LIMIT 1
");

$categoryStmt->execute([
    'categoryName' => $categoryName
]);

$categoryId = $categoryStmt->fetchColumn();

if (!$categoryId) {
    throw new RuntimeException(
        'The selected resource category is not available.'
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
                FROM promotionpackages
                WHERE packageName = :packageName
                LIMIT 1
            ");

            $packageStmt->execute([
                'packageName' => $package['name']
            ]);

            $packageId = $packageStmt->fetchColumn();

            if (!$packageId) {
                $insertPackage = $this->db->prepare("
                    INSERT INTO promotionpackages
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
                INSERT INTO promotionrequests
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
