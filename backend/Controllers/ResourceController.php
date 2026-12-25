<?php

declare(strict_types=1);

namespace Controllers;

use Models\ResourceModel;
use Core\Response;
use PDOException;
use InvalidArgumentException;
use Throwable;

class ResourceController
{
    public function __construct(
        private ResourceModel $resources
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
/**
 * GET /api/admin/resources
 *
 * Retrieve all resources for the admin dashboard.
 */
public function adminIndex(): void
{
    try {
        if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
            header('Allow: GET');

            Response::json(405, [
                'success' => false,
                'message' => 'Method not allowed.'
            ]);
        }

        $authUser = $_SESSION['auth_user'] ?? null;

        if (
            !is_array($authUser) ||
            ($authUser['verified'] ?? false) !== true ||
            !in_array('admin', $authUser['roles'] ?? [], true)
        ) {
            Response::json(403, [
                'success' => false,
                'message' => 'Administrator access is required.'
            ]);
        }

        $resourceList = $this->resources->getAdminResources();

        Response::json(200, [
            'success' => true,
            'message' => 'Admin resources retrieved successfully.',
            'total' => count($resourceList),
            'data' => $resourceList
        ]);

    } catch (PDOException $e) {
        error_log('ResourceController Admin Error: ' . $e->getMessage());

        Response::json(500, [
            'success' => false,
            'message' => 'A database error occurred while retrieving resources.'
        ]);

    } catch (\Throwable $e) {
        error_log('ResourceController Admin Error: ' . $e->getMessage());

        Response::json(500, [
            'success' => false,
            'message' => 'An unexpected server error occurred.'
        ]);
    }
}
/**
 * POST /api/admin/resources
 *
 * Create and immediately publish a resource from the admin dashboard.
 */
public function adminCreate(): void
{
    try {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            header('Allow: POST');

            Response::json(405, [
                'success' => false,
                'message' => 'Method not allowed.'
            ]);
        }
$this->validateCsrfToken();
        $authUser = $_SESSION['auth_user'] ?? null;

        if (
            !is_array($authUser) ||
            ($authUser['verified'] ?? false) !== true ||
            !in_array('admin', $authUser['roles'] ?? [], true)
        ) {
            Response::json(403, [
                'success' => false,
                'message' => 'Administrator access is required.'
            ]);
        }

        $data = json_decode(
            file_get_contents('php://input'),
            true
        );

        if (!is_array($data)) {
            Response::json(400, [
                'success' => false,
                'message' => 'Invalid request data.'
            ]);
        }

        $requiredFields = [
            'categoryId',
            'topicId',
            'title',
            'description',
            'resourceUrl',
            'resourceType',
            'sourceOrigin',
            'accessType',
            'certificateStatus'
        ];

        foreach ($requiredFields as $field) {
            if (
                !isset($data[$field]) ||
                trim((string) $data[$field]) === ''
            ) {
                Response::json(422, [
                    'success' => false,
                    'message' => "The {$field} field is required."
                ]);
            }
        }

        $data['categoryId'] = (int) $data['categoryId'];
        $data['topicId'] = (int) $data['topicId'];
        $data['title'] = trim($data['title']);
        $data['description'] = trim($data['description']);
        $data['resourceUrl'] = trim($data['resourceUrl']);
        $resourceUrlScheme = strtolower(
    (string) parse_url($data['resourceUrl'], PHP_URL_SCHEME)
);

        if (
            $data['categoryId'] < 1 ||
            $data['topicId'] < 1 ||
            (
    !filter_var($data['resourceUrl'], FILTER_VALIDATE_URL) ||
    !in_array($resourceUrlScheme, ['http', 'https'], true)
) ||
            !in_array(
                strtolower($data['resourceType']),
                ['website', 'youtube_channel', 'other'],
                true
            ) ||
            !in_array(
                strtolower($data['sourceOrigin']),
                ['recommended', 'promoted'],
                true
            ) ||
            !in_array(
                strtolower($data['accessType']),
                ['free', 'paid'],
                true
            ) ||
            !in_array(
                strtolower($data['certificateStatus']),
                ['available', 'unavailable'],
                true
            )
        ) {
            Response::json(422, [
                'success' => false,
                'message' => 'One or more resource fields are invalid.'
            ]);
        }

        $data['resourceType'] = strtolower($data['resourceType']);
        $data['sourceOrigin'] = strtolower($data['sourceOrigin']);
        $data['accessType'] = strtolower($data['accessType']);
        $data['certificateStatus'] = strtolower(
            $data['certificateStatus']
        );

if (
    !isset($data['resourceRank']) ||
    filter_var($data['resourceRank'], FILTER_VALIDATE_INT) === false ||
    (int) $data['resourceRank'] < 1
) {
    Response::json(422, [
        'success' => false,
        'message' => 'A valid display rank of at least 1 is required.'
    ]);
}

$data['resourceRank'] = (int) $data['resourceRank'];

        $resourceId = $this->resources->createAdminResource($data);

        Response::json(201, [
            'success' => true,
            'message' => 'Browse resource created and published successfully.',
            'resourceId' => $resourceId
        ]);
    } catch (InvalidArgumentException $e) {
        Response::json(422, [
            'success' => false,
            'message' => $e->getMessage()
        ]);
    } catch (PDOException $e) {
        error_log('ResourceController Admin Create Error: ' . $e->getMessage());

        Response::json(500, [
            'success' => false,
            'message' => 'A database error occurred while creating the resource.'
        ]);

    } catch (\Throwable $e) {
        error_log('ResourceController Admin Create Error: ' . $e->getMessage());

        Response::json(500, [
            'success' => false,
            'message' => 'An unexpected server error occurred.'
        ]);
    }
}
/**
 * PUT /api/admin/resources/{id}
 *
 * Update an existing resource from the admin dashboard.
 */
public function adminUpdate(int $resourceId): void
{
    try {
        if ($_SERVER['REQUEST_METHOD'] !== 'PUT') {
            header('Allow: PUT');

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
$this->validateCsrfToken();
        // Verify administrator access.
        $authUser = $_SESSION['auth_user'] ?? null;

        if (
            !is_array($authUser) ||
            ($authUser['verified'] ?? false) !== true ||
            !in_array('admin', $authUser['roles'] ?? [], true)
        ) {
            Response::json(403, [
                'success' => false,
                'message' => 'Administrator access is required.'
            ]);
        }

        // Read JSON request data.
        $data = json_decode(
            file_get_contents('php://input'),
            true
        );

        if (!is_array($data)) {
            Response::json(400, [
                'success' => false,
                'message' => 'Invalid request data.'
            ]);
        }

        $requiredFields = [
            'categoryId',
            'topicId',
            'title',
            'description',
            'resourceUrl',
            'resourceType',
            'sourceOrigin',
            'accessType',
            'certificateStatus'
        ];

        foreach ($requiredFields as $field) {
            if (
                !isset($data[$field]) ||
                trim((string) $data[$field]) === ''
            ) {
                Response::json(422, [
                    'success' => false,
                    'message' => "The {$field} field is required."
                ]);
            }
        }

        // Normalize submitted values.
        $data['categoryId'] = (int) $data['categoryId'];
        $data['topicId'] = (int) $data['topicId'];
        $data['title'] = trim($data['title']);
        $data['description'] = trim($data['description']);
        $data['resourceUrl'] = trim($data['resourceUrl']);
        $resourceUrlScheme = strtolower(
    (string) parse_url($data['resourceUrl'], PHP_URL_SCHEME)
);

        $data['resourceType'] = strtolower($data['resourceType']);
        $data['sourceOrigin'] = strtolower($data['sourceOrigin']);
        $data['accessType'] = strtolower($data['accessType']);
        $data['certificateStatus'] = strtolower(
            $data['certificateStatus']
        );

        // Validate submitted values.
        if (
            $data['categoryId'] < 1 ||
            $data['topicId'] < 1 ||
            (
    !filter_var($data['resourceUrl'], FILTER_VALIDATE_URL) ||
    !in_array($resourceUrlScheme, ['http', 'https'], true)
) ||
            !in_array(
                $data['resourceType'],
                ['website', 'youtube_channel', 'other'],
                true
            ) ||
            !in_array(
                $data['sourceOrigin'],
                ['recommended', 'promoted'],
                true
            ) ||
            !in_array(
                $data['accessType'],
                ['free', 'paid'],
                true
            ) ||
            !in_array(
                $data['certificateStatus'],
                ['available', 'unavailable'],
                true
            )
        ) {
            Response::json(422, [
                'success' => false,
                'message' => 'One or more resource fields are invalid.'
            ]);
        }

if (
    !isset($data['resourceRank']) ||
    filter_var($data['resourceRank'], FILTER_VALIDATE_INT) === false ||
    (int) $data['resourceRank'] < 1
) {
    Response::json(422, [
        'success' => false,
        'message' => 'A valid display rank of at least 1 is required.'
    ]);
}

$data['resourceRank'] = (int) $data['resourceRank'];

        // Update the database record.
        $updated = $this->resources->updateAdminResource(
            $resourceId,
            $data
        );

        if (!$updated) {
            Response::json(404, [
                'success' => false,
                'message' => 'Resource not found.'
            ]);
        }

        Response::json(200, [
            'success' => true,
            'message' => 'Browse resource updated successfully.'
        ]);
    } catch (InvalidArgumentException $e) {
        Response::json(422, [
            'success' => false,
            'message' => $e->getMessage()
        ]);
    } catch (PDOException $e) {
        error_log('ResourceController Admin Update Error: ' . $e->getMessage());

        Response::json(500, [
            'success' => false,
            'message' => 'A database error occurred while updating the resource.'
        ]);

    } catch (\Throwable $e) {
        error_log('ResourceController Admin Update Error: ' . $e->getMessage());

        Response::json(500, [
            'success' => false,
            'message' => 'An unexpected server error occurred.'
        ]);
    }
}
/**
 * PATCH /api/admin/resources/{id}/status
 *
 * Change a resource's publication status.
 */
public function adminUpdateStatus(int $resourceId): void
{
    try {
        if ($_SERVER['REQUEST_METHOD'] !== 'PATCH') {
            header('Allow: PATCH');

            Response::json(405, [
                'success' => false,
                'message' => 'Method not allowed.'
            ]);
            return;
        }

        if ($resourceId <= 0) {
            Response::json(400, [
                'success' => false,
                'message' => 'Invalid resource ID.'
            ]);
            return;
        }
$this->validateCsrfToken();
        // Verify administrator access.
        $authUser = $_SESSION['auth_user'] ?? null;

        if (
            !is_array($authUser) ||
            ($authUser['verified'] ?? false) !== true ||
            !in_array('admin', $authUser['roles'] ?? [], true)
        ) {
            Response::json(403, [
                'success' => false,
                'message' => 'Administrator access is required.'
            ]);
            return;
        }

        // Read JSON request data.
        $data = json_decode(
            file_get_contents('php://input'),
            true
        );

        if (
            !is_array($data) ||
            !isset($data['status']) ||
            !is_string($data['status'])
        ) {
            Response::json(400, [
                'success' => false,
                'message' => 'A valid resource status is required.'
            ]);
            return;
        }

        $status = strtolower(trim($data['status']));

        if (!in_array(
            $status,
            ['published', 'archived', 'rejected', 'pending'],
            true
        )) {
            Response::json(422, [
                'success' => false,
                'message' => 'Invalid resource status.'
            ]);
            return;
        }

        $updated = $this->resources->updateAdminResourceStatus(
            $resourceId,
            $status
        );

        if (!$updated) {
            Response::json(404, [
                'success' => false,
                'message' => 'Resource not found or status unchanged.'
            ]);
            return;
        }

        Response::json(200, [
            'success' => true,
            'message' => 'Browse Box status updated successfully.',
            'status' => $status
        ]);

    } catch (PDOException $e) {
        error_log(
            'ResourceController Admin Status Error: '
            . $e->getMessage()
        );

        Response::json(500, [
            'success' => false,
            'message' => 'A database error occurred while updating resource status.'
        ]);

    } catch (\Throwable $e) {
        error_log(
            'ResourceController Admin Status Error: '
            . $e->getMessage()
        );

        Response::json(500, [
            'success' => false,
            'message' => 'An unexpected server error occurred.'
        ]);
    }
}
/**
 * PUT /api/admin/resources/reorder
 *
 * Persist the display order of admin resources.
 */
public function adminReorder(): void
{
    try {
        if ($_SERVER['REQUEST_METHOD'] !== 'PUT') {
            header('Allow: PUT');

            Response::json(405, [
                'success' => false,
                'message' => 'Method not allowed.'
            ]);
            return;
        }

        // Verify administrator access.
        $authUser = $_SESSION['auth_user'] ?? null;

        if (
            !is_array($authUser) ||
            ($authUser['verified'] ?? false) !== true ||
            !in_array('admin', $authUser['roles'] ?? [], true)
        ) {
            Response::json(403, [
                'success' => false,
                'message' => 'Administrator access is required.'
            ]);
            return;
        }

        // Validate CSRF token.
        $this->validateCsrfToken();

        // Read JSON request data.
        $data = json_decode(
            file_get_contents('php://input'),
            true
        );

        if (
            !is_array($data) ||
            !isset($data['resourceIds']) ||
            !is_array($data['resourceIds'])
        ) {
            Response::json(400, [
                'success' => false,
                'message' => 'A valid resource order is required.'
            ]);
            return;
        }

        $this->resources->reorderAdminResources(
            $data['resourceIds']
        );

        Response::json(200, [
            'success' => true,
            'message' => 'Resource order saved successfully.'
        ]);

    } catch (InvalidArgumentException $e) {
        Response::json(422, [
            'success' => false,
            'message' => $e->getMessage()
        ]);

    } catch (PDOException $e) {
        error_log(
            'ResourceController Admin Reorder Error: '
            . $e->getMessage()
        );

        Response::json(500, [
            'success' => false,
            'message' => 'A database error occurred while reordering resources.'
        ]);

    } catch (\Throwable $e) {
        error_log(
            'ResourceController Admin Reorder Error: '
            . $e->getMessage()
        );

        Response::json(500, [
            'success' => false,
            'message' => 'An unexpected server error occurred.'
        ]);
    }
}
}