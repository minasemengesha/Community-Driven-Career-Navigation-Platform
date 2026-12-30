<?php
declare(strict_types=1);

namespace Services;

use PHPMailer\PHPMailer\Exception;
use PHPMailer\PHPMailer\PHPMailer;

class OtpService
{
    public static function normalizeRole(string $rawRole): string
    {
        // Converts the role name to lowercase and removes extra spaces.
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
        return in_array(
            self::normalizeRole($role),
            ['admin', 'customer_support_agent', 'owner'],
            true
        );
    }

    public static function generateCode(): string
    {
        return (string) random_int(100000, 999999);
    }

    public static function sendEmail(
        string $toEmail,
        string $otpCode,
        string $role
    ): bool {
        $config = require dirname(__DIR__) . '/config/mail.php';

        if (
            empty($config['username']) ||
            empty($config['password']) ||
            empty($config['from_email'])
        ) {
            error_log('RightGuide SMTP configuration is incomplete.');
            return false;
        }

        $mail = new PHPMailer(true);

        try {
            
            $mail->isSMTP();
            $mail->Host = $config['host'];
            $mail->SMTPAuth = true;
            $mail->Username = $config['username'];
            $mail->Password = $config['password'];
            $mail->SMTPSecure = PHPMailer::ENCRYPTION_STARTTLS;
            $mail->Port = (int) $config['port'];

            $mail->CharSet = 'UTF-8';

            $mail->setFrom(
                $config['from_email'],
                $config['from_name']
            );

            $mail->addAddress($toEmail);

            $roleLabel = ucwords(str_replace('_', ' ', $role));

            $mail->isHTML(true);
            $mail->Subject = 'RightGuide Staff Verification Code';

            $mail->Body = "
                <div style='font-family:Arial,sans-serif;max-width:500px;margin:auto;padding:25px;'>
                    <h2 style='color:#2563eb;'>RightGuide Verification</h2>
                    <p>Hello,</p>
                    <p>Your verification code for your {$roleLabel} account is:</p>
                    <h1 style='letter-spacing:8px;color:#2563eb;'>{$otpCode}</h1>
                    <p>This code expires in 10 minutes.</p>
                    <p>If you did not request this code, please ignore this email.</p>
                </div>
            ";

            $mail->AltBody =
                "Your RightGuide verification code is: {$otpCode}\n"
                . "This code expires in 10 minutes.";

            $mail->send();

            return true;

        } catch (Exception $exception) {
            error_log('RightGuide OTP email failed: ' . $mail->ErrorInfo);
            return false;
        }
    }

    public static function sendRecoveryEmail(
        string $toEmail,
        string $otpCode
        ): bool {
        $config = require dirname(__DIR__) . '/config/mail.php';

        if (
            empty($config['username']) ||
            empty($config['password']) ||
            empty($config['from_email'])
        ) {
            error_log('RightGuide SMTP configuration is incomplete.');
            return false;
            }

        $mail = new PHPMailer(true);

        try {
            $mail->isSMTP();
            $mail->Host = $config['host'];
            $mail->SMTPAuth = true;
            $mail->Username = $config['username'];
            $mail->Password = $config['password'];
            $mail->SMTPSecure = PHPMailer::ENCRYPTION_STARTTLS;
            $mail->Port = (int) $config['port'];

            $mail->CharSet = 'UTF-8';

            $mail->setFrom(
                $config['from_email'],
                $config['from_name']
            );

        $mail->addAddress($toEmail);

        $mail->isHTML(true);
        $mail->Subject = 'RightGuide Password Recovery Code';

        $mail->Body = "
            <div style='font-family:Arial,sans-serif;max-width:500px;margin:auto;padding:25px;'>
                <h2 style='color:#2563eb;'>RightGuide Password Recovery</h2>
                <p>Hello,</p>
                <p>Use this code to verify your password recovery request:</p>
                <h1 style='letter-spacing:8px;color:#2563eb;'>{$otpCode}</h1>
                <p>This code expires in 10 minutes.</p>
                <p>If you did not request a password reset, please ignore this email.</p>
            </div>
        ";

        $mail->AltBody =
            "Your RightGuide password recovery code is: {$otpCode}\n"
            . "This code expires in 10 minutes.";

        $mail->send();

        return true;

    } catch (Exception $exception) {
        error_log('RightGuide recovery email failed: ' . $mail->ErrorInfo);
        return false;
    }
    }

    public static function sendRegistrationEmail(
        string $toEmail,
        string $otpCode
    ): bool {
        $config = require dirname(__DIR__) . '/config/mail.php';

        if (
            empty($config['username']) ||
            empty($config['password']) ||
            empty($config['from_email'])
        ) {
            error_log('RightGuide SMTP configuration is incomplete.');
            return false;
        }

        $mail = new PHPMailer(true);

        try {
            $mail->isSMTP();
            $mail->Host = $config['host'];
            $mail->SMTPAuth = true;
            $mail->Username = $config['username'];
            $mail->Password = $config['password'];
            $mail->SMTPSecure = PHPMailer::ENCRYPTION_STARTTLS;
            $mail->Port = (int) $config['port'];

            $mail->CharSet = 'UTF-8';

            $mail->setFrom(
                $config['from_email'],
                $config['from_name']
            );

            $mail->addAddress($toEmail);

            $mail->isHTML(true);
            $mail->Subject = 'Verify Your RightGuide Account';

            $mail->Body = "
                <div style='font-family:Arial,sans-serif;max-width:500px;margin:auto;padding:25px;'>
                    <h2 style='color:#2563eb;'>Welcome to RightGuide!</h2>
                    <p>Thank you for creating a RightGuide account.</p>
                    <p>Enter the following six-digit code to verify your email address:</p>
                    <h1 style='letter-spacing:8px;color:#2563eb;'>{$otpCode}</h1>
                    <p>This code expires in 10 minutes.</p>
                    <p>If you did not request an account, please ignore this email.</p>
                </div>
            ";

            $mail->AltBody =
                "Your RightGuide registration verification code is: {$otpCode}\n"
                . "This code expires in 10 minutes.";

            $mail->send();

            return true;

        } catch (Exception $exception) {
            error_log('RightGuide registration email failed: ' . $mail->ErrorInfo);
            return false;
        }
    }

}