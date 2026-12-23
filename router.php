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

// Redirect legacy Owner dashboard HTML paths.
if (
    $uri === '/frontend/pages/staff/owner-dashbord.html'
    || $uri === '/frontend/pages/staff/owner-dashboard.html'
) {
    header('Location: /frontend/pages/staff/owner-dashboard.php', true, 302);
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