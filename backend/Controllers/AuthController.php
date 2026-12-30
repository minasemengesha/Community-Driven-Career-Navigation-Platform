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

    /**
     * Select the user's primary role for redirects and compatibility.
     * All assigned roles are still preserved in the session.
     */
    private function getPrimaryRole(array $roles): string
    {
        $priority = [
            'owner',
            'admin',
            'customer_support_agent',
            'promoter',
            'registered_user',
            'guest_user',
        ];

        foreach ($priority as $role) {
            if (in_array($role, $roles, true)) {
                return $role;
            }
        }

        return 'registered_user';
    }
// Handles user login, checks account details, and starts the correct session.
    public function login(): never
    {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            Response::json(405, ['message' => 'Method not allowed.']);
        }

        $identifier = trim(
            (string)($_POST['username'] ?? $_POST['email'] ?? '')
        );

        $password = (string)($_POST['password'] ?? '');

        if ($identifier === '' || $password === '') {
            Response::json(400, [
                'message' => 'Please enter your username or email and password.'
            ]);
        }

        try {
            $user = $this->users->findByIdentifier($identifier);

            if (
                !$user ||
                !password_verify($password, (string)$user['passwordHash'])
            ) {
                Response::json(401, [
                    'message' => 'Invalid credentials.'
                ]);
            }

            if (!(bool)$user['isActive']) {
                Response::json(403, [
                    'message' => 'This account is inactive.'
                ]);
            }

            // Normalize and collect all assigned roles.
            $roles = array_values(array_unique(array_filter(
                array_map(
                    static fn($role) => OtpService::normalizeRole((string)$role),
                    $user['roles'] ?? []
                )
            )));

            if (empty($roles)) {
                Response::json(403, [
                    'message' => 'Your account has no active role assigned. Please contact the system administrator.'
                    ]);
            }

            $primaryRole = $this->getPrimaryRole($roles);

            // Check whether the user has at least one staff role.
            $requiresOtp = false;

            foreach ($roles as $role) {
                if (OtpService::isStaffRole($role)) {
                    $requiresOtp = true;
                    break;
                }
            }

            $userId = (int)$user['userId'];
            $email = (string)$user['email'];
            $name = (string)($user['name'] ?? '');

            // Staff accounts require email OTP verification.
            if ($requiresOtp) {
                if (!filter_var($identifier, FILTER_VALIDATE_EMAIL)) {
                    Response::json(401, [
                        'message' => 'Staff accounts must sign in using their registered email address.'
                    ]);
                }

                $otpCode = OtpService::generateCode();

                unset($_SESSION['auth_user']);

                $_SESSION['pending_otp'] = [
                    'user_id' => $userId,
                    'email' => $email,
                    'name' => $name,
                    'role' => $primaryRole,
                    'roles' => $roles,
                    'otp_hash' => password_hash($otpCode, PASSWORD_DEFAULT),
                    'expires_at' => time() + 600,
                    'attempts' => 0,
                ];

                if (!OtpService::sendEmail($email, $otpCode, $primaryRole)) {
                    unset($_SESSION['pending_otp']);

                    Response::json(500, [
                        'message' => 'Unable to send the verification code email.'
                    ]);
                }

                Response::json(200, [
                    'message' => 'A 6-digit verification code has been sent to your email.',
                    'role' => $primaryRole,
                    'roles' => $roles,
                    'email' => $email,
                    'name' => $name,
                    'requiresOtp' => true,
                ]);
            }

        // Regular users can log in without OTP.
            session_regenerate_id(true);

$_SESSION['auth_user'] = [
    'id' => $userId,
    'userId' => $userId,
    'email' => $email,
    'username' => (string)($user['username'] ?? ''),
    'name' => $name,
    'role' => $primaryRole,
    'roles' => $roles,
    'verified' => true,
];

            $redirectUrl = in_array('promoter', $roles, true)
                ? '../promotions/promotion-center.html'
                : '../../index.html';

            Response::json(200, [
                'message' => 'Login successful.',
                'role' => $primaryRole,
                'roles' => $roles,
                'requiresOtp' => false,
                'redirectUrl' => $redirectUrl,
            ]);

        } catch (Throwable $e) {
            error_log('Login error: ' . $e->getMessage());

            Response::json(500, [
                'message' => 'An error occurred while processing your login.'
            ]);
        }
    }
    /**
     * Register a new public user account.
     */
// Validates registration details and sends an email verification code.
public function register(): never
{
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        Response::json(405, [
            'message' => 'Method not allowed.'
        ]);
    }

    $name = trim((string)($_POST['full_name'] ?? ''));
    $email = trim((string)($_POST['email'] ?? ''));
    $username = trim((string)($_POST['username'] ?? ''));
    $password = (string)($_POST['password'] ?? '');
    $confirmPassword = (string)($_POST['confirm_password'] ?? '');
    $role = trim((string)($_POST['intended_role'] ?? ''));
    $termsAccepted = (string)($_POST['terms'] ?? '') === '1';

    if (
        $name === '' ||
        $email === '' ||
        $password === '' ||
        $confirmPassword === '' ||
        $role === ''
    ) {
        Response::json(400, [
            'message' => 'Please complete all required fields.'
        ]);
    }

    if (!$termsAccepted) {
        Response::json(400, [
            'message' => 'You must accept the Terms and Conditions.'
        ]);
    }

    if (mb_strlen($name) > 100) {
        Response::json(400, [
            'message' => 'Full name must not exceed 100 characters.'
        ]);
    }

    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        Response::json(400, [
            'message' => 'Please enter a valid email address.'
        ]);
    }

    if (
        $username !== '' &&
        !preg_match('/^[a-zA-Z0-9_]{3,30}$/', $username)
    ) {
        Response::json(400, [
            'message' => 'Username must contain 3-30 letters, numbers, or underscores.'
        ]);
    }

    if (strlen($password) < 8) {
        Response::json(400, [
            'message' => 'Password must contain at least 8 characters.'
        ]);
    }

    if ($password !== $confirmPassword) {
        Response::json(400, [
            'message' => 'Passwords do not match.'
        ]);
    }

    $allowedRoles = [
        'registered_user',
        'promoter'
    ];

    if (!in_array($role, $allowedRoles, true)) {
        Response::json(400, [
            'message' => 'Invalid account type selected.'
        ]);
    }

    try {
        if ($this->users->emailExists($email)) {
            Response::json(409, [
                'message' => 'This email address is already registered.'
            ]);
        }

        if (
            $username !== '' &&
            $this->users->usernameExists($username)
        ) {
            Response::json(409, [
                'message' => 'This username is already taken.'
            ]);
        }

        $otpCode = (string)random_int(100000, 999999);
        $passwordHash = password_hash($password, PASSWORD_DEFAULT);

        $_SESSION['pending_registration_otp'] = [
            'name' => $name,
            'email' => $email,
            'username' => $username !== '' ? $username : null,
            'password_hash' => $passwordHash,
            'role' => $role,
            'otp_hash' => password_hash($otpCode, PASSWORD_DEFAULT),
            'expires_at' => time() + 600,
            'attempts' => 0,
            'last_sent_at' => time(),
            'resend_count' => 0
        ];

        $otpService = new OtpService();

        if (!$otpService->sendRegistrationEmail($email, $otpCode)) {
            unset($_SESSION['pending_registration_otp']);

            Response::json(500, [
                'message' => 'Unable to send the verification email. Please try again.'
            ]);
        }

        Response::json(200, [
            'success' => true,
            'requiresOtp' => true,
            'message' => 'A six-digit verification code has been sent to your email address.'
        ]);

    } catch (Throwable $e) {
        unset($_SESSION['pending_registration_otp']);

        error_log('Registration OTP error: ' . $e->getMessage());

        Response::json(500, [
            'message' => 'Unable to start registration. Please try again.'
        ]);
    }
}


/**
 * Resend the email verification code for a pending registration.
 */
public function resendRegistrationOtp(): never
{
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        Response::json(405, [
            'message' => 'Method not allowed.'
        ]);
    }

    $pending = $_SESSION['pending_registration_otp'] ?? null;

    if (!is_array($pending)) {
        Response::json(400, [
            'message' => 'No pending registration found. Please register again.'
        ]);
    }

    if (time() > (int)$pending['expires_at']) {
        unset($_SESSION['pending_registration_otp']);

        Response::json(401, [
            'message' => 'Your registration session has expired. Please register again.'
        ]);
    }

    if ((int)$pending['attempts'] >= 5) {
        unset($_SESSION['pending_registration_otp']);

        Response::json(429, [
            'message' => 'Too many invalid attempts. Please register again.'
        ]);
    }

    $lastSentAt = (int)($pending['last_sent_at'] ?? 0);
    $remaining = 60 - (time() - $lastSentAt);

    if ($remaining > 0) {
        Response::json(429, [
            'message' => 'Please wait before requesting another code.',
            'retryAfter' => $remaining
        ]);
    }

    if ((int)($pending['resend_count'] ?? 0) >= 3) {
        Response::json(429, [
            'message' => 'You have reached the maximum number of resend requests. Please register again.'
        ]);
    }

    try {
        $otpCode = OtpService::generateCode();

        $otpService = new OtpService();

        if (!$otpService->sendRegistrationEmail(
            (string)$pending['email'],
            $otpCode
        )) {
            Response::json(500, [
                'message' => 'Unable to send a new verification email. Please try again.'
            ]);
        }

        $_SESSION['pending_registration_otp']['otp_hash'] =
            password_hash($otpCode, PASSWORD_DEFAULT);

        $_SESSION['pending_registration_otp']['expires_at'] =
            time() + 600;

        $_SESSION['pending_registration_otp']['last_sent_at'] =
            time();

        $_SESSION['pending_registration_otp']['resend_count'] =
            (int)($pending['resend_count'] ?? 0) + 1;

        Response::json(200, [
            'success' => true,
            'message' => 'A new verification code has been sent to your email address.'
        ]);

    } catch (Throwable $e) {
        error_log('Registration OTP resend error: ' . $e->getMessage());

        Response::json(500, [
            'message' => 'Unable to resend the verification code. Please try again.'
        ]);
    }
}
    
    public function verifyOtp(): never
    {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            Response::json(405, [
                'message' => 'Method not allowed.'
            ]);
        }

        $submittedOtp = trim((string)($_POST['otp'] ?? ''));

        if (!preg_match('/^\d{6}$/', $submittedOtp)) {
            Response::json(400, [
                'message' => 'Enter a valid 6-digit verification code.'
            ]);
        }

        $pending = $_SESSION['pending_otp'] ?? null;

        if (!is_array($pending)) {
            Response::json(400, [
                'message' => 'No active verification request found. Please log in again.'
            ]);
        }

        if (time() > (int)$pending['expires_at']) {
            unset($_SESSION['pending_otp']);

            Response::json(401, [
                'message' => 'Verification code has expired. Please log in again.'
            ]);
        }

        if ((int)$pending['attempts'] >= 5) {
            unset($_SESSION['pending_otp']);

            Response::json(429, [
                'message' => 'Too many invalid attempts. Please log in again.'
            ]);
        }

        if (!password_verify(
            $submittedOtp,
            (string)$pending['otp_hash']
        )) {
            $_SESSION['pending_otp']['attempts'] =
                (int)$pending['attempts'] + 1;

            Response::json(401, [
                'message' => 'Invalid verification code.'
            ]);
        }

        $roles = $pending['roles'] ?? [
            $pending['role'] ?? 'registered_user'
        ];

        $roles = array_values(array_unique(array_filter(
            array_map(
                static fn($role) => OtpService::normalizeRole((string)$role),
                $roles
            )
        )));

        $primaryRole = $this->getPrimaryRole($roles);

        session_regenerate_id(true);

$_SESSION['auth_user'] = [
    'id' => (int)$pending['user_id'],
    'userId' => (int)$pending['user_id'],
    'email' => (string)$pending['email'],
    'name' => (string)$pending['name'],
    'role' => $primaryRole,
    'roles' => $roles,
    'verified' => true,
];

        unset($_SESSION['pending_otp']);

        Response::json(200, [
            'message' => 'Verification successful.',
            'role' => $primaryRole,
            'roles' => $roles,
            'email' => (string)$_SESSION['auth_user']['email'],
            'name' => (string)$_SESSION['auth_user']['name'],
        ]);
    }

// Verifies the registration code and creates the new user account.
public function verifyRegistrationOtp(): never
{
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        Response::json(405, [
            'message' => 'Method not allowed.'
        ]);
    }

    $submittedOtp = trim((string)($_POST['otp'] ?? ''));

    if (!preg_match('/^\d{6}$/', $submittedOtp)) {
        Response::json(400, [
            'message' => 'Enter a valid 6-digit verification code.'
        ]);
    }

    $pending = $_SESSION['pending_registration_otp'] ?? null;

    if (!is_array($pending)) {
        Response::json(400, [
            'message' => 'No pending registration found. Please register again.'
        ]);
    }

    if (time() > (int)$pending['expires_at']) {
        unset($_SESSION['pending_registration_otp']);

        Response::json(401, [
            'message' => 'Verification code has expired. Please register again.'
        ]);
    }

    if ((int)$pending['attempts'] >= 5) {
        unset($_SESSION['pending_registration_otp']);

        Response::json(429, [
            'message' => 'Too many invalid attempts. Please register again.'
        ]);
    }

    if (!password_verify(
        $submittedOtp,
        (string)$pending['otp_hash']
    )) {
        $_SESSION['pending_registration_otp']['attempts'] =
            (int)$pending['attempts'] + 1;

        Response::json(401, [
            'message' => 'Invalid verification code.'
        ]);
    }

    try {
        // Recheck uniqueness before creating the account.
        if ($this->users->emailExists((string)$pending['email'])) {
            unset($_SESSION['pending_registration_otp']);

            Response::json(409, [
                'message' => 'This email address is already registered.'
            ]);
        }

        if (
            !empty($pending['username']) &&
            $this->users->usernameExists((string)$pending['username'])
        ) {
            unset($_SESSION['pending_registration_otp']);

            Response::json(409, [
                'message' => 'This username is already taken.'
            ]);
        }

        $userId = $this->users->createRegisteredUser(
            (string)$pending['name'],
            (string)$pending['email'],
            $pending['username'] ?? null,
            (string)$pending['password_hash'],
            (string)$pending['role']
        );

        unset($_SESSION['pending_registration_otp']);

        Response::json(201, [
            'success' => true,
            'message' => 'Your email has been verified and your account has been created successfully.',
            'userId' => $userId,
            'role' => (string)$pending['role']
        ]);

    } catch (Throwable $e) {
        error_log('Registration verification error: ' . $e->getMessage());

        Response::json(500, [
            'message' => 'Unable to complete registration. Please try again.'
        ]);
    }
}

/**
 * Request a password recovery OTP.
 */
public function forgotPassword(): never
{
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        Response::json(405, ['message' => 'Method not allowed.']);
    }

    
$email = trim((string)($_POST['email'] ?? ''));

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    Response::json(400, [
        'message' => 'Please enter a valid email address.'
    ]);
}

// Allow only one recovery request per session every 60 seconds.
$lastRequest = (int)($_SESSION['recovery_last_sent_at'] ?? 0);

if ($lastRequest > 0 && (time() - $lastRequest) < 60) {
    Response::json(429, [
        'message' => 'Please wait 60 seconds before requesting another code.'
    ]);
}

// Invalidate any previous recovery request.
unset($_SESSION['password_recovery']);

// Record the new request time.
$_SESSION['recovery_last_sent_at'] = time();

    try {
        $user = $this->users->findActiveUserByEmail($email);

        // Do not reveal whether an email is registered.
        $genericMessage = 'If an account exists for this email, a verification code has been sent.';

        if (!$user) {
            Response::json(200, ['message' => $genericMessage]);
        }

        $otpCode = OtpService::generateCode();

        $_SESSION['password_recovery'] = [
            'user_id' => (int)$user['userId'],
            'email' => (string)$user['email'],
            'otp_hash' => password_hash($otpCode, PASSWORD_DEFAULT),
            'expires_at' => time() + 600,
            'attempts' => 0,
            'verified' => false,
        ];

        if (!OtpService::sendRecoveryEmail(
            (string)$user['email'],
            $otpCode
        )) {
            unset($_SESSION['password_recovery']);
            error_log('Password recovery email could not be sent.');
        }

        Response::json(200, ['message' => $genericMessage]);

    } catch (Throwable $e) {
        error_log('Forgot password error: ' . $e->getMessage());

        Response::json(500, [
            'message' => 'Unable to process your request. Please try again.'
        ]);
    }
}

/**
 * Verify the password recovery OTP.
 */
public function verifyRecoveryOtp(): never
{
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        Response::json(405, ['message' => 'Method not allowed.']);
    }

    $email = trim((string)($_POST['email'] ?? ''));
    $otp = trim((string)($_POST['otp'] ?? ''));

    if (!filter_var($email, FILTER_VALIDATE_EMAIL) ||
        !preg_match('/^\d{6}$/', $otp)) {
        Response::json(400, [
            'message' => 'Enter your registered email and a valid 6-digit code.'
        ]);
    }

    $recovery = $_SESSION['password_recovery'] ?? null;

    if (!is_array($recovery) ||
        strtolower($email) !== strtolower((string)$recovery['email'])) {
        Response::json(400, [
            'message' => 'No matching recovery request found. Please try again.'
        ]);
    }

    if (time() > (int)$recovery['expires_at']) {
        unset($_SESSION['password_recovery']);

        Response::json(401, [
            'message' => 'Verification code expired. Please request a new one.'
        ]);
    }

    if ((int)$recovery['attempts'] >= 5) {
        unset($_SESSION['password_recovery']);

        Response::json(429, [
            'message' => 'Too many invalid attempts. Please request a new code.'
        ]);
    }

    if (!password_verify($otp, (string)$recovery['otp_hash'])) {
        $_SESSION['password_recovery']['attempts'] =
            (int)$recovery['attempts'] + 1;

        Response::json(401, [
            'message' => 'Invalid verification code.'
        ]);
    }

    // Mark the recovery request as verified.
    $_SESSION['password_recovery']['verified'] = true;
    $_SESSION['password_recovery']['reset_expires_at'] = time() + 600;

    // Regenerate session ID after successful verification.
    session_regenerate_id(true);

    Response::json(200, [
        'message' => 'Email verified successfully. You can now reset your password.'
    ]);
}

/**
 * Save the new password after successful OTP verification.
 */
public function resetPassword(): never
{
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        Response::json(405, ['message' => 'Method not allowed.']);
    }

    $password = (string)($_POST['password'] ?? '');
    $confirmPassword = (string)($_POST['confirm_password'] ?? '');

    if (strlen($password) < 8) {
        Response::json(400, [
            'message' => 'Password must contain at least 8 characters.'
        ]);
    }

    if ($password !== $confirmPassword) {
        Response::json(400, [
            'message' => 'Passwords do not match.'
        ]);
    }

    $recovery = $_SESSION['password_recovery'] ?? null;

    if (
        !is_array($recovery) ||
        empty($recovery['verified']) ||
        time() > (int)($recovery['reset_expires_at'] ?? 0)
    ) {
        unset($_SESSION['password_recovery']);

        Response::json(401, [
            'message' => 'Your recovery verification has expired. Please start again.'
        ]);
    }

    try {
        $passwordHash = password_hash($password, PASSWORD_DEFAULT);

        $updated = $this->users->updatePasswordById(
            (int)$recovery['user_id'],
            $passwordHash
        );

        if (!$updated) {
            Response::json(500, [
                'message' => 'Unable to update your password. Please try again.'
            ]);
        }

        // Recovery code must not be reused.
        unset($_SESSION['password_recovery']);

        // Remove any pending staff login verification in this session.
        unset($_SESSION['pending_otp']);

        Response::json(200, [
            'message' => 'Your password has been reset successfully. Please log in.'
        ]);

    } catch (Throwable $e) {
        error_log('Password reset error: ' . $e->getMessage());

        Response::json(500, [
            'message' => 'Unable to reset your password. Please try again.'
        ]);
    }
}
public function logout(): never
{
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        Response::json(405, [
            'success' => false,
            'message' => 'Method not allowed.'
        ]);
    }

    $_SESSION = [];

    if (ini_get('session.use_cookies')) {
        $params = session_get_cookie_params();

        setcookie(session_name(), '', [
            'expires' => time() - 42000,
            'path' => $params['path'],
            'domain' => $params['domain'],
            'secure' => $params['secure'],
            'httponly' => $params['httponly'],
            'samesite' => $params['samesite'] ?? 'Lax'
        ]);
    }

    session_destroy();

    Response::json(200, [
        'success' => true,
        'message' => 'You have been logged out successfully.'
    ]);
}
}