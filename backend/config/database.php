<?php
declare(strict_types=1);

$host = strtolower((string) parse_url(
    'http://' . ($_SERVER['HTTP_HOST'] ?? ''),
    PHP_URL_HOST
));

$isProduction = in_array($host, [
    'rightguide.gt.tc',
    'www.rightguide.gt.tc',
], true);

if ($isProduction) {
    $privateConfig = require dirname(__DIR__, 2) . '/private-config.php';

    if (empty($privateConfig['database'])) {
        throw new RuntimeException('Production database configuration is missing.');
    }

    return $privateConfig['database'];
}

return [
    'host' => getenv('DB_HOST') ?: '127.0.0.1',
    'port' => (int) (getenv('DB_PORT') ?: 3306),
    'name' => getenv('DB_NAME') ?: 'rightGuideDB',
    'user' => getenv('DB_USER') ?: 'root',
    'pass' => getenv('DB_PASS') ?: '',
    'charset' => 'utf8mb4',
];
