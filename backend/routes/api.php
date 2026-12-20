<?php
declare(strict_types=1);

use Controllers\AuthController;
use Controllers\StaffController;
use Core\Database;
use Core\Response;
use Middleware\SessionMiddleware;
use Models\UserModel;
use Controllers\ProfileController;
// Allow the local Live Server frontend to access this API.
$allowedOrigin = 'http://127.0.0.1:5507';

if (($_SERVER['HTTP_ORIGIN'] ?? '') === $allowedOrigin) {
    header("Access-Control-Allow-Origin: $allowedOrigin");
    header('Access-Control-Allow-Credentials: true');
    header('Access-Control-Allow-Methods: GET, POST, PUT, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, X-CSRF-Token');
    header('Vary: Origin');
}

// Handle browser preflight requests.
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}
$baseDir = dirname(__DIR__);

require_once dirname(__DIR__, 2) . '/vendor/autoload.php';

// Autoload application classes.
spl_autoload_register(static function (string $class) use ($baseDir): void {
    $path = $baseDir . '/' . str_replace('\\', '/', $class) . '.php';

    if (is_file($path)) {
        require_once $path;
    }
});

// Start the session before accessing authentication data.
SessionMiddleware::start();

// Connect to the database.
$dbConfig = require $baseDir . '/config/database.php';
$pdo = Database::connect($dbConfig);

// Initialize models and controllers.
$userModel = new UserModel($pdo);

$authController = new AuthController($userModel);
$staffController = new StaffController($userModel);
$profileController = new ProfileController($userModel);

// Resolve the requested API path.
$uriPath = parse_url(
    $_SERVER['REQUEST_URI'] ?? '/',
    PHP_URL_PATH
) ?: '/';

$path = rtrim($uriPath, '/');

if ($path === '') {
    $path = '/';
}

// Authentication routes.
switch ($path) {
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
     case '/api/profile':
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $profileController->show();
    }

    if ($_SERVER['REQUEST_METHOD'] === 'PUT') {
        $profileController->update();
    }
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $profileController->uploadPhoto();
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