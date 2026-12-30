<?php
declare(strict_types=1);
// Gets the current website hostname to identify the environment.
$host = strtolower((string) parse_url(
    'http://' . ($_SERVER['HTTP_HOST'] ?? ''),
    PHP_URL_HOST
));
// Checks whether the application is running on the production website.
$isProduction = in_array($host, [
    'rightguide.gt.tc',
    'www.rightguide.gt.tc',
], true);
// Loads the private email settings when the website is online.
if ($isProduction) {
    // Includes the private configuration file containing production settings.
    $privateConfig = require dirname(__DIR__, 2) . '/private-config.php';
// Checks whether the production email settings are available.
    if (empty($privateConfig['mail'])) {
        // Stops the application if the production email settings are missing.
        throw new RuntimeException('Production mail configuration is missing.');
    }
// Returns the production email settings.
    return $privateConfig['mail'];
}
// Defines the email settings used during local development.
return [
    'host' => 'smtp.gmail.com',
    // Sets the SMTP port used for secure email connections.
    'port' => 587,
    // Gets the Gmail account username from the environment.
    'username' => getenv('MAIL_USERNAME') ?: '',
    // Gets the email account password from the environment.
    'password' => getenv('MAIL_PASSWORD') ?: '',
    // Sets the email address that will appear as the sender.
    'from_email' => getenv('MAIL_USERNAME') ?: '',
    // Sets the sender name displayed in outgoing emails.
    'from_name' => 'RightGuide',
];
