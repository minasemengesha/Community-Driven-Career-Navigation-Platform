<?php

declare(strict_types=1);

use Controllers\AuthController;
use Controllers\StaffController;
use Controllers\ResourceController;
use Core\Database;
use Core\Response;
use Middleware\SessionMiddleware;
use Models\UserModel;
use Models\ResourceModel;

$baseDir = dirname(__DIR__);

require_once dirname(__DIR__, 2) . '/vendor/autoload.php';

// Autoload application classes.
spl_autoload_register(static function (string $class) use ($baseDir): void {
    $path = $baseDir . '/' . str_replace('\\', '/', $class) . '.php';

    if (is_file($path)) {
        require_once $path;
    }
});

// Start the session.
SessionMiddleware::start();

// Connect to the database.
$dbConfig = require $baseDir . '/config/database.php';
$pdo = Database::connect($dbConfig);

// Initialize models.
$userModel = new UserModel($pdo);
$resourceModel = new ResourceModel($pdo);

// Initialize controllers.
$authController = new AuthController($userModel);
$staffController = new StaffController($userModel);
$resourceController = new ResourceController($resourceModel);

// Resolve requested API path.
$uriPath = parse_url(
    $_SERVER['REQUEST_URI'] ?? '/',
    PHP_URL_PATH
) ?: '/';

$path = rtrim($uriPath, '/');

if ($path === '') {
    $path = '/';
}

// =====================================================
// RESOURCE ROUTES
// =====================================================

// GET /api/resources
if ($path === '/api/resources') {
    $resourceController->index();
}

// GET /api/resources/{id}
if (preg_match('#^/api/resources/([0-9]+)$#', $path, $matches)) {
    $resourceController->show((int) $matches[1]);
}

// =====================================================
// AUTHENTICATION AND STAFF ROUTES
// =====================================================

switch ($path) {

    // Authentication routes.
    case '/api/auth/login.php':
    case '/api/auth/login':
        $authController->login();
        break;

    case '/api/auth/register.php':
    case '/api/auth/register':
        $authController->register();
        break;

    case '/api/auth/verify-otp.php':
    case '/api/auth/verify-otp':
        $authController->verifyOtp();
        break;

    // Password recovery routes.
    case '/api/auth/forgot-password.php':
    case '/api/auth/forgot-password':
        $authController->forgotPassword();
        break;

    case '/api/auth/verify-recovery-otp.php':
    case '/api/auth/verify-recovery-otp':
        $authController->verifyRecoveryOtp();
        break;

    case '/api/auth/reset-password.php':
    case '/api/auth/reset-password':
        $authController->resetPassword();
        break;

    // Owner staff-management routes.
    case '/api/owner/staff.php':
    case '/api/owner/staff':

        if ($_SERVER['REQUEST_METHOD'] === 'POST') {
            $staffController->create();
        }

        if ($_SERVER['REQUEST_METHOD'] === 'GET') {
            $staffController->index();
        }

        Response::json(405, [
            'message' => 'Method not allowed.'
        ]);
        break;

    default:
        Response::json(404, [
            'message' => 'Endpoint not found.'
        ]);
}