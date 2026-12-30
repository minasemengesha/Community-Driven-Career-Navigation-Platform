<?php
declare(strict_types=1);

namespace Controllers;

use Core\Response;
use Models\UserModel;

class ProfileController
{
    private UserModel $users;

    public function __construct(UserModel $users)
    {
        $this->users = $users;
    }
// Gets the logged-in user's profile and account statistics.
    public function show(): never
    {
        if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
            Response::json(405, [
                'message' => 'Method not allowed.'
            ]);
        }

        // Check login
        if (!isset($_SESSION['auth_user']['id'])) {
            Response::json(401, [
                'message' => 'Please log in first.'
            ]);
        }

        $userId = (int) $_SESSION['auth_user']['id'];

        $profile = $this->users->getProfileById($userId);
        $stats = $this->users->getProfileStats($userId);

        if (!$profile) {
            Response::json(404, [
                'message' => 'Profile not found.'
            ]);
        }

        // Create a security token
        if (!isset($_SESSION['csrf_token'])) {
            $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
        }

        Response::json(200, [
            'message' => 'Profile retrieved successfully.',
            'data' => $profile,
            'stats' => $stats,
            'csrf_token' => $_SESSION['csrf_token']
        ]);
    }

    // Update the logged-in user's profile
    public function update(): never
    {
        if ($_SERVER['REQUEST_METHOD'] !== 'PUT') {
            Response::json(405, [
                'message' => 'Method not allowed.'
            ]);
        }

        // Check login
        if (!isset($_SESSION['auth_user']['id'])) {
            Response::json(401, [
                'message' => 'Please log in first.'
            ]);
        }

        // Check security token
        $token = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';

        if (
            !isset($_SESSION['csrf_token']) ||
            !hash_equals($_SESSION['csrf_token'], $token)
        ) {
            Response::json(403, [
                'message' => 'Invalid security token.'
            ]);
        }

        // Read JSON data
        $data = json_decode(file_get_contents('php://input'), true);

        if (!is_array($data)) {
            Response::json(400, [
                'message' => 'Invalid request data.'
            ]);
        }

        $name = trim($data['name'] ?? '');
        $username = trim($data['username'] ?? '');
        $location = trim($data['location'] ?? '');
        $bio = trim($data['bio'] ?? '');

        // Basic validation
        if ($name === '') {
            Response::json(422, [
                'message' => 'Name is required.'
            ]);
        }

        if (
            $username !== '' &&
            !preg_match('/^[a-zA-Z0-9_]{3,30}$/', $username)
        ) {
            Response::json(422, [
                'message' => 'Invalid username.'
            ]);
        }

        if (mb_strlen($location) > 120 || mb_strlen($bio) > 300) {
            Response::json(422, [
                'message' => 'Location or bio is too long.'
            ]);
        }

        $userId = (int) $_SESSION['auth_user']['id'];

        try {
            $this->users->updateProfile(
                $userId,
                $name,
                $username !== '' ? $username : null,
                $location !== '' ? $location : null,
                $bio !== '' ? $bio : null
            );

            $profile = $this->users->getProfileById($userId);

            Response::json(200, [
                'message' => 'Profile updated successfully.',
                'data' => $profile
            ]);

        } catch (\PDOException $e) {
            if ($e->getCode() === '23000') {
                Response::json(409, [
                    'message' => 'Username is already taken.'
                ]);
            }

            Response::json(500, [
                'message' => 'Database error.'
            ]);
        }
    }

    // Change the logged-in user's password
    public function changePassword(): never
    {
        if ($_SERVER['REQUEST_METHOD'] !== 'PUT') {
            Response::json(405, [
                'message' => 'Method not allowed.'
            ]);
        }

        if (!isset($_SESSION['auth_user']['id'])) {
            Response::json(401, [
                'message' => 'Please log in first.'
            ]);
        }

        $token = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';

        if (
            !isset($_SESSION['csrf_token']) ||
            !hash_equals($_SESSION['csrf_token'], $token)
        ) {
            Response::json(403, [
                'message' => 'Invalid security token.'
            ]);
        }

        $data = json_decode(file_get_contents('php://input'), true);

        if (!is_array($data)) {
            Response::json(400, [
                'message' => 'Invalid request data.'
            ]);
        }

        $currentPassword = $data['currentPassword'] ?? '';
        $newPassword = $data['newPassword'] ?? '';
        $confirmPassword = $data['confirmPassword'] ?? '';

        if (
            !is_string($currentPassword) ||
            !is_string($newPassword) ||
            !is_string($confirmPassword) ||
            $currentPassword === '' ||
            $newPassword === '' ||
            $confirmPassword === ''
        ) {
            Response::json(422, [
                'message' => 'Please complete all password fields.'
            ]);
        }

        if (strlen($newPassword) < 8) {
            Response::json(422, [
                'message' => 'Your new password must contain at least 8 characters.'
            ]);
        }

        if (strlen($newPassword) > 4096) {
            Response::json(422, [
                'message' => 'The new password is too long.'
            ]);
        }

        if ($newPassword !== $confirmPassword) {
            Response::json(422, [
                'message' => 'The new passwords do not match.'
            ]);
        }

        $userId = (int) $_SESSION['auth_user']['id'];

        $currentHash = $this->users->getPasswordHashById($userId);

        if (
            !$currentHash ||
            !password_verify($currentPassword, $currentHash)
        ) {
            Response::json(422, [
                'message' => 'Your current password is incorrect.'
            ]);
        }

        $newHash = password_hash($newPassword, PASSWORD_DEFAULT);

        if ($newHash === false) {
            Response::json(500, [
                'message' => 'Could not securely process the new password.'
            ]);
        }

        if (!$this->users->updatePasswordById($userId, $newHash)) {
            Response::json(500, [
                'message' => 'Could not update your password.'
            ]);
        }

        Response::json(200, [
            'message' => 'Your password has been changed successfully.'
        ]);
    }
/**
 * Remove the logged-in user's saved profile photo.
 */
public function removePhoto(): never
{
    if ($_SERVER['REQUEST_METHOD'] !== 'DELETE') {
        Response::json(405, [
            'message' => 'Method not allowed.'
        ]);
    }

    if (!isset($_SESSION['auth_user']['id'])) {
        Response::json(401, [
            'message' => 'Please log in first.'
        ]);
    }

    $token = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';

    if (
        !isset($_SESSION['csrf_token']) ||
        !hash_equals($_SESSION['csrf_token'], $token)
    ) {
        Response::json(403, [
            'message' => 'Invalid security token.'
        ]);
    }

    $userId = (int) $_SESSION['auth_user']['id'];

    $profile = $this->users->getProfileById($userId);

    if (!$profile) {
        Response::json(404, [
            'message' => 'Profile not found.'
        ]);
    }

    $photoPath = $profile['profilePhoto'] ?? null;

    if (!$this->users->clearProfilePhoto($userId)) {
        Response::json(500, [
            'message' => 'Could not remove your profile photo.'
        ]);
    }

    // Delete only files inside the regular user's photo directory.
    if (
        is_string($photoPath) &&
        str_starts_with($photoPath, 'uploads/profile-photos/')
    ) {
        $fileName = basename($photoPath);

        $filePath = dirname(__DIR__, 2)
            . '/public/uploads/profile-photos/'
            . $fileName;

        if (is_file($filePath)) {
            unlink($filePath);
        }
    }

    Response::json(200, [
        'message' => 'Profile photo removed successfully.'
    ]);
}
    // Validates the uploaded image and saves it as the user's profile photo.
public function uploadPhoto(): never
{
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        Response::json(405, [
            'message' => 'Method not allowed.'
        ]);
    }

    if (!isset($_SESSION['auth_user']['id'])) {
        Response::json(401, [
            'message' => 'Please log in first.'
        ]);
    }

    $token = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';

    if (
        !isset($_SESSION['csrf_token']) ||
        !hash_equals($_SESSION['csrf_token'], $token)
    ) {
        Response::json(403, [
            'message' => 'Invalid security token.'
        ]);
    }

    if (!isset($_FILES['profilePhoto'])) {
        Response::json(400, [
            'message' => 'Please select a photo.'
        ]);
    }

    $photo = $_FILES['profilePhoto'];

    if ($photo['error'] !== UPLOAD_ERR_OK) {
        Response::json(400, [
            'message' => 'Photo upload failed.'
        ]);
    }

    if ($photo['size'] > 5 * 1024 * 1024) {
        Response::json(422, [
            'message' => 'Photo must be smaller than 5 MB.'
        ]);
    }

    $imageInfo = getimagesize($photo['tmp_name']);

    if ($imageInfo === false) {
        Response::json(422, [
            'message' => 'Please upload a valid image.'
        ]);
    }

    $allowedTypes = [
        IMAGETYPE_JPEG => 'jpg',
        IMAGETYPE_PNG => 'png',
        IMAGETYPE_WEBP => 'webp'
    ];

    $imageType = $imageInfo[2];

    if (!isset($allowedTypes[$imageType])) {
        Response::json(422, [
            'message' => 'Only JPG, PNG, and WEBP images are allowed.'
        ]);
    }

    $extension = $allowedTypes[$imageType];
    $userId = (int) $_SESSION['auth_user']['id'];

    $fileName = 'user_' . $userId . '_' . bin2hex(random_bytes(8)) . '.' . $extension;

    $uploadFolder = dirname(__DIR__, 2) . '/public/uploads/profile-photos/';

    if (!is_dir($uploadFolder)) {
        Response::json(500, [
            'message' => 'Upload folder not found.'
        ]);
    }

    $destination = $uploadFolder . $fileName;

    if (!move_uploaded_file($photo['tmp_name'], $destination)) {
        Response::json(500, [
            'message' => 'Could not save the photo.'
        ]);
    }

    $photoPath = 'uploads/profile-photos/' . $fileName;

    $this->users->updateProfilePhoto($userId, $photoPath);

    Response::json(200, [
        'message' => 'Profile photo uploaded successfully.',
        'photo' => $photoPath
    ]);
}
}
