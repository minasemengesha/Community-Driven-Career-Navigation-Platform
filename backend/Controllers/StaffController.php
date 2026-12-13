<?php
declare(strict_types=1);

namespace Controllers;

use Core\Response;
use Models\UserModel;
use PDOException;
use Services\OtpService;

class StaffController
{
    public function __construct(private UserModel $users)
    {
    }

    private function requireOwner(): void
    {
        $authUser = $_SESSION['auth_user'] ?? null;

        if (
            !is_array($authUser) ||
            ($authUser['verified'] ?? false) !== true ||
            OtpService::normalizeRole((string)($authUser['role'] ?? '')) !== 'owner'
        ) {
            Response::json(403, [
                'message' => 'Access denied. Owner authentication is required.'
            ]);
        }
    }

    private function verifyCsrfToken(): void
    {
        $sessionToken = $_SESSION['csrf_token'] ?? '';
        $requestToken = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';

        if (
            !is_string($sessionToken) ||
            $sessionToken === '' ||
            !is_string($requestToken) ||
            $requestToken === '' ||
            !hash_equals($sessionToken, $requestToken)
        ) {
            Response::json(403, [
                'message' => 'Invalid or missing security token. Refresh the page and try again.'
            ]);
        }
    }

    public function create(): void
    {
        $this->requireOwner();
        $this->verifyCsrfToken();

        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            Response::json(405, ['message' => 'Method not allowed.']);
        }

        $name = trim((string)($_POST['name'] ?? ''));
        $email = trim((string)($_POST['email'] ?? ''));
        $password = (string)($_POST['password'] ?? '');
        $role = strtolower(trim((string)($_POST['role'] ?? '')));

        if ($name === '' || mb_strlen($name) > 150) {
            Response::json(422, ['message' => 'Enter a valid staff name.']);
        }

        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            Response::json(422, ['message' => 'Enter a valid email address.']);
        }

        if (strlen($password) < 12) {
            Response::json(422, [
                'message' => 'The temporary password must contain at least 12 characters.'
            ]);
        }

        if (!in_array($role, ['admin', 'customer_support_agent'], true)) {
            Response::json(422, ['message' => 'Select a valid staff role.']);
        }

        $passwordHash = password_hash($password, PASSWORD_DEFAULT);

        try {
            $staffId = $this->users->createStaffAccount(
                $name,
                $email,
                $passwordHash,
                $role
            );
        } catch (PDOException $exception) {
            if ($exception->getCode() === '23000') {
                Response::json(409, [
                    'message' => 'An account with this email address already exists.'
                ]);
            }

            Response::json(500, [
                'message' => 'Unable to create the staff account.'
            ]);
        }

        Response::json(201, [
            'message' => 'Staff account created successfully.',
            'staff' => [
                'id' => $staffId,
                'name' => $name,
                'email' => $email,
                'role' => $role,
                'is_active' => true
            ]
        ]);
    }

    public function index(): void
    {
        $this->requireOwner();

        if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
            Response::json(405, ['message' => 'Method not allowed.']);
        }

        if (empty($_SESSION['csrf_token'])) {
            $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
        }

        $staff = $this->users->getStaffAccounts();

        Response::json(200, [
            'staff' => $staff,
            'csrf_token' => $_SESSION['csrf_token']
        ]);
    }
}