<?php
declare(strict_types=1);

return [
    'host' => 'smtp.gmail.com',
    'port' => 465,
    'username' => getenv('MAIL_USERNAME') ?: '',
    'password' => getenv('MAIL_PASSWORD') ?: '',
    'from_email' => getenv('MAIL_USERNAME') ?: '',
    'from_name' => 'RightGuide',
];
