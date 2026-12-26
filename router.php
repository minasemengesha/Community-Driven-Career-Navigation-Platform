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
// Serve the Admin dashboard as HTML with Admin-only authorization.
if ($uri === '/frontend/pages/staff/admin-dashboard.html') {
    require_once __DIR__ . '/vendor/autoload.php';

    spl_autoload_register(static function (string $class): void {
        $path = __DIR__ . '/backend/' . str_replace('\\', '/', $class) . '.php';

        if (is_file($path)) {
            require_once $path;
        }
    });

    \Middleware\SessionMiddleware::start();

    $authUser = $_SESSION['auth_user'] ?? null;

    $roles = is_array($authUser) && is_array($authUser['roles'] ?? null)
        ? $authUser['roles']
        : [];

    $roles = array_values(array_filter(
        $roles,
        static fn($role) => is_string($role) && trim($role) !== ''
    ));

    if ($roles === [] && is_array($authUser)) {
        $fallbackRole = $authUser['role'] ?? '';
        $roles = is_string($fallbackRole) ? [$fallbackRole] : [];
    }

    $roles = array_map(
        static fn($role) => \Services\OtpService::normalizeRole($role),
        $roles
    );

    $adminId = is_array($authUser)
        ? (int) ($authUser['userId'] ?? $authUser['id'] ?? 0)
        : 0;

    if (
        !is_array($authUser)
        || ($authUser['verified'] ?? false) !== true
        || $adminId <= 0
    ) {
        header('Location: /frontend/pages/auth/login.html', true, 302);
        exit;
    }

    if (!in_array('admin', $roles, true)) {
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
            <p>Access denied. Administrator authentication is required.</p>
            <p><a href="/frontend/pages/auth/login.html">Return to login</a></p>
        </body>
        </html>';

        exit;
    }

    if (empty($_SESSION['csrf_token']) || !is_string($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }

    $dashboardFile = __DIR__ . '/frontend/pages/staff/admin-dashboard.html';

    if (!is_file($dashboardFile)) {
        http_response_code(404);
        exit('Admin dashboard HTML not found.');
    }

    header('Content-Type: text/html; charset=utf-8');
    header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
    header('Pragma: no-cache');

    $html = file_get_contents($dashboardFile);

    if ($html === false) {
        http_response_code(500);
        exit('Unable to load Admin dashboard.');
    }

    $csrfMeta = '<meta name="csrf-token" content="' .
        htmlspecialchars($_SESSION['csrf_token'], ENT_QUOTES, 'UTF-8') .
        '">';

    $html = preg_replace('/<\/head>/i', $csrfMeta . "\n</head>", $html, 1);

    echo $html;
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

// Serve the Customer Support Agent dashboard as HTML with role authorization.
if ($uri === '/frontend/pages/staff/custemer-support-agent-dashboard.html') {
    require_once __DIR__ . '/vendor/autoload.php';

    spl_autoload_register(static function (string $class): void {
        $path = __DIR__ . '/backend/' . str_replace('\\', '/', $class) . '.php';

        if (is_file($path)) {
            require_once $path;
        }
    });

    \Middleware\SessionMiddleware::start();

    $authUser = $_SESSION['auth_user'] ?? null;

    $roles = is_array($authUser) && is_array($authUser['roles'] ?? null)
        ? $authUser['roles']
        : [];

    $roles = array_values(array_filter(
        $roles,
        static fn($role) => is_string($role) && trim($role) !== ''
    ));

    if ($roles === [] && is_array($authUser)) {
        $fallbackRole = $authUser['role'] ?? '';
        $roles = is_string($fallbackRole) ? [$fallbackRole] : [];
    }

    $roles = array_map(
        static fn($role) => \Services\OtpService::normalizeRole($role),
        $roles
    );
    $agentId = is_array($authUser)
        ? (int) ($authUser['userId'] ?? $authUser['id'] ?? 0)
        : 0;

    if (
        !is_array($authUser)
        || ($authUser['verified'] ?? false) !== true
        || $agentId <= 0
    ) {
        header('Location: /frontend/pages/auth/login.html', true, 302);
        exit;
    }

    if (!in_array('customer_support_agent', $roles, true)) {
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
            <p>Access denied. Customer Support Agent authentication is required.</p>
            <p><a href="/frontend/pages/auth/login.html">Return to login</a></p>
        </body>
        </html>';

        exit;
    }

    // Ensure the session has a CSRF token.
    if (empty($_SESSION['csrf_token']) || !is_string($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }

    $dashboardFile = __DIR__ . '/frontend/pages/staff/custemer-support-agent-dashboard.html';

    if (!is_file($dashboardFile)) {
        http_response_code(404);
        exit('Customer Support Agent dashboard HTML not found.');
    }

    header('Content-Type: text/html; charset=utf-8');
    header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
    header('Pragma: no-cache');

    $html = file_get_contents($dashboardFile);

if ($html === false) {
    http_response_code(500);
    exit('Unable to load Customer Support Agent dashboard.');
}

$csrfMeta = '<meta name="csrf-token" content="' .
    htmlspecialchars($_SESSION['csrf_token'], ENT_QUOTES, 'UTF-8') .
    '">';

$html = preg_replace('/<\/head>/i', $csrfMeta . "\n</head>", $html, 1);

echo $html;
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
