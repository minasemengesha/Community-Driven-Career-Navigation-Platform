<?php

declare(strict_types=1);

namespace Controllers;

use Models\VoteModel;
use PDO;
use Core\Response;

class VoteController
{
    public function __construct(
        private VoteModel $votes,
        private PDO $pdo
    ) {
    }

   // Handles vote requests from registered users and guests.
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

        $resourceId = filter_var(
            $data['resourceId'] ?? null,
            FILTER_VALIDATE_INT
        );

        if (!$resourceId || $resourceId <= 0) {
            Response::json(400, [
                'success' => false,
                'message' => 'Invalid resource ID.'
            ]);
        }

        $userId = null;
        $guestId = null;

        $sessionUser = $_SESSION['auth_user'] ?? null;

        // Identify a logged-in user.
        if (is_array($sessionUser) && !empty($sessionUser['id'])) {

            $userId = (int) $sessionUser['id'];

            if ($userId <= 0) {
                Response::json(401, [
                    'success' => false,
                    'message' => 'Invalid user session.'
                ]);
            }

        } else {

            // Identify a guest using their browser token.
            $token = $data['guestToken'] ?? '';

            if (
                !is_string($token) ||
                !preg_match('/^[a-f0-9]{32}$/', $token)
            ) {
                Response::json(401, [
                    'success' => false,
                    'message' => 'A valid guest identity is required.'
                ]);
            }

            $identifierHash = hash('sha256', $token);

            try {
                $query = $this->pdo->prepare(
                    "INSERT INTO guestidentifiers
                        (identifierHash)
                     VALUES
                        (:identifierHash)
                     ON DUPLICATE KEY UPDATE
                        lastSeenAt = CURRENT_TIMESTAMP"
                );

                $query->execute([
                    ':identifierHash' => $identifierHash
                ]);

                $findGuest = $this->pdo->prepare(
                    "SELECT guestId
                     FROM guestidentifiers
                     WHERE identifierHash = :identifierHash"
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

            } catch (\Throwable $e) {

                error_log('VoteController Error: ' . $e->getMessage());

                Response::json(500, [
                    'success' => false,
                    'message' => 'Could not identify guest.'
                ]);
            }
        }

        // Record the vote.
        $result = $this->votes->castVote(
            (int) $resourceId,
            $userId,
            $guestId
        );

        if (!$result['success']) {
            Response::json(409, $result);
        }

        // Determine whether the account qualifies for points.
        $roles = $sessionUser['roles'] ?? [];
// Checks whether the logged-in user is eligible to receive voting points.
        $isRegisteredUser = (
            $userId !== null &&
            is_array($roles) &&
            in_array('registered_user', $roles, true)
        );

        // Staff-only accounts should not receive voting points.
        // The vote itself is still recorded.
        if (!$isRegisteredUser && $userId !== null) {
            $result['pointsAwarded'] = 0;
        }

        Response::json(200, $result);
    }
}
