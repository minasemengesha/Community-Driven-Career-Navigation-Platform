<?php
declare(strict_types=1);

namespace Controllers;

use Core\Response;
use Models\PromoterProfileModel;

class PromoterProfileController
{
    public function __construct(
        private PromoterProfileModel $promoterModel
    ) {
    }

    /**
     * Verify that the current user is authenticated and is an active promoter.
     */
    private function requirePromoter(): int
    {
        $authUser = $_SESSION['auth_user'] ?? null;

        $userId = 0;

        if (is_array($authUser)) {
            $userId = (int) (
                $authUser['userId']
                ?? $authUser['id']
                ?? 0
            );
        }

        if ($userId <= 0) {
            Response::json(401, [
                'message' => 'Please log in to continue.',
            ]);
        }

        if (!$this->promoterModel->isActivePromoter($userId)) {
            Response::json(403, [
                'message' => 'Access denied. Promoter account required.',
            ]);
        }

        return $userId;
    }

    /**
     * Read and validate JSON request data.
     */
    private function getJsonInput(): array
    {
        $rawInput = file_get_contents('php://input');

        try {
            $data = json_decode(
                $rawInput ?: '',
                true,
                512,
                JSON_THROW_ON_ERROR
            );
        } catch (\JsonException) {
            Response::json(400, [
                'message' => 'Invalid JSON request.',
            ]);
        }

        if (!is_array($data)) {
            Response::json(400, [
                'message' => 'Invalid JSON request.',
            ]);
        }

        return $data;
    }

    /**
     * GET /api/promoter/profile
     */
public function showProfile(): void
{
    $userId = $this->requirePromoter();

    if (!isset($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }

    $profile = $this->promoterModel->getProfile($userId);

    if (!$profile) {
        Response::json(404, [
            'message' => 'Promoter profile not found.',
        ]);
    }

    Response::json(200, [
        'message' => 'Profile loaded successfully.',
        'profile' => $profile,
        'csrf_token' => $_SESSION['csrf_token'],
    ]);
}

    /**
     * PUT /api/promoter/profile
     */
    public function updateProfile(): void
    {
        $userId = $this->requirePromoter();
        $this->validateCsrfToken();
        $data = $this->getJsonInput();

        $name = trim((string) ($data['name'] ?? ''));
        $email = trim((string) ($data['email'] ?? ''));
        $phoneNumber = trim((string) ($data['phoneNumber'] ?? ''));

        if (
            $name === ''
            || mb_strlen($name) > 150
        ) {
            Response::json(422, [
                'message' => 'Enter a valid name (maximum 150 characters).',
                'csrf_token' => $_SESSION['csrf_token']
            ]);
        }

        if (
            !filter_var($email, FILTER_VALIDATE_EMAIL)
            || strlen($email) > 254
        ) {
            Response::json(422, [
                'message' => 'Enter a valid email address.',
                'csrf_token' => $_SESSION['csrf_token']
            ]);
        }

        if (strlen($phoneNumber) > 20) {
            Response::json(422, [
                'message' => 'Phone number must not exceed 20 characters.',
                'csrf_token' => $_SESSION['csrf_token']
            ]);
        }

        if (
            $this->promoterModel->emailIsUsedByAnotherUser(
                $email,
                $userId
            )
        ) {
            Response::json(409, [
                'message' => 'This email address is already in use.',
                'csrf_token' => $_SESSION['csrf_token']
            ]);
        }

        $updated = $this->promoterModel->updateProfile(
            $userId,
            $name,
            $email,
            $phoneNumber !== '' ? $phoneNumber : null
        );

        if (!$updated) {
            Response::json(500, [
                'message' => 'Could not update the profile.',
                'csrf_token' => $_SESSION['csrf_token']
            ]);
        }

        Response::json(200, [
            'message' => 'Profile updated successfully.',
            'profile' => $this->promoterModel->getProfile($userId),
            'csrf_token' => $_SESSION['csrf_token']
        ]);
    }

    /**
     * PUT /api/promoter/change-password
     */
    public function changePassword(): void
    {
        $userId = $this->requirePromoter();
        $this->validateCsrfToken();


        $data = $this->getJsonInput();

        $currentPassword = (string) ($data['currentPassword'] ?? '');
        $newPassword = (string) ($data['newPassword'] ?? '');
        $confirmPassword = (string) ($data['confirmPassword'] ?? '');

        if (
            $currentPassword === ''
            || $newPassword === ''
            || $confirmPassword === ''
        ) {
            Response::json(422, [
                'message' => 'Complete all password fields.',
            ]);
        }

        if (strlen($newPassword) < 8) {
            Response::json(422, [
                'message' => 'New password must contain at least 8 characters.',
            ]);
        }

        if ($newPassword !== $confirmPassword) {
            Response::json(422, [
                'message' => 'New password and confirmation do not match.',
            ]);
        }

        $currentHash = $this->promoterModel->getPasswordHash($userId);

        if (
            !is_string($currentHash)
            || !password_verify($currentPassword, $currentHash)
        ) {
            Response::json(401, [
                'message' => 'Current password is incorrect.',
            ]);
        }

        $newHash = password_hash(
            $newPassword,
            PASSWORD_DEFAULT
        );

        if (!$this->promoterModel->updatePassword($userId, $newHash)) {
            Response::json(500, [
                'message' => 'Could not update the password.',
            ]);
        }

        Response::json(200, [
            'message' => 'Password changed successfully.',
        ]);
    }

    /**
     * GET /api/promoter/overview
     */
    public function overview(): void
    {
        $userId = $this->requirePromoter();

        Response::json(200, [
            'message' => 'Promoter overview loaded successfully.',
            'overview' => $this->promoterModel->getOverview($userId),
        ]);
    }

    /**
     * GET /api/promoter/history
     */
    public function history(): void
    {
        $userId = $this->requirePromoter();

        Response::json(200, [
            'message' => 'Promotion history loaded successfully.',
            'history' => $this->promoterModel->getPromotionHistory($userId),
        ]);
    }

    /**
     * POST /api/promoter/profile
     */
    public function uploadPhoto(): void
    {
        $userId = $this->requirePromoter();
        $this->validateCsrfToken();

        $file = $_FILES['photo'] ?? null;

        if (!is_array($file)) {
            Response::json(400, [
                'message' => 'Please select a profile photo to upload.',
            ]);
        }

        $uploadError = (int) ($file['error'] ?? UPLOAD_ERR_NO_FILE);

        if ($uploadError !== UPLOAD_ERR_OK) {
            $message = match ($uploadError) {
                UPLOAD_ERR_INI_SIZE,
                UPLOAD_ERR_FORM_SIZE =>
                    'The selected photo exceeds the upload size limit.',

                UPLOAD_ERR_NO_FILE =>
                    'Please select a profile photo to upload.',

                default =>
                    'The photo upload failed. Please try again.',
            };

            Response::json(400, [
                'message' => $message,
            ]);
        }

        $fileSize = (int) ($file['size'] ?? 0);

        if ($fileSize <= 0 || $fileSize > 5 * 1024 * 1024) {
            Response::json(422, [
                'message' => 'Photo must be greater than 0 bytes and no larger than 5 MB.',
            ]);
        }

        $tmpPath = (string) ($file['tmp_name'] ?? '');

        if (
            $tmpPath === ''
            || !is_uploaded_file($tmpPath)
        ) {
            Response::json(400, [
                'message' => 'Invalid uploaded file.',
            ]);
        }

        $imageInfo = @getimagesize($tmpPath);

        if ($imageInfo === false) {
            Response::json(422, [
                'message' => 'The uploaded file is not a valid image.',
            ]);
        }

        $finfo = new \finfo(FILEINFO_MIME_TYPE);
        $mimeType = $finfo->file($tmpPath);

        $allowedTypes = [
            'image/jpeg' => 'jpg',
            'image/png' => 'png',
            'image/webp' => 'webp',
        ];

        if (
            !is_string($mimeType)
            || !isset($allowedTypes[$mimeType])
        ) {
            Response::json(422, [
                'message' => 'Only JPG, PNG, and WEBP images are allowed.',
            ]);
        }

        if (($imageInfo['mime'] ?? '') !== $mimeType) {
            Response::json(422, [
                'message' => 'Image file type validation failed.',
            ]);
        }

        $projectRoot = dirname(__DIR__, 2);

        $uploadDirectory = $projectRoot
            . '/public/uploads/promoter-profiles';

        if (
            !is_dir($uploadDirectory)
            && !mkdir($uploadDirectory, 0755, true)
            && !is_dir($uploadDirectory)
        ) {
            Response::json(500, [
                'message' => 'Could not prepare the photo upload directory.',
            ]);
        }

        $fileName = bin2hex(random_bytes(16))
            . '.'
            . $allowedTypes[$mimeType];

        $destination = $uploadDirectory . '/' . $fileName;

        if (!move_uploaded_file($tmpPath, $destination)) {
            Response::json(500, [
                'message' => 'Could not save the uploaded photo.',
            ]);
        }

        $relativePath = '/uploads/promoter-profiles/' . $fileName;

        if (
            !$this->promoterModel->updateProfilePhoto(
                $userId,
                $relativePath
            )
        ) {
            @unlink($destination);

            Response::json(500, [
                'message' => 'Could not update the profile photo.',
            ]);
        }

        Response::json(200, [
            'message' => 'Profile photo uploaded successfully.',
            'photoPath' => $relativePath,
        ]);
    }

    /**
     * DELETE /api/promoter/profile
     */
    public function removePhoto(): void
    {
        $userId = $this->requirePromoter();
        $this->validateCsrfToken();

        if (!$this->promoterModel->removeProfilePhoto($userId)) {
            Response::json(500, [
                'message' => 'Could not remove the profile photo.',
            ]);
        }

        Response::json(200, [
            'message' => 'Profile photo removed successfully.',
        ]);
    }
    private function validateCsrfToken(): void
{
    $token = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';

    if (
        !isset($_SESSION['csrf_token'])
        || !is_string($token)
        || !hash_equals($_SESSION['csrf_token'], $token)
    ) {
        Response::json(403, [
            'message' => 'Invalid security token.',
        ]);
    }
}
}
