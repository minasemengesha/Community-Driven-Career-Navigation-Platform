<?php
declare(strict_types=1);

$requestPath = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';

if (str_contains($requestPath, '/api/')) {
    require dirname(__DIR__) . '/backend/routes/api.php';
    exit;
}

http_response_code(200);
header('Content-Type: text/plain; charset=utf-8');
echo "RightGuide public entry active.";