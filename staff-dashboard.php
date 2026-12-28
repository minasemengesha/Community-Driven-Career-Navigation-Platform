<?php
declare(strict_types=1);

/*
 * Production staff-dashboard access controller.
 * InfinityFree routes protected staff dashboard URLs here.
 */

require_once __DIR__ . '/vendor/autoload.php';

spl_autoload_register(static function (string $class): void {
    $path = __DIR__ . '/backend/' . str_replace('\\', '/', $class) . '.php';

    if (is_file($path)) {
        require_once $path;
    }
});

\Middleware\SessionMiddleware::start();

$dashboardRoutes = [
    '/frontend/pages/staff/admin-dashboard.html' => [
        'file' => 'frontend/pages/staff/admin-dashboard.html',
        'role' => 'admin',
    ],
    '/frontend/pages/staff/owner-dashboard.html' => [
        'file' => 'frontend/pages/staff/owner-dashboard.html',
        'role' => 'owner',
    ],
    '/frontend/pages/staff/owner-dashbord.html' => [
        'file' => 'frontend/pages/staff/owner-dashboard.html',
        'role' => 'owner',
    ],
    '/frontend/pages/staff/custemer-support-agent-dashboard.html' => [
        'file' => 'frontend/pages/staff/custemer-support-agent-dashboard.html',
        'role' => 'customer_support_agent',
    ],
];

$requestPath = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$route = $dashboardRoutes[$requestPath] ?? null;

if ($route === null) {
    http_response_code(404);
    exit('Page not found.');
}

$user = $_SESSION['auth_user'] ?? null;

if (!is_array($user) || ($user['verified'] ?? false) !== true) {
    header('Location: /frontend/pages/auth/login.html');
    exit;
}

$userId = (int) ($user['userId'] ?? $user['id'] ?? 0);

if ($userId <= 0) {
    header('Location: /frontend/pages/auth/login.html');
    exit;
}

$roles = [];

if (isset($user['roles']) && is_array($user['roles'])) {
    foreach ($user['roles'] as $role) {
        if (is_string($role) && trim($role) !== '') {
            $roles[] = \Services\OtpService::normalizeRole($role);
        }
    }
}

if (isset($user['role']) && is_string($user['role']) && trim($user['role']) !== '') {
    $roles[] = \Services\OtpService::normalizeRole($user['role']);
}

$roles = array_unique($roles);

if (!in_array($route['role'], $roles, true)) {
    http_response_code(403);
    header('Content-Type: text/plain; charset=utf-8');
    exit('403 Forbidden: You do not have permission to access this dashboard.');
}

$dashboardFile = __DIR__ . '/' . $route['file'];

if (!is_file($dashboardFile) || !is_readable($dashboardFile)) {
    http_response_code(404);
    exit('Dashboard file not found.');
}

if (empty($_SESSION['csrf_token']) || !is_string($_SESSION['csrf_token'])) {
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
}

$html = file_get_contents($dashboardFile);

if ($html === false) {
    http_response_code(500);
    exit('Unable to load dashboard.');
}

$csrfToken = htmlspecialchars($_SESSION['csrf_token'], ENT_QUOTES, 'UTF-8');
$csrfMeta = '<meta name="csrf-token" content="' . $csrfToken . '">';

if (stripos($html, '</head>') !== false) {
    $html = preg_replace('/<\/head>/i', $csrfMeta . "\n</head>", $html, 1);
} else {
    http_response_code(500);
    exit('Dashboard HTML is missing its closing head tag.');
}

header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Pragma: no-cache');

echo $html;
