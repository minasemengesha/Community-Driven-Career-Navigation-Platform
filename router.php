<?php

declare(strict_types=1);

$uri = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';

// Route API requests to the backend.
if ($uri === '/api' || str_starts_with($uri, '/api/')) {
    require __DIR__ . '/public/index.php';
    exit;
}

// Block direct access to payment evidence uploads.
$lowerUri = strtolower($uri);

if (
    $lowerUri === '/public/uploads/payment-evidence'
    || str_starts_with($lowerUri, '/public/uploads/payment-evidence/')
) {
    http_response_code(404);
    exit;
}

// Serve the Owner dashboard as HTML with Owner-only authorization.
if (
    $uri === '/frontend/pages/staff/owner-dashboard.html'
    || $uri === '/frontend/pages/staff/owner-dashbord.html'
) {
    require_once __DIR__ . '/vendor/autoload.php';

    spl_autoload_register(static function (string $class): void {
        $path = __DIR__ . '/backend/' . str_replace('\\', '/', $class) . '.php';

        if (is_file($path)) {
            require_once $path;
        }
    });

    \Middleware\SessionMiddleware::start();

    $authUser = $_SESSION['auth_user'] ?? null;

    $roles = is_array($authUser)
        ? ($authUser['roles'] ?? [$authUser['role'] ?? ''])
        : [];

    $roles = array_map(
        static fn($role) => \Services\OtpService::normalizeRole((string) $role),
        $roles
    );

    $ownerId = is_array($authUser)
        ? (int) ($authUser['userId'] ?? $authUser['id'] ?? 0)
        : 0;

    if (
        !is_array($authUser)
        || ($authUser['verified'] ?? false) !== true
        || $ownerId <= 0
    ) {
        header('Location: /frontend/pages/auth/login.html', true, 302);
        exit;
    }

    if (!in_array('owner', $roles, true)) {
        http_response_code(403);
        header('Content-Type: text/html; charset=utf-8');

        echo '<!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <title>403 Forbidden | RightGuide</title>
        </head>
        <body>
            <h1>403 Forbidden</h1>
            <p>Access denied. System Owner authentication is required.</p>
            <p><a href="/frontend/pages/auth/login.html">Return to login</a></p>
        </body>
        </html>';

        exit;
    }

    // Ensure the session has a CSRF token.
    if (empty($_SESSION['csrf_token']) || !is_string($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }

    $dashboardFile = __DIR__ . '/frontend/pages/staff/owner-dashboard.html';

    if (!is_file($dashboardFile)) {
        http_response_code(404);
        exit('Owner dashboard HTML not found.');
    }

    header('Content-Type: text/html; charset=utf-8');
    header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
    header('Pragma: no-cache');

    readfile($dashboardFile);
    exit;
}

// Redirect legacy Customer Support Agent dashboard HTML path.
if ($uri === '/frontend/pages/staff/custemer-support-agent-dashboard.html') {
    header('Location: /frontend/pages/staff/custemer-support-agent-dashboard.php', true, 302);
    exit;
}

// Serve the public homepage at the root URL.
if ($uri === '/') {
    header('Location: /frontend/index.html', true, 302);
    exit;
}

// Let PHP serve existing files directly.
$file = __DIR__ . $uri;

if (is_file($file)) {
    return false;
}

// Return 404 for nonexistent files.
http_response_code(404);
echo '404 - Page not found';
