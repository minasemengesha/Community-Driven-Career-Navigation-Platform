<?php

declare(strict_types=1);

namespace Controllers;

use Models\ResourceModel;
use Core\Response;
use PDOException;

class ResourceController
{
    public function __construct(
        private ResourceModel $resources
    ) {
    }

    /**
     * GET /api/resources
     *
     * Retrieve published resources with optional filters.
     */
    public function index(): void
    {
        try {
            if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
                header('Allow: GET');

                Response::json(405, [
                    'success' => false,
                    'message' => 'Method not allowed.'
                ]);
            }

            // Read query parameters.
            $type = isset($_GET['type'])
                ? trim((string) $_GET['type'])
                : null;

            $language = isset($_GET['language'])
                ? trim((string) $_GET['language'])
                : null;

            $search = isset($_GET['search'])
                ? trim((string) $_GET['search'])
                : null;

            // Convert homepage type values to database ENUM values.
            if ($type === 'youtube') {
                $type = 'youtube_channel';
            }

            // Validate resource type.
            $allowedTypes = [
                'youtube_channel',
                'website',
                'other'
            ];

            if ($type !== null && $type !== '' &&
                !in_array($type, $allowedTypes, true)) {

                Response::json(400, [
                    'success' => false,
                    'message' => 'Invalid resource type.'
                ]);
            }

            // Validate programming language.
$languageMap = [
    'javascript' => 'JavaScript',
    'python' => 'Python',
    'java' => 'Java',
    'html' => 'HTML & CSS',
    'php' => 'PHP',
    'sql' => 'SQL'
];

if ($language !== null && $language !== '') {
    $languageKey = strtolower($language);

    if (!isset($languageMap[$languageKey])) {
        Response::json(400, [
            'success' => false,
            'message' => 'Invalid programming language.'
        ]);
    }

    $language = $languageMap[$languageKey];
}

            // Retrieve resources from the model.
            $resourceList = $this->resources->getPublishedResources(
                $type,
                $language,
                $search
            );

            Response::json(200, [
                'success' => true,
                'message' => 'Resources retrieved successfully.',
                'total' => count($resourceList),
                'data' => $resourceList
            ]);

        } catch (PDOException $e) {
            error_log('ResourceController Error: ' . $e->getMessage());

            Response::json(500, [
                'success' => false,
                'message' => 'A database error occurred while retrieving resources.'
            ]);
        } catch (\Throwable $e) {
            error_log('ResourceController Error: ' . $e->getMessage());

            Response::json(500, [
                'success' => false,
                'message' => 'An unexpected server error occurred.'
            ]);
        }
    }

    /**
     * GET /api/resources/{id}
     *
     * Retrieve one published resource.
     */
    public function show(int $resourceId): void
    {
        try {
            if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
                header('Allow: GET');

                Response::json(405, [
                    'success' => false,
                    'message' => 'Method not allowed.'
                ]);
            }

            if ($resourceId <= 0) {
                Response::json(400, [
                    'success' => false,
                    'message' => 'Invalid resource ID.'
                ]);
            }

            $resource = $this->resources->getResourceById($resourceId);

            if ($resource === null) {
                Response::json(404, [
                    'success' => false,
                    'message' => 'Resource not found.'
                ]);
            }

            Response::json(200, [
                'success' => true,
                'message' => 'Resource retrieved successfully.',
                'data' => $resource
            ]);

        } catch (PDOException $e) {
            error_log('ResourceController Error: ' . $e->getMessage());

            Response::json(500, [
                'success' => false,
                'message' => 'A database error occurred while retrieving the resource.'
            ]);
        } catch (\Throwable $e) {
            error_log('ResourceController Error: ' . $e->getMessage());

            Response::json(500, [
                'success' => false,
                'message' => 'An unexpected server error occurred.'
            ]);
        }
    }

    /**
     * POST /api/resources/{id}/vote
     *
     * Record a guest vote for a published resource.
     */
    public function vote(int $resourceId): void
    {
        try {
            if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
                header('Allow: POST');

                Response::json(405, [
                    'success' => false,
                    'message' => 'Method not allowed.'
                ]);
            }

            if ($resourceId <= 0) {
                Response::json(400, [
                    'success' => false,
                    'message' => 'Invalid resource ID.'
                ]);
            }

            $input = json_decode(
                file_get_contents('php://input'),
                true
            );

            $guestToken = is_array($input)
                ? trim((string) ($input['guestToken'] ?? ''))
                : '';

            if (!preg_match('/^[a-f0-9]{32}$/', $guestToken)) {
                Response::json(400, [
                    'success' => false,
                    'message' => 'Invalid guest token.'
                ]);
            }

            $recorded = $this->resources->voteAsGuest(
                $resourceId,
                $guestToken
            );

            if (!$recorded) {
                Response::json(409, [
                    'success' => false,
                    'message' => 'Vote could not be recorded. You may have already voted, or the resource may be unavailable.'
                ]);
            }

            Response::json(201, [
                'success' => true,
                'message' => 'Your vote was recorded successfully.'
            ]);

        } catch (PDOException $e) {
            error_log('ResourceController Vote Error: ' . $e->getMessage());

            Response::json(500, [
                'success' => false,
                'message' => 'A database error occurred while recording your vote.'
            ]);

        } catch (\Throwable $e) {
            error_log('ResourceController Vote Error: ' . $e->getMessage());

            Response::json(500, [
                'success' => false,
                'message' => 'An unexpected server error occurred.'
            ]);
        }
    }
    /**
 * POST /api/resources/{id}/vote
 *
 * Record a guest vote for a published resource.
 */
public function voteAsGuest(int $resourceId): void
{
    try {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            header('Allow: POST');

            Response::json(405, [
                'success' => false,
                'message' => 'Method not allowed.'
            ]);
        }

        if ($resourceId <= 0) {
            Response::json(400, [
                'success' => false,
                'message' => 'Invalid resource ID.'
            ]);
        }

        // Read the JSON request body.
        $input = json_decode(
            file_get_contents('php://input'),
            true
        );

        $guestToken = $input['guestToken'] ?? '';

        if (!is_string($guestToken) ||
            !preg_match('/^[a-f0-9]{32}$/', $guestToken)) {

            Response::json(400, [
                'success' => false,
                'message' => 'Invalid guest token.'
            ]);
        }

        $success = $this->resources->voteAsGuest(
            $resourceId,
            $guestToken
        );

        if (!$success) {
            Response::json(409, [
                'success' => false,
                'message' => 'Vote could not be recorded. The resource may be unavailable or you may have already voted.'
            ]);
        }

        Response::json(201, [
            'success' => true,
            'message' => 'Your vote was recorded successfully.'
        ]);

    } catch (PDOException $e) {
        error_log('Resource voting error: ' . $e->getMessage());

        Response::json(500, [
            'success' => false,
            'message' => 'A database error occurred while recording your vote.'
        ]);

    } catch (\Throwable $e) {
        error_log('Resource voting error: ' . $e->getMessage());

        Response::json(500, [
            'success' => false,
            'message' => 'An unexpected error occurred while recording your vote.'
        ]);
    }
}

/**
 * POST /api/resources/{id}/vote/user
 *
 * Record a vote from an authenticated registered user.
 */
public function voteAsUser(int $resourceId): void
{
    try {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            header('Allow: POST');

            Response::json(405, [
                'success' => false,
                'message' => 'Method not allowed.'
            ]);
        }

        if ($resourceId <= 0) {
            Response::json(400, [
                'success' => false,
                'message' => 'Invalid resource ID.'
            ]);
        }

        // Require an authenticated user.
        $authUser = $_SESSION['auth_user'] ?? null;

        if (!is_array($authUser) || empty($authUser['id'])) {
            Response::json(401, [
                'success' => false,
                'message' => 'Please log in to vote.'
            ]);
        }

        $userId = (int) $authUser['id'];

        // Record the registered user's vote.
        $recorded = $this->resources->voteAsUser(
            $resourceId,
            $userId
        );

        if (!$recorded) {
            Response::json(409, [
                'success' => false,
                'message' => 'Vote could not be recorded. You may have already voted, or the resource may be unavailable.'
            ]);
        }

        Response::json(201, [
            'success' => true,
            'message' => 'Your vote was recorded successfully.'
        ]);

    } catch (PDOException $e) {
        error_log('Registered user voting error: ' . $e->getMessage());

        Response::json(500, [
            'success' => false,
            'message' => 'A database error occurred while recording your vote.'
        ]);

    } catch (\Throwable $e) {
        error_log('Registered user voting error: ' . $e->getMessage());

        Response::json(500, [
            'success' => false,
            'message' => 'An unexpected error occurred while recording your vote.'
        ]);
    }
}

}