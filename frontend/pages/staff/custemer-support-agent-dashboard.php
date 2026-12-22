<?php
declare(strict_types=1);

$projectRoot = dirname(__DIR__, 3);
require_once $projectRoot . '/vendor/autoload.php';

spl_autoload_register(static function (string $class) use ($projectRoot): void {
    $path = $projectRoot . '/backend/' . str_replace('\\', '/', $class) . '.php';
    if (is_file($path)) {
        require_once $path;
    }
});

use Middleware\SessionMiddleware;
use Services\OtpService;

SessionMiddleware::start();

$authUser = $_SESSION['auth_user'] ?? null;
$roles = is_array($authUser)
    ? ($authUser['roles'] ?? null)
    : null;
$roles = is_array($roles)
    ? array_values(array_filter(
        $roles,
        static fn($role) => is_string($role) && trim($role) !== ''
    ))
    : [];
if ($roles === [] && is_array($authUser)) {
    $fallbackRole = $authUser['role'] ?? '';
    $roles = is_string($fallbackRole) ? [$fallbackRole] : [];
}
$roles = array_map(
    static fn($role) => OtpService::normalizeRole($role),
    $roles
);
$agentId = is_array($authUser)
    ? (int) ($authUser['userId'] ?? $authUser['id'] ?? 0)
    : 0;

if (!is_array($authUser) || ($authUser['verified'] ?? false) !== true || $agentId <= 0) {
    header('Location: /frontend/pages/auth/login.html', true, 302);
    exit;
}

if (!in_array('customer_support_agent', $roles, true)) {
    http_response_code(403);
    header('Content-Type: text/html; charset=utf-8');
    echo '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>403 Forbidden | RightGuide</title></head><body><h1>403 Forbidden</h1><p>Access denied. Customer Support Agent authentication is required.</p><p><a href="/frontend/pages/auth/login.html">Return to login</a></p></body></html>';
    exit;
}

header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Pragma: no-cache');

require __DIR__ . '/custemer-support-agent-dashboard.html';
