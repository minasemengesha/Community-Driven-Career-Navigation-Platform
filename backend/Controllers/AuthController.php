<?php
declare(strict_types=1);

namespace Controllers;

use Core\Response;
use Models\UserModel;
use Services\OtpService;
use Throwable;

class AuthController
{
    public function __construct(private UserModel $users)
    {
    }

    public function login(): never
    {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            Response::json(405, ['message' => 'Method not allowed.']);
        }

        $identifier = trim((string)($_POST['username'] ?? $_POST['email'] ?? ''));
        $password = (string)($_POST['password'] ?? '');
        $remember = !empty($_POST['remember']);

        if ($identifier === '' || $password === '') {
            Response::json(400, ['message' => 'Please enter your username or email and password.']);
        }

        try {
            $user = $this->users->findByIdentifier($identifier);

            if (!$user || !password_verify($password, (string)$user['password_hash'])) {
                Response::json(401, ['message' => 'Invalid credentials.']);
            }

            if (isset($user['is_active']) && !(bool)$user['is_active']) {
                Response::json(403, ['message' => 'This account is inactive.']);
            }

            $role = OtpService::normalizeRole((string)($user['role'] ?? 'registered_user'));
            $email = (string)$user['email'];
            $name = (string)($user['name'] ?? '');

            if (OtpService::isStaffRole($role)) {
                if (!filter_var($identifier, FILTER_VALIDATE_EMAIL)) {
                    Response::json(401, ['message' => 'Staff accounts must sign in using their registered email address.']);
                }

                $otpCode = OtpService::generateCode();
                unset($_SESSION['auth_user']);
                $_SESSION['pending_otp'] = [
                    'user_id' => (int)$user['id'],
                    'email' => $email,
                    'name' => $name,
                    'role' => $role,
                    'otp_hash' => password_hash($otpCode, PASSWORD_DEFAULT),
                    'expires_at' => time() + 600,
                    'attempts' => 0,
                    'remember' => $remember,
                ];

                if (!OtpService::sendEmail($email, $otpCode, $role)) {
                    Response::json(500, ['message' => 'Unable to send the verification code email.']);
                }

                Response::json(200, [
                    'message' => 'A 6-digit verification code has been sent to your email.',
                    'role' => $role,
                    'email' => $email,
                    'name' => $name,
                    'requiresOtp' => true,
                ]);
            }

            session_regenerate_id(true);
            $_SESSION['auth_user'] = [
                'id' => (int)$user['id'],
                'email' => $email,
                'username' => (string)($user['username'] ?? ''),
                'name' => $name,
                'role' => $role,
                'verified' => true,
            ];

            $askPromoterPrompt = ($role === 'registered_user' || $role === '');
            $redirectUrl = $role === 'promoter'
                ? '../promotions/promotion-center.html'
                : '../../index.html';

            Response::json(200, [
                'message' => 'Login successful.',
                'role' => $role !== '' ? $role : 'registered_user',
                'requiresOtp' => false,
                'askPromoterPrompt' => $askPromoterPrompt,
                'redirectUrl' => $redirectUrl,
            ]);
        } catch (Throwable $e) {
            error_log('Login error: ' . $e->getMessage());
            Response::json(500, ['message' => 'An error occurred while processing your login.']);
        }
    }

    public function verifyOtp(): never
    {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            Response::json(405, ['message' => 'Method not allowed.']);
        }

        $submittedOtp = trim((string)($_POST['otp'] ?? ''));

        if (!preg_match('/^\d{6}$/', $submittedOtp)) {
            Response::json(400, ['message' => 'Enter a valid 6-digit verification code.']);
        }

        $pending = $_SESSION['pending_otp'] ?? null;
        if (!is_array($pending)) {
            Response::json(400, ['message' => 'No active verification request found. Please log in again.']);
        }

        if (time() > (int)$pending['expires_at']) {
            unset($_SESSION['pending_otp']);
            Response::json(401, ['message' => 'Verification code has expired. Please log in again.']);
        }

        if ((int)$pending['attempts'] >= 5) {
            unset($_SESSION['pending_otp']);
            Response::json(429, ['message' => 'Too many invalid attempts. Please log in again.']);
        }

        if (!password_verify($submittedOtp, (string)$pending['otp_hash'])) {
            $_SESSION['pending_otp']['attempts'] = (int)$pending['attempts'] + 1;
            Response::json(401, ['message' => 'Invalid verification code.']);
        }

        $role = OtpService::normalizeRole((string)$pending['role']);

        session_regenerate_id(true);
        $_SESSION['auth_user'] = [
            'id' => (int)$pending['user_id'],
            'email' => (string)$pending['email'],
            'name' => (string)$pending['name'],
            'role' => $role,
            'verified' => true,
        ];
        unset($_SESSION['pending_otp']);

        Response::json(200, [
            'message' => 'Verification successful.',
            'role' => $role,
            'email' => (string)$_SESSION['auth_user']['email'],
            'name' => (string)$_SESSION['auth_user']['name'],
        ]);
    }
}