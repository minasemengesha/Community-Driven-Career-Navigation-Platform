<?php
declare(strict_types=1);

namespace Models;

use DateTimeImmutable;
use PDO;
use PDOException;

class OwnerAnalyticsModel
{
    public function __construct(private PDO $db)
    {
    }

    /**
     * Build the Owner analytics report payload for a validated YYYY-MM range.
     */
    public function getReport(
        string $reportType,
        string $fromMonth,
        string $toMonth
    ): array {
        $startDate = DateTimeImmutable::createFromFormat('!Y-m', $fromMonth);
        $endDate = DateTimeImmutable::createFromFormat('!Y-m', $toMonth);

        $startDateTime = $startDate->format('Y-m-01 00:00:00');
        $endDateTimeExclusive = $endDate->modify('first day of next month')->format('Y-m-01 00:00:00');

        $months = $this->buildMonthList($startDate, $endDate);

        $result = [
            'reportType' => $reportType,
            'dateFrom' => $fromMonth,
            'dateTo' => $toMonth,
            'months' => $months,
        ];

        $includeAll = ($reportType === 'all' || $reportType === 'overview');

        $monthlyUsers = [];
        $monthlyVotes = [];
        $monthlyRevenue = [];
        $monthlyCosts = [];
        $costBreakdown = [];
        $systemCostsAvailable = true;
        $systemCostsNote = null;

        if ($includeAll || $reportType === 'growth') {
            $monthlyUsers = $this->getMonthlyUserGrowth($startDateTime, $endDateTimeExclusive);
        }

        if ($includeAll || $reportType === 'engagement') {
            $monthlyVotes = $this->getMonthlyVotes($startDateTime, $endDateTimeExclusive);
        }

        if ($includeAll || $reportType === 'revenue') {
            $promotions = $this->getPromotionReport($startDateTime, $endDateTimeExclusive);
            $result['promotions'] = $promotions;

            foreach ($promotions as $promo) {
                if ($promo['countsAsRevenue']) {
                    $m = $promo['requestedMonth'];
                    $monthlyRevenue[$m] = ($monthlyRevenue[$m] ?? 0.0) + (float) $promo['feeAmount'];
                }
            }
        }

        if ($includeAll || $reportType === 'costs') {
            $costData = $this->getSystemCosts($fromMonth, $toMonth);
            $systemCostsAvailable = $costData['available'];
            $systemCostsNote = $costData['note'];
            $monthlyCosts = $costData['monthly'];
            $costBreakdown = $costData['byCategory'];
            $result['costBreakdown'] = $costBreakdown;
            $result['systemCostsAvailable'] = $systemCostsAvailable;
            $result['systemCostsNote'] = $systemCostsNote;
        }

        if ($includeAll || $reportType === 'top_resources') {
            $result['topResources'] = $this->getTopVotedResources($startDateTime, $endDateTimeExclusive, 10);
        }

        $monthlySummary = [];
        $totalUsers = 0;
        $totalInteractions = 0;
        $totalRevenue = 0.0;
        $totalCosts = 0.0;

        foreach ($months as $month) {
            $usersCount = (int) ($monthlyUsers[$month] ?? 0);
            $votesCount = (int) ($monthlyVotes[$month] ?? 0);
            $revAmount = round((float) ($monthlyRevenue[$month] ?? 0.0), 2);
            $costAmount = round((float) ($monthlyCosts[$month] ?? 0.0), 2);

            $totalUsers += $usersCount;
            $totalInteractions += $votesCount;
            $totalRevenue += $revAmount;
            $totalCosts += $costAmount;

            $monthlySummary[] = [
                'month' => $month,
                'newUsers' => $usersCount,
                'interactions' => $votesCount,
                'verifiedRevenue' => $revAmount,
                'systemCosts' => $costAmount,
            ];
        }

        $result['monthly'] = $monthlySummary;
        $result['totals'] = [
            'newUsers' => $totalUsers,
            'interactions' => $totalInteractions,
            'verifiedRevenue' => round($totalRevenue, 2),
            'systemCosts' => round($totalCosts, 2),
            'netRevenue' => round($totalRevenue - $totalCosts, 2),
        ];

        return $result;
    }

    /**
     * Generate contiguous YYYY-MM labels between start and end inclusive.
     */
    private function buildMonthList(DateTimeImmutable $start, DateTimeImmutable $end): array
    {
        $months = [];
        $cursor = $start;

        while ($cursor <= $end) {
            $months[] = $cursor->format('Y-m');
            $cursor = $cursor->modify('first day of next month');
        }

        return $months;
    }

    private function getMonthlyUserGrowth(string $startDateTime, string $endDateTimeExclusive): array
    {
        $stmt = $this->db->prepare(
            "SELECT
                DATE_FORMAT(createdAt, '%Y-%m') AS monthKey,
                COUNT(*) AS totalCount
             FROM users
             WHERE createdAt >= :startDate
               AND createdAt < :endDate
             GROUP BY monthKey
             ORDER BY monthKey ASC"
        );

        $stmt->execute([
            'startDate' => $startDateTime,
            'endDate' => $endDateTimeExclusive,
        ]);

        $map = [];
        foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $row) {
            $map[(string) $row['monthKey']] = (int) $row['totalCount'];
        }

        return $map;
    }

    private function getMonthlyVotes(string $startDateTime, string $endDateTimeExclusive): array
    {
        $stmt = $this->db->prepare(
            "SELECT
                DATE_FORMAT(votedAt, '%Y-%m') AS monthKey,
                COUNT(*) AS totalCount
             FROM votes
             WHERE votedAt >= :startDate
               AND votedAt < :endDate
             GROUP BY monthKey
             ORDER BY monthKey ASC"
        );

        $stmt->execute([
            'startDate' => $startDateTime,
            'endDate' => $endDateTimeExclusive,
        ]);

        $map = [];
        foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $row) {
            $map[(string) $row['monthKey']] = (int) $row['totalCount'];
        }

        return $map;
    }

    /**
     * Retrieve promotion requests and their payment verification status.
     * Uses EXISTS subquery so multiple verification entries never double-count revenue.
     */
    private function getPromotionReport(string $startDateTime, string $endDateTimeExclusive): array
    {
        $stmt = $this->db->prepare(
            "SELECT
                pr.promotionRequestId,
                r.title AS resourceTitle,
                u.name AS promoterName,
                pr.promotionType,
                pr.promotionStatus,
                pr.feeAmount,
                pr.requestedAt,
                DATE_FORMAT(pr.requestedAt, '%Y-%m') AS requestedMonth,
                (
                    SELECT pp.placementLocation
                    FROM promotionPlacements pp
                    WHERE pp.promotionRequestId = pr.promotionRequestId
                    ORDER BY pp.startDate DESC, pp.placementId DESC
                    LIMIT 1
                ) AS placementLocation,
                CASE
                    WHEN EXISTS (
                        SELECT 1
                        FROM paymentEvidence pe
                        INNER JOIN paymentVerifications pv
                            ON pv.evidenceId = pe.evidenceId
                        WHERE pe.promotionRequestId = pr.promotionRequestId
                          AND pv.verificationStatus = 'verified'
                    ) THEN 'verified'
                    WHEN EXISTS (
                        SELECT 1
                        FROM paymentEvidence pe
                        INNER JOIN paymentVerifications pv
                            ON pv.evidenceId = pe.evidenceId
                        WHERE pe.promotionRequestId = pr.promotionRequestId
                          AND pv.verificationStatus = 'rejected'
                    ) THEN 'rejected'
                    WHEN EXISTS (
                        SELECT 1
                        FROM paymentEvidence pe
                        WHERE pe.promotionRequestId = pr.promotionRequestId
                    ) THEN 'pending'
                    ELSE 'unsubmitted'
                END AS paymentVerificationStatus
             FROM promotionRequests pr
             INNER JOIN resources r
                ON r.resourceId = pr.resourceId
             LEFT JOIN users u
                ON u.userId = pr.userId
             WHERE pr.requestedAt >= :startDate
               AND pr.requestedAt < :endDate
             ORDER BY pr.requestedAt DESC, pr.promotionRequestId DESC"
        );

        $stmt->execute([
            'startDate' => $startDateTime,
            'endDate' => $endDateTimeExclusive,
        ]);

        $rows = [];
        foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $row) {
            $isPaid = ($row['promotionType'] === 'paid');
            $isVerified = ($row['paymentVerificationStatus'] === 'verified');
            $countsAsRevenue = $isPaid && $isVerified;

            $rows[] = [
                'promotionRequestId' => (int) $row['promotionRequestId'],
                'resourceTitle' => (string) $row['resourceTitle'],
                'promoterName' => (string) ($row['promoterName'] ?? ''),
                'placementLocation' => (string) ($row['placementLocation'] ?? 'Pending placement'),
                'promotionType' => (string) $row['promotionType'],
                'promotionStatus' => (string) $row['promotionStatus'],
                'paymentVerificationStatus' => (string) $row['paymentVerificationStatus'],
                'countsAsRevenue' => $countsAsRevenue,
                'feeAmount' => (float) $row['feeAmount'],
                'requestedAt' => (string) $row['requestedAt'],
                'requestedMonth' => (string) $row['requestedMonth'],
            ];
        }

        return $rows;
    }

    /**
     * Calculate system costs by month and category from system_costs table.
     */
    private function getSystemCosts(string $fromMonth, string $toMonth): array
    {
        try {
            $monthlyStmt = $this->db->prepare(
                "SELECT
                    cost_month AS monthKey,
                    SUM(amount) AS totalAmount
                 FROM system_costs
                 WHERE cost_month >= :fromMonth
                   AND cost_month <= :toMonth
                 GROUP BY cost_month
                 ORDER BY cost_month ASC"
            );

            $monthlyStmt->execute([
                'fromMonth' => $fromMonth,
                'toMonth' => $toMonth,
            ]);

            $monthly = [];
            foreach ($monthlyStmt->fetchAll(PDO::FETCH_ASSOC) as $row) {
                $monthly[(string) $row['monthKey']] = (float) $row['totalAmount'];
            }

            $categoryStmt = $this->db->prepare(
                "SELECT
                    category,
                    SUM(amount) AS totalAmount
                 FROM system_costs
                 WHERE cost_month >= :fromMonth
                   AND cost_month <= :toMonth
                 GROUP BY category
                 ORDER BY totalAmount DESC, category ASC"
            );

            $categoryStmt->execute([
                'fromMonth' => $fromMonth,
                'toMonth' => $toMonth,
            ]);

            $byCategory = [];
            foreach ($categoryStmt->fetchAll(PDO::FETCH_ASSOC) as $row) {
                $byCategory[] = [
                    'category' => (string) $row['category'],
                    'amount' => round((float) $row['totalAmount'], 2),
                ];
            }

            return [
                'available' => true,
                'note' => null,
                'monthly' => $monthly,
                'byCategory' => $byCategory,
            ];
        } catch (PDOException $exception) {
            // Gracefully report missing migration instead of failing the whole dashboard.
            if ($exception->getCode() === '42S02') {
                return [
                    'available' => false,
                    'note' => 'The system_costs table is not yet created in this database. Run database/migrations/002_owner_audit_logs_and_system_costs.sql.',
                    'monthly' => [],
                    'byCategory' => [],
                ];
            }

            throw $exception;
        }
    }

    /**
     * Retrieve top-voted resources within the selected reporting window.
     */
    private function getTopVotedResources(
        string $startDateTime,
        string $endDateTimeExclusive,
        int $limit
    ): array {
        $stmt = $this->db->prepare(
            "SELECT
                r.resourceId,
                r.title,
                r.resourceUrl,
                lt.topicName,
                COUNT(v.voteId) AS voteCount
             FROM resources r
             INNER JOIN learningTopics lt
                ON lt.topicId = r.topicId
             LEFT JOIN votes v
                ON v.resourceId = r.resourceId
               AND v.votedAt >= :startDate
               AND v.votedAt < :endDate
             WHERE r.resourceStatus = 'published'
             GROUP BY r.resourceId, r.title, r.resourceUrl, lt.topicName
             ORDER BY voteCount DESC, r.title ASC
             LIMIT :rowLimit"
        );

        $stmt->bindValue('startDate', $startDateTime);
        $stmt->bindValue('endDate', $endDateTimeExclusive);
        $stmt->bindValue('rowLimit', $limit, PDO::PARAM_INT);
        $stmt->execute();

        $rows = [];
        $rank = 1;
        foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $row) {
            $rows[] = [
                'rank' => $rank++,
                'resourceId' => (int) $row['resourceId'],
                'title' => (string) $row['title'],
                'resourceUrl' => (string) $row['resourceUrl'],
                'topicName' => (string) $row['topicName'],
                'voteCount' => (int) $row['voteCount'],
            ];
        }

        return $rows;
    }
}
