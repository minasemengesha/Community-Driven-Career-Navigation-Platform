<?php

$uri = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';

// Route API requests to the backend.
if (str_starts_with($uri, '/api/')) {
    require __DIR__ . '/public/index.php';
    exit;
}

// Payment proof files are served only through the authenticated API endpoint.
$lowerUri = strtolower($uri);
if (
    $lowerUri === '/public/uploads/payment-evidence'
    || strpos($lowerUri, '/public/uploads/payment-evidence/') === 0
) {
    http_response_code(404);
    exit;
}

// Redirect legacy unprotected Owner HTML path to the protected PHP dashboard.
if ($uri === '/frontend/pages/staff/owner-dashbord.html' || $uri === '/frontend/pages/staff/owner-dashboard.html') {
    header('Location: /frontend/pages/staff/owner-dashboard.php', true, 302);
    exit;
}

// Redirect the legacy Customer Support Agent HTML path to its protected PHP dashboard.
if ($uri === '/frontend/pages/staff/custemer-support-agent-dashboard.html') {
    header('Location: /frontend/pages/staff/custemer-support-agent-dashboard.php', true, 302);
    exit;
}

// Redirect the root URL to the login page.
if ($uri === '/') {
    header('Location: /frontend/pages/auth/login.html');
    exit;
}

// Let PHP serve existing files directly.
$file = __DIR__ . $uri;

if (is_file($file)) {
    return false;
}

http_response_code(404);
echo '404 - Page not found';
