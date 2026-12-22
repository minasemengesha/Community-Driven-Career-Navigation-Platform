<?php
declare(strict_types=1);

namespace Controllers;

use Core\Response;
use DateTimeImmutable;
use Models\OwnerAnalyticsModel;
use Services\OtpService;
use Throwable;

class OwnerAnalyticsController
{
    public function __construct(private OwnerAnalyticsModel $analytics)
    {
    }

    /**
     * Ensure the current user is authenticated and has the verified owner role.
     */
    private function requireOwner(): void
    {
        $authUser = $_SESSION['auth_user'] ?? null;

        $roles = is_array($authUser)
            ? ($authUser['roles'] ?? [$authUser['role'] ?? ''])
            : [];

        $roles = array_map(
            static fn($role) => OtpService::normalizeRole((string) $role),
            $roles
        );

        $ownerId = is_array($authUser)
            ? (int) ($authUser['userId'] ?? $authUser['id'] ?? 0)
            : 0;

        if (
            !is_array($authUser)
            || ($authUser['verified'] ?? false) !== true
            || $ownerId <= 0
            || !in_array('owner', $roles, true)
        ) {
            Response::json(403, [
                'message' => 'Access denied. Owner authentication is required.'
            ]);
        }
    }

    /**
     * Parse YYYY-MM or YYYY-MM-DD into a validated YYYY-MM string.
     */
    private function parseMonthInput(string $value): ?string
    {
        $trimmed = trim($value);

        if (preg_match('/^\d{4}-\d{2}$/', $trimmed)) {
            $dt = DateTimeImmutable::createFromFormat('!Y-m', $trimmed);
            if ($dt && $dt->format('Y-m') === $trimmed) {
                return $trimmed;
            }
            return null;
        }

        if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $trimmed)) {
            $dt = DateTimeImmutable::createFromFormat('!Y-m-d', $trimmed);
            if ($dt && $dt->format('Y-m-d') === $trimmed) {
                return $dt->format('Y-m');
            }
            return null;
        }

        return null;
    }

    /**
     * GET /api/analytics/owner-reports?report_type=...&date_from=...&date_to=...
     */
    public function reports(): void
    {
        $this->requireOwner();

        if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
            Response::json(405, [
                'message' => 'Method not allowed.'
            ]);
        }

        $allowedTypes = [
            'all',
            'overview',
            'engagement',
            'growth',
            'revenue',
            'costs',
            'top_resources',
        ];

        $reportType = strtolower(trim((string) ($_GET['report_type'] ?? 'all')));
        if (!in_array($reportType, $allowedTypes, true)) {
            Response::json(422, [
                'message' => 'Invalid report_type requested.'
            ]);
        }

        $defaultTo = date('Y-m');
        $defaultFrom = (new DateTimeImmutable('first day of -5 months'))->format('Y-m');

        $rawFrom = (string) ($_GET['date_from'] ?? $defaultFrom);
        $rawTo = (string) ($_GET['date_to'] ?? $defaultTo);

        $fromMonth = $this->parseMonthInput($rawFrom);
        $toMonth = $this->parseMonthInput($rawTo);

        if ($fromMonth === null || $toMonth === null) {
            Response::json(422, [
                'message' => 'Provide valid date_from and date_to values (YYYY-MM or YYYY-MM-DD).'
            ]);
        }

        if ($fromMonth > $toMonth) {
            Response::json(422, [
                'message' => 'date_from must be on or before date_to.'
            ]);
        }

        // Prevent excessively wide date ranges (max 36 months per request).
        $start = DateTimeImmutable::createFromFormat('!Y-m', $fromMonth);
        $end = DateTimeImmutable::createFromFormat('!Y-m', $toMonth);
        $diff = $start->diff($end);
        $monthSpan = ($diff->y * 12) + $diff->m + 1;

        if ($monthSpan > 36) {
            Response::json(422, [
                'message' => 'Report date range cannot exceed 36 months.'
            ]);
        }

        try {
            $report = $this->analytics->getReport($reportType, $fromMonth, $toMonth);

            Response::json(200, [
                'message' => 'Owner analytics report loaded successfully.',
                'report' => $report,
            ]);
        } catch (Throwable $exception) {
            error_log('Owner analytics error: ' . $exception->getMessage());

            Response::json(500, [
                'message' => 'Unable to generate the analytics report.'
            ]);
        }
    }
}
