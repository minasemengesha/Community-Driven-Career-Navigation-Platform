<?php
declare(strict_types=1);
// Gets the current website hostname to identify the running environment.
$host = strtolower((string) parse_url(
    'http://' . ($_SERVER['HTTP_HOST'] ?? ''),
    PHP_URL_HOST
));
// Checks whether the application is running on the production website.
$isProduction = in_array($host, [
    'rightguide.gt.tc',
    'www.rightguide.gt.tc',
], true);
// Loads the private database settings when the website is online.
if ($isProduction) {
    // Includes the private configuration file that contains production settings.
    $privateConfig = require dirname(__DIR__, 2) . '/private-config.php';
// Checks that the production database settings are available.
    if (empty($privateConfig['database'])) {
        // Stops the application if the production database settings are missing.
        throw new RuntimeException('Production database configuration is missing.');
    }
// Returns the production database settings.
    return $privateConfig['database'];
}
// Uses environment variables to configure the local development database.
return [
    // Sets the database server address.
    'host' => getenv('DB_HOST') ?: '127.0.0.1',
    'port' => (int) (getenv('DB_PORT') ?: 3306),
    // Sets the name of the RightGuide database.
    'name' => getenv('DB_NAME') ?: 'rightGuideDB',
    // Sets the database username.
    'user' => getenv('DB_USER') ?: 'root',
    // Gets the database password from the environment.
    'pass' => getenv('DB_PASS') ?: '',
    // Supports full Unicode characters when storing text in the database.
    'charset' => 'utf8mb4',
];
