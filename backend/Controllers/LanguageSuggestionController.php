<?php

declare(strict_types=1);

namespace Controllers;

use Core\Response;
use Models\LanguageSuggestionModel;
use PDO;

class LanguageSuggestionController
{
    public function __construct(
        private LanguageSuggestionModel $suggestions,
        private PDO $pdo
    ) {
    }

    /**
     * GET /api/language-suggestions
     */
    public function index(): void
    {
        if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
            header('Allow: GET');

            Response::json(405, [
                'success' => false,
                'message' => 'Method not allowed.'
            ]);
        }

        $identity = $this->resolveIdentity([], false);

        $suggestions = $this->suggestions->getPendingSuggestions(
            $identity['userId'],
            $identity['guestId']
        );

        Response::json(200, [
            'success' => true,
            'suggestions' => array_map(
                static function (array $item): array {
                    return [
                        'id' => (int) $item['suggestionId'],
                        'title' => $item['languageName'],
                        'description' => $item['description'],
                        'votes' => (int) $item['voteCount'],
                        'hasVoted' => (bool) $item['hasVoted']
                    ];
                },
                $suggestions
            )
        ]);
    }

    /**
     * POST /api/language-suggestions
     */
    public function store(): void
    {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            header('Allow: POST');

            Response::json(405, [
                'success' => false,
                'message' => 'Method not allowed.'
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

        $languageName = $data['languageName'] ?? '';

        if (!is_string($languageName)) {
            Response::json(400, [
                'success' => false,
                'message' => 'Enter a valid language name.'
            ]);
        }

        $languageName = preg_replace(
            '/\s+/u',
            ' ',
            trim($languageName)
        );

        $nameLength = function_exists('mb_strlen')
            ? mb_strlen($languageName, 'UTF-8')
            : strlen($languageName);

        if ($nameLength < 1 || $nameLength > 100) {
            Response::json(400, [
                'success' => false,
                'message' => 'Language name must be between 1 and 100 characters.'
            ]);
        }

        $identity = $this->resolveIdentity($data, false);

        $result = $this->suggestions->createSuggestion(
            $languageName,
            $identity['userId'],
            $identity['guestId']
        );

        if (!$result['success']) {
            Response::json(409, $result);
        }

        Response::json(201, $result);
    }

    /**
     * POST /api/language-suggestions/{id}/vote
     */
    public function vote(int $suggestionId): void
    {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            header('Allow: POST');

            Response::json(405, [
                'success' => false,
                'message' => 'Method not allowed.'
            ]);
        }

        if ($suggestionId <= 0) {
            Response::json(400, [
                'success' => false,
                'message' => 'Invalid suggestion ID.'
            ]);
        }

        $data = json_decode(
            file_get_contents('php://input'),
            true
        );

        if (!is_array($data)) {
            $data = [];
        }

        $identity = $this->resolveIdentity($data, true);

        $result = $this->suggestions->castVote(
            $suggestionId,
            $identity['userId'],
            $identity['guestId']
        );

        if (!$result['success']) {
            Response::json(409, $result);
        }

        Response::json(200, $result);
    }

    /**
     * Resolve the current registered user or guest identity.
     * Never accept a user ID supplied by the browser.
     */
    private function resolveIdentity(
        array $data,
        bool $requireGuestToken
    ): array {
        $sessionUser = $_SESSION['auth_user'] ?? null;

        if (is_array($sessionUser)) {
            $sessionId = $sessionUser['id']
                ?? $sessionUser['userId']
                ?? null;

            if (is_numeric($sessionId) && (int) $sessionId > 0) {
                return [
                    'userId' => (int) $sessionId,
                    'guestId' => null
                ];
            }
        }

        $token = $data['guestToken']
            ?? ($_SERVER['HTTP_X_GUEST_TOKEN'] ?? '');

        if (
            !is_string($token) ||
            !preg_match('/^[a-f0-9]{32}$/', $token)
        ) {
            if ($requireGuestToken) {
                Response::json(401, [
                    'success' => false,
                    'message' => 'A valid guest identity is required.'
                ]);
            }

            return [
                'userId' => null,
                'guestId' => null
            ];
        }

        try {
            $identifierHash = hash('sha256', $token);

            $insertGuest = $this->pdo->prepare(
                "INSERT INTO guestidentifiers (identifierHash)
                 VALUES (:identifierHash)
                 ON DUPLICATE KEY UPDATE
                    lastSeenAt = CURRENT_TIMESTAMP"
            );

            $insertGuest->execute([
                ':identifierHash' => $identifierHash
            ]);

            $findGuest = $this->pdo->prepare(
                "SELECT guestId
                 FROM guestidentifiers
                 WHERE identifierHash = :identifierHash
                 LIMIT 1"
            );

            $findGuest->execute([
                ':identifierHash' => $identifierHash
            ]);

            $guestId = (int) $findGuest->fetchColumn();

            if ($guestId <= 0) {
                throw new \RuntimeException(
                    'Guest identity could not be retrieved.'
                );
            }

            return [
                'userId' => null,
                'guestId' => $guestId
            ];

        } catch (\Throwable $e) {
            error_log('LanguageSuggestionController identity error: ' . $e->getMessage());

            Response::json(500, [
                'success' => false,
                'message' => 'Could not identify guest.'
            ]);
        }
    }
    
    /**
     * GET /api/admin/language-suggestions
     */
    public function adminIndex(): void
    {
        $this->requireAdmin();

        if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
            header('Allow: GET');
            Response::json(405, [
                'success' => false,
                'message' => 'Method not allowed.'
            ]);
        }

        $items = $this->suggestions->getAdminSuggestions();

        Response::json(200, [
            'success' => true,
            'suggestions' => array_map(
                static function (array $item): array {
                    return [
                        'id' => (int) $item['suggestionId'],
                        'title' => $item['languageName'],
                        'description' => $item['description'],
                        'requestedBy' => $item['suggestedByUserId'] !== null
                            ? 'Registered user'
                            : 'Guest user',
                        'votes' => (int) $item['voteCount']
                    ];
                },
                $items
            )
        ]);
    }

    /**
     * PUT /api/admin/language-suggestions/{id}/review
     */
    public function adminReview(int $suggestionId): void
    {
        $this->requireAdmin();

        if ($_SERVER['REQUEST_METHOD'] !== 'PUT') {
            header('Allow: PUT');
            Response::json(405, [
                'success' => false,
                'message' => 'Method not allowed.'
            ]);
        }

        $this->validateCsrfToken();

        $data = json_decode(file_get_contents('php://input'), true);

        $decision = is_array($data)
            ? ($data['decision'] ?? '')
            : '';

        if (!in_array($decision, ['approved', 'rejected'], true)) {
            Response::json(422, [
                'success' => false,
                'message' => 'Choose a valid review decision.'
            ]);
        }

        $result = $this->suggestions->reviewSuggestion(
            $suggestionId,
            $decision
        );

        Response::json(
            $result['success'] ? 200 : 409,
            $result
        );
    }

    /**
     * GET /api/admin/languages
     */
    public function adminLanguages(): void
    {
        $this->requireAdmin();

        if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
            header('Allow: GET');
            Response::json(405, [
                'success' => false,
                'message' => 'Method not allowed.'
            ]);
        }

        Response::json(200, [
            'success' => true,
            'languages' => $this->suggestions->getDirectoryLanguages()
        ]);
    }

    /**
     * POST /api/admin/languages
     */
    public function adminCreateLanguage(): void
    {
        $this->requireAdmin();

        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            header('Allow: POST');
            Response::json(405, [
                'success' => false,
                'message' => 'Method not allowed.'
            ]);
        }

        $this->validateCsrfToken();

        $data = json_decode(file_get_contents('php://input'), true);
        $name = is_array($data) ? ($data['languageName'] ?? '') : '';

        if (!is_string($name)) {
            Response::json(422, [
                'success' => false,
                'message' => 'Enter a valid language name.'
            ]);
        }

        $name = preg_replace('/\s+/u', ' ', trim($name));

        $length = function_exists('mb_strlen')
            ? mb_strlen($name, 'UTF-8')
            : strlen($name);

        if ($length < 1 || $length > 120) {
            Response::json(422, [
                'success' => false,
                'message' => 'Language name must be between 1 and 120 characters.'
            ]);
        }

        $result = $this->suggestions->addDirectoryLanguage($name);

        Response::json(
            $result['success'] ? 201 : 409,
            $result
        );
    }

    /**
     * Require a verified administrator.
     */
    private function requireAdmin(): void
    {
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
    }

    /**
     * Validate the session CSRF token.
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

}