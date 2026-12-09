<?php
declare(strict_types=1);

use Controllers\AuthController;
use Core\Database;
use Core\Response;
use Middleware\SessionMiddleware;
use Models\UserModel;

$baseDir = dirname(__DIR__);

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

$uriPath = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$path = rtrim($uriPath, '/');

if (str_ends_with($path, '/api/auth/login.php') || str_ends_with($path, '/api/auth/login')) {
    $authController->login();
}

if (str_ends_with($path, '/api/auth/verify-otp.php') || str_ends_with($path, '/api/auth/verify-otp')) {
    $authController->verifyOtp();
}

Response::json(404, ['message' => 'Endpoint not found.']);