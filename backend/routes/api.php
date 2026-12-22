<?php

declare(strict_types=1);

use Controllers\AuthController;
use Controllers\ProfileController;
use Controllers\OwnerAnalyticsController;
use Controllers\StaffController;
use Controllers\ResourceController;
use Controllers\PromotionController;
use Controllers\PromoterProfileController;
use Controllers\AdminDashboardController;


use Core\Database;
use Core\Response;

use Middleware\SessionMiddleware;
use Models\OwnerAnalyticsModel;
use Models\UserModel;
use Models\ResourceModel;
use Models\PromotionModel;
use Models\PromoterProfileModel;

// Handle browser preflight requests.
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$baseDir = dirname(__DIR__);

require_once dirname(__DIR__, 2) . '/vendor/autoload.php';

// Autoload application classes.
spl_autoload_register(static function (string $class) use ($baseDir): void {
    $path = $baseDir . '/' . str_replace('\\', '/', $class) . '.php';

    if (is_file($path)) {
        require_once $path;
    }
});

// Start the session.
SessionMiddleware::start();

// Connect to the database.
$dbConfig = require $baseDir . '/config/database.php';
try {
    $pdo = Database::connect($dbConfig);
} catch (\PDOException $exception) {
    error_log('API database connection failed: ' . $exception->getMessage());

    Response::json(503, [
        'message' => 'The service is temporarily unavailable. Please try again later.'
    ]);
}

// Initialize models.
$userModel = new UserModel($pdo);
$resourceModel = new ResourceModel($pdo);
$promoterProfileModel = new PromoterProfileModel($pdo);
$promotionModel = new PromotionModel($pdo);
$ownerAnalyticsModel = new OwnerAnalyticsModel($pdo);

// Initialize controllers.
$authController = new AuthController($userModel);
$staffController = new StaffController($userModel);
$resourceController = new ResourceController($resourceModel);
$profileController = new ProfileController($userModel);
$ownerAnalyticsController = new OwnerAnalyticsController($ownerAnalyticsModel);

$adminDashboardController = new AdminDashboardController($pdo);

$promoterProfileController = new PromoterProfileController(
    $promoterProfileModel
);

$promotionController = new PromotionController(
    $promotionModel,
    $promoterProfileModel
);

// Resolve requested API path.
$uriPath = parse_url(
    $_SERVER['REQUEST_URI'] ?? '/',
    PHP_URL_PATH
) ?: '/';

$path = rtrim($uriPath, '/');

if ($path === '') {
    $path = '/';
}

// =====================================================
// PROMOTER PROFILE ROUTES
// =====================================================

// GET, PUT, POST, DELETE /api/promoter/profile
if ($path === '/api/promoter/profile') {

    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $promoterProfileController->showProfile();
    }

    if ($_SERVER['REQUEST_METHOD'] === 'PUT') {
        $promoterProfileController->updateProfile();
    }

    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        $promoterProfileController->uploadPhoto();
    }

    if ($_SERVER['REQUEST_METHOD'] === 'DELETE') {
        $promoterProfileController->removePhoto();
    }

    Response::json(405, [
        'message' => 'Method not allowed.',
    ]);
}

// PUT /api/promoter/change-password
if ($path === '/api/promoter/change-password') {

    if ($_SERVER['REQUEST_METHOD'] === 'PUT') {
        $promoterProfileController->changePassword();
    }

    Response::json(405, [
        'message' => 'Method not allowed.',
    ]);
}

// GET /api/promoter/overview
if ($path === '/api/promoter/overview') {

    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $promoterProfileController->overview();
    }

    Response::json(405, [
        'message' => 'Method not allowed.',
    ]);
}

// GET /api/promoter/history
if ($path === '/api/promoter/history') {

    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $promoterProfileController->history();
    }

    Response::json(405, [
        'message' => 'Method not allowed.',
    ]);
}

// =====================================================
// PROMOTION ROUTES
// =====================================================

// POST /api/promoter/payment-evidence
if ($path === '/api/promoter/payment-evidence') {

    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        $promotionController->uploadPaymentEvidence();
    }

    Response::json(405, [
        'message' => 'Method not allowed.',
    ]);
}

// POST /api/promoter/promotions
if ($path === '/api/promoter/promotions') {

    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        $promotionController->create();
    }

    Response::json(405, [
        'message' => 'Method not allowed.',
    ]);
}

// GET /api/staff/promotion-requests
if ($path === '/api/staff/promotion-requests') {
    $promotionController->listForSupportAgent();
}

// GET /api/staff/payment-evidence
if ($path === '/api/staff/payment-evidence') {
    $promotionController->listPaymentEvidenceForSupportAgent();
}

// GET /api/staff/payment-evidence/{id}/proof
if (preg_match(
    '#^/api/staff/payment-evidence/([^/]+)/proof$#',
    $path,
    $matches
)) {
    $promotionController->showPaymentEvidenceProofForSupportAgent(
        $matches[1]
    );
}

// POST /api/staff/payment-evidence/{id}/{verify|reject}
if (preg_match(
    '#^/api/staff/payment-evidence/([^/]+)/([^/]+)$#',
    $path,
    $matches
)) {
    $promotionController->decidePaymentEvidenceForSupportAgent(
        $matches[1],
        $matches[2]
    );
}

// POST /api/staff/promotion-requests/{id}/{approve|reject}
if (preg_match(
    '#^/api/staff/promotion-requests/([^/]+)/([^/]+)$#',
    $path,
    $matches
)) {
    $promotionController->decideForSupportAgent($matches[1], $matches[2]);
}

// =====================================================
// RESOURCE ROUTES
// =====================================================

// GET /api/resources
if ($path === '/api/resources') {
    $resourceController->index();
}

// GET /api/resources/{id}
if (preg_match('#^/api/resources/([0-9]+)$#', $path, $matches)) {
    $resourceController->show((int) $matches[1]);
}

// POST /api/resources/{id}/vote
if (preg_match('#^/api/resources/([0-9]+)/vote$#', $path, $matches)) {
    $resourceController->voteAsGuest((int) $matches[1]);
}

// POST /api/resources/{id}/vote/user
if (preg_match('#^/api/resources/([0-9]+)/vote/user$#', $path, $matches)) {
    $resourceController->voteAsUser((int) $matches[1]);
}

// =====================================================
// SYSTEM OWNER ROUTES
// =====================================================

// PUT /api/owner/staff/{userId}/status
if (preg_match('#^/api/owner/staff/([0-9]+)/status$#', $path, $matches)) {
    if ($_SERVER['REQUEST_METHOD'] === 'PUT') {
        $staffController->updateStatus((int) $matches[1]);
    }

    $staffController->methodNotAllowed();
}

// GET, PUT, POST /api/owner/profile
if ($path === '/api/owner/profile') {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $staffController->showOwnerProfile();
    }

    if ($_SERVER['REQUEST_METHOD'] === 'PUT') {
        $staffController->updateOwnerProfile();
    }

    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        $staffController->uploadOwnerPhoto();
    }

    $staffController->methodNotAllowed();
}

// POST /api/owner/profile/photo
if ($path === '/api/owner/profile/photo') {
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        $staffController->uploadOwnerPhoto();
    }

    $staffController->methodNotAllowed();
}

// PUT /api/owner/change-password
if ($path === '/api/owner/change-password') {
    $staffController->changeOwnerPassword();
}

// GET /api/analytics/owner-reports
if ($path === '/api/analytics/owner-reports' || $path === '/api/analytics/owner-reports.php') {
    $ownerAnalyticsController->reports();
}

// =====================================================
// AUTHENTICATION AND STAFF ROUTES
// =====================================================

switch ($path) {

    // Authentication routes.
    case '/api/auth/login.php':
    case '/api/auth/login':
        $authController->login();
        break;

    case '/api/auth/register.php':
    case '/api/auth/register':
        $authController->register();
        break;

    case '/api/auth/verify-otp.php':
    case '/api/auth/verify-otp':
        $authController->verifyOtp();
        break;

    // Password recovery routes.
    case '/api/auth/forgot-password.php':
    case '/api/auth/forgot-password':
        $authController->forgotPassword();
        break;

    case '/api/auth/verify-recovery-otp.php':
    case '/api/auth/verify-recovery-otp':
        $authController->verifyRecoveryOtp();
        break;

    case '/api/auth/reset-password.php':
    case '/api/auth/reset-password':
        $authController->resetPassword();
        break;

    // Check current authentication session.
    case '/api/auth/session':

        if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
            Response::json(405, [
                'success' => false,
                'message' => 'Method not allowed.'
            ]);
        }

        $authUser = $_SESSION['auth_user'] ?? null;

        Response::json(200, [
            'success' => true,
            'authenticated' => is_array($authUser),
            'user' => is_array($authUser) ? [
                'id' => $authUser['id'] ?? null,
                'name' => $authUser['name'] ?? '',
                'role' => $authUser['role'] ?? ''
            ] : null
        ]);

        break;

    // Owner staff-management routes.
    case '/api/owner/staff.php':
    case '/api/owner/staff':

        if ($_SERVER['REQUEST_METHOD'] === 'POST') {
            $staffController->create();
        }

        if ($_SERVER['REQUEST_METHOD'] === 'GET') {
            $staffController->index();
        }

        Response::json(405, [
            'message' => 'Method not allowed.',
        ]);

        break;

    // User profile routes.
    case '/api/profile':

        if ($_SERVER['REQUEST_METHOD'] === 'GET') {
            $profileController->show();
        }

        if ($_SERVER['REQUEST_METHOD'] === 'PUT') {
            $profileController->update();
        }

        if ($_SERVER['REQUEST_METHOD'] === 'POST') {
            $profileController->uploadPhoto();
        }

        Response::json(405, [
            'message' => 'Method not allowed.'
        ]);

        break;

        break;

    // =================================================
    // ADMIN DASHBOARD ROUTES
    // =================================================

    // GET /api/admin/overview
    case '/api/admin/overview':

        if ($_SERVER['REQUEST_METHOD'] === 'GET') {
            $adminDashboardController->overview();
        }

        Response::json(405, [
            'success' => false,
            'message' => 'Method not allowed.'
        ]);

        break;

    default:

        Response::json(404, [
            'message' => 'Endpoint not found.',
        ]);
}
