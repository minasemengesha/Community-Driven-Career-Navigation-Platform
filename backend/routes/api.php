<?php
declare(strict_types=1);

use Controllers\AuthController;
use Core\Database;
use Core\Response;
use Middleware\SessionMiddleware;
use Models\UserModel;
use Controllers\StaffController;

$baseDir = dirname(__DIR__);
require_once dirname(__DIR__, 2) . '/vendor/autoload.php';

spl_autoload_register(static function (string $class) use ($baseDir): void {
    $path = $baseDir . '/' . str_replace('\\', '/', $class) . '.php';
    if (is_file($path)) {
        require_once $path;
    }
});

SessionMiddleware::start();

$dbConfig = require $baseDir . '/config/database.php';
$pdo = Database::connect($dbConfig);
$authController = new AuthController(new UserModel($pdo));
$staffController = new StaffController(new UserModel($pdo));

$uriPath = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$path = rtrim($uriPath, '/');

if (str_ends_with($path, '/api/auth/login.php') || str_ends_with($path, '/api/auth/login')) {
    $authController->login();
}

if (str_ends_with($path, '/api/auth/verify-otp.php') || str_ends_with($path, '/api/auth/verify-otp')) {
    $authController->verifyOtp();
}
// Owner: create staff account
if (
    str_ends_with($path, '/api/owner/staff.php') ||
    str_ends_with($path, '/api/owner/staff')
) {
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        $staffController->create();
    }

    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $staffController->index();
    }

    Response::json(405, ['message' => 'Method not allowed.']);
}

Response::json(404, ['message' => 'Endpoint not found.']);