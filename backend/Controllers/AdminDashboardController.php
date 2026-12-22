<?php

declare(strict_types=1);

namespace Controllers;

use Core\Response;
use PDO;
use Throwable;

class AdminDashboardController
{
    public function __construct(private PDO $db)
    {
    }

    /**
     * Allow only authenticated and verified administrators.
     */
    private function requireAdmin(): void
    {
        $authUser = $_SESSION['auth_user'] ?? null;

        $roles = is_array($authUser)
            ? ($authUser['roles'] ?? [$authUser['role'] ?? ''])
            : [];

        if (!is_array($authUser) ||
            ($authUser['verified'] ?? false) !== true ||
            !in_array('admin', $roles, true)
        ) {
            Response::json(403, [
                'success' => false,
                'message' => 'Administrator access is required.'
            ]);
        }
    }

    /**
     * Retrieve the Admin Dashboard overview statistics.
     */
    public function overview(): void
    {
        $this->requireAdmin();

        if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
            header('Allow: GET');

            Response::json(405, [
                'success' => false,
                'message' => 'Method not allowed.'
            ]);
        }

        try {
            $sql = "
                SELECT

                    (
                        SELECT COUNT(*)
                        FROM recommendations
                        WHERE recommendationStatus = 'pending'
                    ) AS pendingRecommendations,

                    (
                        SELECT COUNT(*)
                        FROM learningTopics
                    ) AS availableLanguages,

                    (
                        SELECT COUNT(DISTINCT pr.promotionRequestId)
                        FROM promotionRequests pr

                        WHERE pr.promotionType = 'paid'
                          AND pr.promotionStatus = 'approved'

                          AND EXISTS (
                              SELECT 1
                              FROM paymentEvidence pe

                              INNER JOIN paymentVerifications pv
                                  ON pv.evidenceId = pe.evidenceId

                              WHERE pe.promotionRequestId =
                                    pr.promotionRequestId

                                AND pv.verificationStatus = 'verified'
                          )

                          AND NOT EXISTS (
                              SELECT 1
                              FROM promotionPlacements pp

                              WHERE pp.promotionRequestId =
                                    pr.promotionRequestId
                          )
                    ) AS promotionsReady
            ";

            $stmt = $this->db->query($sql);
            $stats = $stmt->fetch(PDO::FETCH_ASSOC);

            Response::json(200, [
                'success' => true,
                'message' => 'Dashboard statistics retrieved successfully.',

                'data' => [
                    'pendingRecommendations' =>
                        (int) $stats['pendingRecommendations'],

                    'promotionsReady' =>
                        (int) $stats['promotionsReady'],

                    'availableLanguages' =>
                        (int) $stats['availableLanguages'],

                    // Incident management will be connected
                    // after its database migration is implemented.
                    'incidentsAvailable' => false
                ]
            ]);

        } catch (Throwable $exception) {

            error_log(
                'Admin dashboard overview error: '
                . $exception->getMessage()
            );

            Response::json(500, [
                'success' => false,
                'message' => 'Unable to retrieve dashboard statistics.'
            ]);
        }
    }
}
