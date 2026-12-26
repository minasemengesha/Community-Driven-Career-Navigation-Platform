<?php
declare(strict_types=1);

namespace Middleware;

class SessionMiddleware
{
    public static function start(): void
    {
        if (session_status() === PHP_SESSION_ACTIVE) {
            return;
        }

        if (headers_sent()) {
            throw new \RuntimeException(
                'Cannot start session because response headers have already been sent.'
            );
        }

        session_set_cookie_params([
            'lifetime' => 0,
            'path' => '/',
            'httponly' => true,
            'samesite' => 'Lax',
            'secure' => (
                !empty($_SERVER['HTTPS'])
                && $_SERVER['HTTPS'] !== 'off'
            ),
        ]);

        if (!session_start()) {
            throw new \RuntimeException('Unable to start the session.');
        }
    }
}
