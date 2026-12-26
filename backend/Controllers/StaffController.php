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

    /**
     * Ensure the current user is authenticated and has the owner role.
     */
    private function requireOwner(): int
    {
        $authUser = $_SESSION['auth_user'] ?? null;

        $roles = is_array($authUser)
            ? ($authUser['roles'] ?? [$authUser['role'] ?? ''])
            : [];

        $roles = array_map(
            static fn($role) => OtpService::normalizeRole((string)$role),
            $roles
        );

        $ownerId = is_array($authUser)
            ? (int)($authUser['userId'] ?? $authUser['id'] ?? 0)
            : 0;

        if (
            !is_array($authUser) ||
            ($authUser['verified'] ?? false) !== true ||
            $ownerId <= 0 ||
            !in_array('owner', $roles, true)
        ) {
            Response::json(403, [
                'message' => 'Access denied. Owner authentication is required.'
            ]);
        }

        return $ownerId;
    }

    /**
     * Read and validate a JSON request body.
     */
    private function getJsonInput(): array
    {
        $raw = file_get_contents('php://input');

        try {
            $data = json_decode($raw ?: '', true, 512, JSON_THROW_ON_ERROR);
        } catch (\JsonException) {
            Response::json(400, [
                'message' => 'Invalid JSON request payload.'
            ]);
        }

        if (!is_array($data)) {
            Response::json(400, [
                'message' => 'Invalid JSON request payload.'
            ]);
        }

        return $data;
    }

    /**
     * Retrieve or generate the session CSRF token.
     */
    private function ensureCsrfToken(): string
    {
        if (empty($_SESSION['csrf_token']) || !is_string($_SESSION['csrf_token'])) {
            $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
        }

        return $_SESSION['csrf_token'];
    }

    /**
     * Verify the CSRF token for state-changing requests.
     */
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

    /**
     * Create an Admin or Customer Support Agent account.
     */
    public function create(): void
    {
        $this->requireOwner();

        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            Response::json(405, [
                'message' => 'Method not allowed.'
            ]);
        }

        $this->verifyCsrfToken();

        $name = trim((string)($_POST['name'] ?? ''));
        $email = trim((string)($_POST['email'] ?? ''));
        $password = (string)($_POST['password'] ?? '');
        $role = strtolower(trim((string)($_POST['role'] ?? '')));

        if ($name === '' || mb_strlen($name) > 150) {
            Response::json(422, [
                'message' => 'Enter a valid staff name.'
            ]);
        }

        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            Response::json(422, [
                'message' => 'Enter a valid email address.'
            ]);
        }

        if (strlen($password) < 12) {
            Response::json(422, [
                'message' => 'The temporary password must contain at least 12 characters.'
            ]);
        }

        if (!in_array($role, ['admin', 'customer_support_agent'], true)) {
            Response::json(422, [
                'message' => 'Select a valid staff role.'
            ]);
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

            error_log('Staff creation database error: ' . $exception->getMessage());

            Response::json(500, [
                'message' => 'Unable to create the staff account.'
            ]);

        } catch (\Throwable $exception) {
            error_log('Staff creation error: ' . $exception->getMessage());

            Response::json(500, [
                'message' => 'Unable to create the staff account.'
            ]);
        }

        Response::json(201, [
            'message' => 'Staff account created successfully.',
            'staff' => [
                'userId' => $staffId,
                'name' => $name,
                'email' => $email,
                'roles' => [$role],
                'isActive' => true
            ]
        ]);
    }

    /**
     * Retrieve staff accounts for the Owner Dashboard.
     */
    public function index(): void
    {
        $this->requireOwner();

        if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
            Response::json(405, [
                'message' => 'Method not allowed.'
            ]);
        }

        if (empty($_SESSION['csrf_token'])) {
            $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
        }

        try {
            $staff = $this->users->getStaffAccounts();

            Response::json(200, [
                'staff' => $staff,
                'csrf_token' => $_SESSION['csrf_token']
            ]);

        } catch (\Throwable $exception) {
            error_log('Staff retrieval error: ' . $exception->getMessage());

            Response::json(500, [
                'message' => 'Unable to retrieve staff accounts.'
            ]);
        }
    }

    /**
     * Reject unsupported Owner API methods only after checking authorization.
     */
    public function methodNotAllowed(): never
    {
        $this->requireOwner();

        Response::json(405, [
            'message' => 'Method not allowed.'
        ]);
    }

    /**
     * Activate or deactivate an eligible staff account (admin or customer_support_agent).
     * PUT /api/owner/staff/{userId}/status
     */
    public function updateStatus(int $targetUserId): void
    {
        $ownerId = $this->requireOwner();

        if ($_SERVER['REQUEST_METHOD'] !== 'PUT') {
            Response::json(405, [
                'message' => 'Method not allowed.'
            ]);
        }

        $this->verifyCsrfToken();

        if ($targetUserId <= 0) {
            Response::json(422, [
                'message' => 'Provide a valid staff user ID.'
            ]);
        }

        if ($targetUserId === $ownerId) {
            Response::json(403, [
                'message' => 'You cannot deactivate your own Owner account.'
            ]);
        }

        $payload = $this->getJsonInput();

        $nextIsActive = null;
        if (array_key_exists('isActive', $payload)) {
            $raw = $payload['isActive'];
            if (is_bool($raw)) {
                $nextIsActive = $raw;
            } elseif ($raw === 1 || $raw === '1' || $raw === 'true') {
                $nextIsActive = true;
            } elseif ($raw === 0 || $raw === '0' || $raw === 'false') {
                $nextIsActive = false;
            }
        } elseif (isset($payload['status']) && is_string($payload['status'])) {
            $normalized = strtolower(trim($payload['status']));
            if ($normalized === 'active') {
                $nextIsActive = true;
            } elseif ($normalized === 'inactive') {
                $nextIsActive = false;
            }
        }

        if ($nextIsActive === null) {
            Response::json(422, [
                'message' => 'Provide a valid target status (active/inactive or isActive boolean).'
            ]);
        }

        try {
            $updated = $this->users->updateStaffStatus(
                $targetUserId,
                $nextIsActive,
                $ownerId
            );

            $message = $nextIsActive
                ? 'Staff account activated successfully.'
                : 'Staff account deactivated successfully.';

            Response::json(200, [
                'message' => $message,
                'staff' => $updated,
                'csrf_token' => $this->ensureCsrfToken(),
            ]);
        } catch (\RuntimeException $exception) {
            $status = $exception->getCode();
            $httpCode = in_array($status, [403, 404, 422], true) ? $status : 400;

            Response::json($httpCode, [
                'message' => $exception->getMessage(),
            ]);
        } catch (PDOException $exception) {
            if ($exception->getCode() === '42S02') {
                error_log('Staff status update missing audit_logs table: ' . $exception->getMessage());
                Response::json(500, [
                    'message' => 'Database migration required: audit_logs table is missing. Run database/migrations/002_owner_audit_logs_and_system_costs.sql.'
                ]);
            }

            error_log('Staff status update database error: ' . $exception->getMessage());
            Response::json(500, [
                'message' => 'Unable to update staff account status.'
            ]);
        } catch (\Throwable $exception) {
            error_log('Staff status update error: ' . $exception->getMessage());
            Response::json(500, [
                'message' => 'Unable to update staff account status.'
            ]);
        }
    }

    /**
     * Retrieve the authenticated Owner's profile.
     * GET /api/owner/profile
     */
    public function showOwnerProfile(): void
    {
        $ownerId = $this->requireOwner();

        if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
            Response::json(405, [
                'message' => 'Method not allowed.'
            ]);
        }

        try {
            $profile = $this->users->getOwnerProfileById($ownerId);

            if (!$profile) {
                Response::json(404, [
                    'message' => 'Owner profile not found.'
                ]);
            }

            Response::json(200, [
                'message' => 'Owner profile loaded successfully.',
                'profile' => $profile,
                'csrf_token' => $this->ensureCsrfToken(),
            ]);
        } catch (\Throwable $exception) {
            error_log('Owner profile fetch error: ' . $exception->getMessage());
            Response::json(500, [
                'message' => 'Unable to load owner profile.'
            ]);
        }
    }

    /**
     * Update the authenticated Owner's name and username.
     * PUT /api/owner/profile
     */
    public function updateOwnerProfile(): void
    {
        $ownerId = $this->requireOwner();

        if ($_SERVER['REQUEST_METHOD'] !== 'PUT') {
            Response::json(405, [
                'message' => 'Method not allowed.'
            ]);
        }

        $this->verifyCsrfToken();

        $payload = $this->getJsonInput();

        $name = trim((string)($payload['name'] ?? $payload['fullName'] ?? ''));
        $rawUsername = trim((string)($payload['username'] ?? ''));
        $username = ltrim($rawUsername, '@');

        if ($name === '' || mb_strlen($name) > 150) {
            Response::json(422, [
                'message' => 'Enter a valid full name (maximum 150 characters).'
            ]);
        }

        if ($username !== '' && !preg_match('/^[a-zA-Z0-9_.-]{3,30}$/', $username)) {
            Response::json(422, [
                'message' => 'Username must be 3–30 characters using letters, numbers, dots, hyphens, or underscores.'
            ]);
        }

        try {
            if ($username !== '' && $this->users->usernameIsUsedByAnotherUser($username, $ownerId)) {
                Response::json(409, [
                    'message' => 'This username is already taken. Choose another one.'
                ]);
            }

            $this->users->updateOwnerProfile(
                $ownerId,
                $name,
                $username !== '' ? $username : null
            );

            $profile = $this->users->getOwnerProfileById($ownerId);

            // Keep session display metadata synchronized.
            $_SESSION['auth_user']['name'] = $name;
            $_SESSION['auth_user']['username'] = $username;

            Response::json(200, [
                'message' => 'Owner profile updated successfully.',
                'profile' => $profile,
                'csrf_token' => $this->ensureCsrfToken(),
            ]);
        } catch (PDOException $exception) {
            if ($exception->getCode() === '23000') {
                Response::json(409, [
                    'message' => 'This username is already taken. Choose another one.'
                ]);
            }

            error_log('Owner profile update database error: ' . $exception->getMessage());
            Response::json(500, [
                'message' => 'Unable to update owner profile.'
            ]);
        } catch (\Throwable $exception) {
            error_log('Owner profile update error: ' . $exception->getMessage());
            Response::json(500, [
                'message' => 'Unable to update owner profile.'
            ]);
        }
    }

    /**
     * Upload a profile photo for the authenticated Owner.
     * POST /api/owner/profile or POST /api/owner/profile/photo
     */
    public function uploadOwnerPhoto(): void
    {
        $ownerId = $this->requireOwner();

        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            Response::json(405, [
                'message' => 'Method not allowed.'
            ]);
        }

        $this->verifyCsrfToken();

        $file = $_FILES['profilePhoto'] ?? $_FILES['photo'] ?? null;

        if (!is_array($file)) {
            Response::json(400, [
                'message' => 'Please select a profile image to upload.'
            ]);
        }

        $errorCode = (int)($file['error'] ?? UPLOAD_ERR_NO_FILE);
        if ($errorCode !== UPLOAD_ERR_OK) {
            $message = match ($errorCode) {
                UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE => 'The selected image exceeds the upload size limit.',
                UPLOAD_ERR_NO_FILE => 'Please select a profile image to upload.',
                default => 'Image upload failed. Please try again.',
            };

            Response::json(400, [
                'message' => $message
            ]);
        }

        $fileSize = (int)($file['size'] ?? 0);
        if ($fileSize <= 0 || $fileSize > 5 * 1024 * 1024) {
            Response::json(422, [
                'message' => 'The image must be larger than 0 bytes and 5 MB or smaller.'
            ]);
        }

        $tmpPath = (string)($file['tmp_name'] ?? '');
        if ($tmpPath === '' || !is_uploaded_file($tmpPath)) {
            Response::json(400, [
                'message' => 'Invalid uploaded file.'
            ]);
        }

        $imageInfo = @getimagesize($tmpPath);
        if ($imageInfo === false) {
            Response::json(422, [
                'message' => 'The uploaded file is not a valid image.'
            ]);
        }

        $finfo = new \finfo(FILEINFO_MIME_TYPE);
        $mimeType = $finfo->file($tmpPath);

        $allowedTypes = [
            'image/jpeg' => 'jpg',
            'image/png' => 'png',
            'image/webp' => 'webp',
        ];

        if (!is_string($mimeType) || !isset($allowedTypes[$mimeType])) {
            Response::json(422, [
                'message' => 'Only JPEG, PNG, and WebP images are allowed.'
            ]);
        }

        if (($imageInfo['mime'] ?? '') !== $mimeType) {
            Response::json(422, [
                'message' => 'Image content verification failed.'
            ]);
        }

        $uploadDir = dirname(__DIR__, 2) . '/public/uploads/profile-photos';
        if (!is_dir($uploadDir) && !mkdir($uploadDir, 0755, true) && !is_dir($uploadDir)) {
            Response::json(500, [
                'message' => 'Could not prepare the profile image upload directory.'
            ]);
        }

        $fileName = 'owner_' . $ownerId . '_' . bin2hex(random_bytes(16)) . '.' . $allowedTypes[$mimeType];
        $destination = $uploadDir . '/' . $fileName;

        if (!move_uploaded_file($tmpPath, $destination)) {
            Response::json(500, [
                'message' => 'Could not save the uploaded image.'
            ]);
        }

        $relativePath = '/public/uploads/profile-photos/' . $fileName;

        try {
            $this->users->updateProfilePhoto($ownerId, $relativePath);
            $profile = $this->users->getOwnerProfileById($ownerId);

            Response::json(200, [
                'message' => 'Profile image uploaded successfully.',
                'profilePhoto' => $relativePath,
                'profile' => $profile,
                'csrf_token' => $this->ensureCsrfToken(),
            ]);
        } catch (\Throwable $exception) {
            @unlink($destination);
            error_log('Owner profile photo save error: ' . $exception->getMessage());
            Response::json(500, [
                'message' => 'Could not save the profile image.'
            ]);
        }
    }

    /**
     * Change the authenticated Owner's password.
     * PUT /api/owner/change-password
     */
    public function changeOwnerPassword(): void
    {
        $ownerId = $this->requireOwner();

        if ($_SERVER['REQUEST_METHOD'] !== 'PUT') {
            Response::json(405, [
                'message' => 'Method not allowed.'
            ]);
        }

        $this->verifyCsrfToken();

        $payload = $this->getJsonInput();

        $currentPassword = (string)($payload['currentPassword'] ?? '');
        $newPassword = (string)($payload['newPassword'] ?? '');
        $confirmPassword = (string)($payload['confirmPassword'] ?? '');

        if ($currentPassword === '' || $newPassword === '' || $confirmPassword === '') {
            Response::json(422, [
                'message' => 'Complete all password fields.'
            ]);
        }

        if (strlen($newPassword) < 8) {
            Response::json(422, [
                'message' => 'New password must contain at least 8 characters.'
            ]);
        }

        if ($newPassword !== $confirmPassword) {
            Response::json(422, [
                'message' => 'New password and confirmation do not match.'
            ]);
        }

        try {
            $existingHash = $this->users->getPasswordHashById($ownerId);

            if (!is_string($existingHash) || !password_verify($currentPassword, $existingHash)) {
                Response::json(401, [
                    'message' => 'Current password is incorrect.'
                ]);
            }

            if (password_verify($newPassword, $existingHash)) {
                Response::json(422, [
                    'message' => 'Choose a new password that differs from your current password.'
                ]);
            }

            $newHash = password_hash($newPassword, PASSWORD_DEFAULT);

            if (!$this->users->updatePasswordById($ownerId, $newHash)) {
                Response::json(500, [
                    'message' => 'Unable to update your password.'
                ]);
            }

            session_regenerate_id(true);

            Response::json(200, [
                'message' => 'Password changed successfully.',
                'csrf_token' => $this->ensureCsrfToken(),
            ]);
        } catch (\Throwable $exception) {
            error_log('Owner password change error: ' . $exception->getMessage());
            Response::json(500, [
                'message' => 'Unable to update your password.'
            ]);
        }
    }
    private function requireSupportAgent(): int
{
    $authUser = $_SESSION['auth_user'] ?? null;

    if (!is_array($authUser) || ($authUser['verified'] ?? false) !== true) {
        Response::json(401, ['message' => 'Authentication required.']);
        exit;
    }

    $userId = (int) ($authUser['userId'] ?? $authUser['id'] ?? 0);

    $roles = $authUser['roles'] ?? [];
    if (!is_array($roles)) {
        $roles = [$authUser['role'] ?? ''];
    }

    $roles = array_map(
        static fn($role) => OtpService::normalizeRole((string) $role),
        $roles
    );

    if ($userId <= 0 || !in_array('customer_support_agent', $roles, true)) {
        Response::json(403, ['message' => 'Access denied.']);
        exit;
    }

    return $userId;
}
/**
 * Return the authenticated Support Agent's profile.
 * GET /api/support-agent/profile
 */
public function showSupportAgentProfile(): void
{
    $userId = $this->requireSupportAgent();

    if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
        Response::json(405, ['message' => 'Method not allowed.']);
    }

    $profile = $this->users->getProfileById($userId);

    if (!$profile) {
        Response::json(404, ['message' => 'Profile not found.']);
    }

    Response::json(200, [
        'profile' => $profile,
        'csrf_token' => $this->ensureCsrfToken(),
    ]);
}

/**
 * Upload a profile photo for the authenticated Support Agent.
 * POST /api/support-agent/profile/photo
 */
public function uploadSupportAgentPhoto(): void
{
    $userId = $this->requireSupportAgent();

    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        Response::json(405, ['message' => 'Method not allowed.']);
    }

    $this->verifyCsrfToken();

    $file = $_FILES['profilePhoto'] ?? null;

    if (!is_array($file)) {
        Response::json(400, ['message' => 'Please select a profile image.']);
    }

    $errorCode = (int)($file['error'] ?? UPLOAD_ERR_NO_FILE);

    if ($errorCode !== UPLOAD_ERR_OK) {
        $message = match ($errorCode) {
            UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE =>
                'The selected image exceeds the upload size limit.',
            UPLOAD_ERR_NO_FILE =>
                'Please select a profile image.',
            default =>
                'Image upload failed. Please try again.',
        };

        Response::json(400, ['message' => $message]);
    }

    $fileSize = (int)($file['size'] ?? 0);

    if ($fileSize <= 0 || $fileSize > 5 * 1024 * 1024) {
        Response::json(422, [
            'message' => 'The image must be 5 MB or smaller.',
        ]);
    }

    $tmpPath = (string)($file['tmp_name'] ?? '');

    if ($tmpPath === '' || !is_uploaded_file($tmpPath)) {
        Response::json(400, ['message' => 'Invalid uploaded file.']);
    }

    $imageInfo = @getimagesize($tmpPath);

    if ($imageInfo === false) {
        Response::json(422, ['message' => 'The uploaded file is not a valid image.']);
    }

    if (!class_exists(\finfo::class)) {
        error_log('Profile photo upload requires the PHP fileinfo extension.');
        Response::json(500, ['message' => 'Image validation is unavailable on the server.']);
    }

    $finfo = new \finfo(FILEINFO_MIME_TYPE);
    $mimeType = $finfo->file($tmpPath);

    $allowedTypes = [
        'image/jpeg' => 'jpg',
        'image/png' => 'png',
        'image/webp' => 'webp',
    ];

    if (
        !is_string($mimeType) ||
        !isset($allowedTypes[$mimeType]) ||
        ($imageInfo['mime'] ?? '') !== $mimeType
    ) {
        Response::json(422, [
            'message' => 'Only valid JPEG, PNG, and WebP images are allowed.',
        ]);
    }

    $uploadDir = dirname(__DIR__, 2) . '/public/uploads/profile-photos';

    if (
        !is_dir($uploadDir) &&
        !mkdir($uploadDir, 0755, true) &&
        !is_dir($uploadDir)
    ) {
        Response::json(500, [
            'message' => 'Could not prepare the profile image directory.',
        ]);
    }

    $fileName = 'support_' . $userId . '_' .
        bin2hex(random_bytes(16)) . '.' . $allowedTypes[$mimeType];

    $destination = $uploadDir . '/' . $fileName;

    if (!move_uploaded_file($tmpPath, $destination)) {
        Response::json(500, [
            'message' => 'Could not save the uploaded image.',
        ]);
    }

    $relativePath = '/public/uploads/profile-photos/' . $fileName;

    try {
        $this->users->updateProfilePhoto($userId, $relativePath);
        $profile = $this->users->getProfileById($userId);

        if (!$profile) {
            throw new \RuntimeException('Could not retrieve the updated profile.');
        }

        Response::json(200, [
            'message' => 'Profile photo uploaded successfully.',
            'profilePhoto' => $relativePath,
            'profile' => $profile,
            'csrf_token' => $this->ensureCsrfToken(),
        ]);
    } catch (\Throwable $exception) {
        @unlink($destination);
        error_log('Support Agent profile photo error: ' . $exception->getMessage());

        Response::json(500, [
            'message' => 'Could not save the profile photo.',
        ]);
    }
}
public function changeSupportAgentPassword(): void
{
    $userId = $this->requireSupportAgent();

    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'PUT') {
        Response::json(405, ['message' => 'Method not allowed.']);
        return;
    }

    $this->verifyCsrfToken();

    $data = $this->getJsonInput();

    $currentPassword = (string) ($data['currentPassword'] ?? '');
    $newPassword = (string) ($data['newPassword'] ?? '');
    $confirmPassword = (string) ($data['confirmPassword'] ?? '');

    if ($currentPassword === '' || $newPassword === '' || $confirmPassword === '') {
        Response::json(422, ['message' => 'All password fields are required.']);
        return;
    }

    if (strlen($newPassword) < 8) {
        Response::json(422, ['message' => 'The new password must contain at least 8 characters.']);
        return;
    }

    if ($newPassword !== $confirmPassword) {
        Response::json(422, ['message' => 'Password confirmation does not match.']);
        return;
    }

    $currentHash = $this->users->getPasswordHashById($userId);

    if (!$currentHash || !password_verify($currentPassword, $currentHash)) {
        Response::json(422, ['message' => 'Current password is incorrect.']);
        return;
    }

    if (password_verify($newPassword, $currentHash)) {
        Response::json(422, ['message' => 'Choose a different password.']);
        return;
    }

    $newHash = password_hash($newPassword, PASSWORD_DEFAULT);

    if (!$this->users->updatePasswordById($userId, $newHash)) {
        Response::json(500, ['message' => 'Unable to update password.']);
        return;
    }

    session_regenerate_id(true);

    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));

    Response::json(200, [
        'message' => 'Password changed successfully.',
        'csrf_token' => $_SESSION['csrf_token']
    ]);
}
    /**
     * Require a verified Admin account.
     */
    private function requireAdmin(): int
    {
        $authUser = $_SESSION['auth_user'] ?? null;

        $roles = is_array($authUser) && is_array($authUser['roles'] ?? null)
            ? $authUser['roles']
            : [];

        if ($roles === [] && is_array($authUser)) {
            $roles = [$authUser['role'] ?? ''];
        }

        $roles = array_map(
            static fn($role) => OtpService::normalizeRole((string)$role),
            $roles
        );

        $userId = is_array($authUser)
            ? (int)($authUser['userId'] ?? $authUser['id'] ?? 0)
            : 0;

        if (
            !is_array($authUser) ||
            ($authUser['verified'] ?? false) !== true ||
            $userId <= 0 ||
            !in_array('admin', $roles, true)
        ) {
            Response::json(403, [
                'message' => 'Access denied. Administrator authentication is required.'
            ]);
        }

        return $userId;
    }

    /**
     * GET /api/admin/profile
     */
    public function showAdminProfile(): void
    {
        $userId = $this->requireAdmin();

        if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET') {
            Response::json(405, ['message' => 'Method not allowed.']);
        }

        $profile = $this->users->getProfileById($userId);

        if (!$profile) {
            Response::json(404, ['message' => 'Profile not found.']);
        }

        Response::json(200, [
            'profile' => $profile,
            'csrf_token' => $this->ensureCsrfToken(),
        ]);
    }

    /**
     * POST /api/admin/profile/photo
     */
    public function uploadAdminPhoto(): void
    {
        $userId = $this->requireAdmin();

        if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
            Response::json(405, ['message' => 'Method not allowed.']);
        }

        $this->verifyCsrfToken();

        $file = $_FILES['profilePhoto'] ?? null;

        if (!is_array($file)) {
            Response::json(400, ['message' => 'Please select a profile image.']);
        }

        $errorCode = (int)($file['error'] ?? UPLOAD_ERR_NO_FILE);

        if ($errorCode !== UPLOAD_ERR_OK) {
            Response::json(400, [
                'message' => $errorCode === UPLOAD_ERR_NO_FILE
                    ? 'Please select a profile image.'
                    : 'Image upload failed. Please try again.',
            ]);
        }

        $fileSize = (int)($file['size'] ?? 0);

        if ($fileSize <= 0 || $fileSize > 5 * 1024 * 1024) {
            Response::json(422, ['message' => 'The image must be 5 MB or smaller.']);
        }

        $tmpPath = (string)($file['tmp_name'] ?? '');

        if ($tmpPath === '' || !is_uploaded_file($tmpPath)) {
            Response::json(400, ['message' => 'Invalid uploaded file.']);
        }

        $imageInfo = @getimagesize($tmpPath);

        if ($imageInfo === false || !class_exists(\finfo::class)) {
            Response::json(422, ['message' => 'The uploaded file is not a valid image.']);
        }

        $finfo = new \finfo(FILEINFO_MIME_TYPE);
        $mimeType = $finfo->file($tmpPath);

        $allowedTypes = [
            'image/jpeg' => 'jpg',
            'image/png' => 'png',
            'image/webp' => 'webp',
        ];

        if (
            !is_string($mimeType) ||
            !isset($allowedTypes[$mimeType]) ||
            ($imageInfo['mime'] ?? '') !== $mimeType
        ) {
            Response::json(422, [
                'message' => 'Only valid JPEG, PNG, and WebP images are allowed.',
            ]);
        }

        $uploadDir = dirname(__DIR__, 2) . '/public/uploads/profile-photos';

        if (
            !is_dir($uploadDir) &&
            !mkdir($uploadDir, 0755, true) &&
            !is_dir($uploadDir)
        ) {
            Response::json(500, ['message' => 'Could not prepare the image directory.']);
        }

        $fileName = 'admin_' . $userId . '_' .
            bin2hex(random_bytes(16)) . '.' . $allowedTypes[$mimeType];

        $destination = $uploadDir . '/' . $fileName;

        if (!move_uploaded_file($tmpPath, $destination)) {
            Response::json(500, ['message' => 'Could not save the uploaded image.']);
        }

        $relativePath = '/public/uploads/profile-photos/' . $fileName;

        try {
            if (!$this->users->updateProfilePhoto($userId, $relativePath)) {
                throw new \RuntimeException('Database profile photo update failed.');
            }

            $profile = $this->users->getProfileById($userId);

            if (!$profile) {
                throw new \RuntimeException('Updated profile could not be retrieved.');
            }

            Response::json(200, [
                'message' => 'Profile photo uploaded successfully.',
                'profilePhoto' => $relativePath,
                'profile' => $profile,
                'csrf_token' => $this->ensureCsrfToken(),
            ]);
        } catch (\Throwable $exception) {
            @unlink($destination);
            error_log('Admin profile photo error: ' . $exception->getMessage());

            Response::json(500, ['message' => 'Could not save the profile photo.']);
        }
    }

    /**
     * PUT /api/admin/change-password
     */
    public function changeAdminPassword(): void
    {
        $userId = $this->requireAdmin();

        if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'PUT') {
            Response::json(405, ['message' => 'Method not allowed.']);
        }

        $this->verifyCsrfToken();

        $data = $this->getJsonInput();

        $currentPassword = (string)($data['currentPassword'] ?? '');
        $newPassword = (string)($data['newPassword'] ?? '');
        $confirmPassword = (string)($data['confirmPassword'] ?? '');

        if ($currentPassword === '' || $newPassword === '' || $confirmPassword === '') {
            Response::json(422, ['message' => 'All password fields are required.']);
        }

        if (strlen($newPassword) < 8) {
            Response::json(422, [
                'message' => 'The new password must contain at least 8 characters.'
            ]);
        }

        if ($newPassword !== $confirmPassword) {
            Response::json(422, ['message' => 'Password confirmation does not match.']);
        }

        $currentHash = $this->users->getPasswordHashById($userId);

        if (!$currentHash || !password_verify($currentPassword, $currentHash)) {
            Response::json(422, ['message' => 'Current password is incorrect.']);
        }

        if (password_verify($newPassword, $currentHash)) {
            Response::json(422, ['message' => 'Choose a different password.']);
        }

        $newHash = password_hash($newPassword, PASSWORD_DEFAULT);

        if (!$this->users->updatePasswordById($userId, $newHash)) {
            Response::json(500, ['message' => 'Unable to update password.']);
        }

        session_regenerate_id(true);
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));

        Response::json(200, [
            'message' => 'Password changed successfully.',
            'csrf_token' => $_SESSION['csrf_token'],
        ]);
    }
}