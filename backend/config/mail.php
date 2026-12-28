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

    if (empty($privateConfig['mail'])) {
        throw new RuntimeException('Production mail configuration is missing.');
    }

    return $privateConfig['mail'];
}

return [
    'host' => 'smtp.gmail.com',
    'port' => 587,
    'username' => getenv('MAIL_USERNAME') ?: '',
    'password' => getenv('MAIL_PASSWORD') ?: '',
    'from_email' => getenv('MAIL_USERNAME') ?: '',
    'from_name' => 'RightGuide',
];
