<?php
declare(strict_types=1);

namespace Services;

class OtpService
{
    public static function normalizeRole(string $rawRole): string
    {
        $role = strtolower(trim($rawRole));
        return match ($role) {
            'system_owner' => 'owner',
            'administrator' => 'admin',
            'support_agent' => 'customer_support_agent',
            default => $role,
        };
    }

    public static function isStaffRole(string $role): bool
    {
        return in_array(self::normalizeRole($role), ['admin', 'customer_support_agent', 'owner'], true);
    }

    public static function generateCode(): string
    {
        return (string)random_int(100000, 999999);
    }

    public static function sendEmail(string $toEmail, string $otpCode, string $role): bool
    {
        $subject = 'RightGuide Staff Verification Code';
        $roleLabel = str_replace('_', ' ', ucfirst($role));
        $body = "Your verification code for your {$roleLabel} account is: {$otpCode}\n"
              . "This code expires in 10 minutes.\n\n"
              . "If you did not request this code, ignore this message.";

        $headers = [
            'From: no-reply@rightguide.local',
            'Content-Type: text/plain; charset=UTF-8',
        ];

        return @mail($toEmail, $subject, $body, implode("\r\n", $headers));
    }
}