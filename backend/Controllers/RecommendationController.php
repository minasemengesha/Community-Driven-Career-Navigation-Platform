<?php

declare(strict_types=1);

namespace Controllers;

use Core\Response;
use Models\RecommendationModel;
use Throwable;
use InvalidArgumentException;
use RuntimeException;

class RecommendationController
{
    public function __construct(
        private RecommendationModel $recommendations
    ) {
    }
/**
 * Validate the session CSRF token for administrator write requests.
 */
private function validateCsrfToken(): void
{
    $sessionToken = $_SESSION['csrf_token'] ?? null;
    $requestToken = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';

    if (
        !is_string($sessionToken) ||
        !is_string($requestToken) ||
        $sessionToken === '' ||
        !hash_equals($sessionToken, $requestToken)
    ) {
        Response::json(403, [
            'success' => false,
            'message' => 'Invalid security token.'
        ]);
    }
}
    /**
     * Verify that the current user is an administrator.
     */
    private function requireAdmin(): void
    {
        $authUser = $_SESSION['auth_user'] ?? null;

        $roles = is_array($authUser)
            ? ($authUser['roles'] ?? [$authUser['role'] ?? ''])
            : [];

        if (
            !is_array($authUser) ||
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
     * POST /api/recommendations
     * Submit a recommendation as a registered user or guest.
     */
    public function submit(): void
    {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            header('Allow: POST');

            Response::json(405, [
                'success' => false,
                'message' => 'Method not allowed.'
            ]);
        }

        $input = json_decode(
            file_get_contents('php://input'),
            true
        );

        if (!is_array($input)) {
            Response::json(400, [
                'success' => false,
                'message' => 'Invalid JSON request body.'
            ]);
        }

        $title = trim((string) ($input['submittedTitle'] ?? ''));
        $url = trim((string) ($input['submittedUrl'] ?? ''));
        $description = trim((string) ($input['description'] ?? ''));

        if (
            $title === '' ||
            mb_strlen($title) > 255
        ) {
            Response::json(400, [
                'success' => false,
                'message' => 'Enter a resource name of up to 255 characters.'
            ]);
        }

        if (
            strlen($url) > 2048 ||
            !filter_var($url, FILTER_VALIDATE_URL)
        ) {
            Response::json(400, [
                'success' => false,
                'message' => 'Enter a valid resource URL.'
            ]);
        }

        $scheme = strtolower(
            (string) parse_url($url, PHP_URL_SCHEME)
        );

        if (!in_array($scheme, ['http', 'https'], true)) {
            Response::json(400, [
                'success' => false,
                'message' => 'Only HTTP and HTTPS links are allowed.'
            ]);
        }

        if (mb_strlen($description) > 5000) {
            Response::json(400, [
                'success' => false,
                'message' => 'The description is too long.'
            ]);
        }

        $authUser = $_SESSION['auth_user'] ?? null;

        $userId = null;
        $guestToken = null;

        if (
            is_array($authUser) &&
            ($authUser['verified'] ?? false) === true
        ) {
            $userId = (int) (
                $authUser['userId'] ??
                $authUser['id'] ??
                0
            );

            if ($userId <= 0) {
                Response::json(401, [
                    'success' => false,
                    'message' => 'Please log in again to submit.'
                ]);
            }

        } else {
            $guestToken = $input['guestToken'] ?? null;

            if (
                !is_string($guestToken) ||
                !preg_match('/^[a-f0-9]{32}$/', $guestToken)
            ) {
                Response::json(400, [
                    'success' => false,
                    'message' => 'A valid guest identity is required.'
                ]);
            }
        }

        try {
            $recommendationId =
                $this->recommendations->createRecommendation(
                    $title,
                    $url,
                    $description !== '' ? $description : null,
                    $userId,
                    $guestToken
                );

            Response::json(201, [
                'success' => true,
                'message' => 'Your recommendation was submitted and is awaiting administrator review.',
                'data' => [
                    'recommendationId' => $recommendationId,
                    'status' => 'pending'
                ]
            ]);

        } catch (InvalidArgumentException $e) {
            Response::json(400, [
                'success' => false,
                'message' => $e->getMessage()
            ]);

        } catch (Throwable $e) {
            error_log(
                'Recommendation submission error: ' .
                $e->getMessage()
            );

            Response::json(500, [
                'success' => false,
                'message' => 'Unable to submit your recommendation. Please try again.'
            ]);
        }
    }

    /**
     * GET /api/admin/recommendations
     */
    public function index(): void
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
            $data = $this->recommendations
                ->getPendingRecommendations();

            Response::json(200, [
                'success' => true,
                'message' => 'Recommendations retrieved successfully.',
                'total' => count($data),
                'data' => $data
            ]);

        } catch (Throwable $e) {
            error_log(
                'Admin recommendations retrieval error: ' .
                $e->getMessage()
            );

            Response::json(500, [
                'success' => false,
                'message' => 'Unable to retrieve recommendations.'
            ]);
        }
    }

    /**
     * PUT /api/admin/recommendations/{id}/review
     */
    public function review(int $recommendationId): void
    {
        $this->requireAdmin();
        $this->validateCsrfToken();

        if ($_SERVER['REQUEST_METHOD'] !== 'PUT') {
            header('Allow: PUT');

            Response::json(405, [
                'success' => false,
                'message' => 'Method not allowed.'
            ]);
        }

        $input = json_decode(
            file_get_contents('php://input'),
            true
        );

        if (!is_array($input)) {
            Response::json(400, [
                'success' => false,
                'message' => 'Invalid JSON request body.'
            ]);
        }

        $decision = $input['decision'] ?? '';

        if (!is_string($decision)) {
            Response::json(400, [
                'success' => false,
                'message' => 'A valid decision is required.'
            ]);
        }

        try {
            $result = $this->recommendations->reviewRecommendation(
                $recommendationId,
                $decision
            );

            Response::json(200, [
                'success' => true,
                'message' => $decision === 'approved'
                    ? 'Recommendation approved successfully.'
                    : 'Recommendation rejected successfully.',
                'data' => $result
            ]);

        } catch (InvalidArgumentException $e) {
            Response::json(400, [
                'success' => false,
                'message' => $e->getMessage()
            ]);

        } catch (RuntimeException $e) {
            Response::json(409, [
                'success' => false,
                'message' => $e->getMessage()
            ]);

        } catch (Throwable $e) {
            error_log(
                'Admin recommendation review error: ' .
                $e->getMessage()
            );

            Response::json(500, [
                'success' => false,
                'message' => 'Unable to review recommendation.'
            ]);
        }
    }
}