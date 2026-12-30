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
use Controllers\RecommendationController;
use Controllers\VoteController;
use Controllers\LanguageSuggestionController;
use Controllers\NotificationController;

use Core\Database;
use Core\Response;

use Middleware\SessionMiddleware;
use Models\OwnerAnalyticsModel;
use Models\UserModel;
use Models\ResourceModel;
use Models\PromotionModel;
use Models\PromoterProfileModel;
use Models\RecommendationModel;
use Models\VoteModel;
use Models\LanguageSuggestionModel;
use Models\NotificationModel;

// Handles browser preflight requests before processing API calls.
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

// Establishes the database connection and handles connection errors.
$dbConfig = require $baseDir . '/config/database.php';
try {
    $pdo = Database::connect($dbConfig);
} catch (\PDOException $exception) {
    error_log('API database connection failed: ' . $exception->getMessage());

    Response::json(503, [
        'message' => 'The service is temporarily unavailable. Please try again later.'
    ]);
}

// Creates the models and controllers needed to handle application requests.
$userModel = new UserModel($pdo);
$resourceModel = new ResourceModel($pdo);
$promoterProfileModel = new PromoterProfileModel($pdo);
$promotionModel = new PromotionModel($pdo);
$voteModel = new VoteModel($pdo);
$languageSuggestionModel = new LanguageSuggestionModel($pdo);
$notificationModel = new NotificationModel($pdo);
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

$recommendationModel = new RecommendationModel($pdo);

$recommendationController = new RecommendationController(
    $recommendationModel
);

$promotionController = new PromotionController(
    $promotionModel,
    $promoterProfileModel
);

$voteController = new VoteController(
    $voteModel,
    $pdo
);
$languageSuggestionController = new LanguageSuggestionController(
    $languageSuggestionModel,
    $pdo
);
$notificationController = new NotificationController(
    $notificationModel
);
// Identifies the requested API endpoint so the correct route can be executed.
$uriPath = parse_url(
    $_SERVER['REQUEST_URI'] ?? '/',
    PHP_URL_PATH
) ?: '/';

$path = rtrim($uriPath, '/');

if ($path === '') {
    $path = '/';
}
// =====================================================
// NOTIFICATION ROUTES
// =====================================================

// GET /api/notifications
if ($path === '/api/notifications') {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $notificationController->index();
    }

    header('Allow: GET');

    Response::json(405, [
        'success' => false,
        'message' => 'Method not allowed.',
    ]);
}

// PUT /api/notifications/read-all
if ($path === '/api/notifications/read-all') {
    if ($_SERVER['REQUEST_METHOD'] === 'PUT') {
        $notificationController->markAllAsRead();
    }

    header('Allow: PUT');

    Response::json(405, [
        'success' => false,
        'message' => 'Method not allowed.',
    ]);
}

// PUT /api/notifications/{id}/read
if (preg_match(
    '#^/api/notifications/([0-9]+)/read$#',
    $path,
    $matches
)) {
    if ($_SERVER['REQUEST_METHOD'] === 'PUT') {
        $notificationController->markAsRead((int) $matches[1]);
    }

    header('Allow: PUT');

    Response::json(405, [
        'success' => false,
        'message' => 'Method not allowed.',
    ]);
}
// =====================================================
// VOTING ROUTE
// =====================================================

if ($path === '/api/votes') {
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        $voteController->store();
    }

    header('Allow: POST');

    Response::json(405, [
        'success' => false,
        'message' => 'Method not allowed.',
    ]);
}

// =====================================================
// PROMOTER PROFILE ROUTES
// =====================================================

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

if ($path === '/api/promoter/change-password') {

    if ($_SERVER['REQUEST_METHOD'] === 'PUT') {
        $promoterProfileController->changePassword();
    }

    Response::json(405, [
        'message' => 'Method not allowed.',
    ]);
}

if ($path === '/api/promoter/overview') {

    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $promoterProfileController->overview();
    }

    Response::json(405, [
        'message' => 'Method not allowed.',
    ]);
}

if ($path === '/api/promoter/history') {

    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $promoterProfileController->history();
    }

    Response::json(405, [
        'message' => 'Method not allowed.',
    ]);
}

// =====================================================
// PROMOTION ROUTE
// =====================================================

// GET /api/promotions/homepage (Public)
if ($path === '/api/promotions/homepage') {
    $promotionController->listActiveHomePagePromotions();
}

// POST /api/promoter/payment-evidence
if ($path === '/api/promoter/payment-evidence') {

    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        $promotionController->uploadPaymentEvidence();
    }

    Response::json(405, [
        'message' => 'Method not allowed.',
    ]);
}
// POST /api/promoter/points-promotions
if ($path === '/api/promoter/points-promotions') {

    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        $promotionController->createPointsPromotion();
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
// GET /api/admin/promotions/eligible
if ($path === '/api/admin/promotions/eligible') {
    $promotionController->listAdminEligiblePromotions();
}
// POST /api/admin/promotions/placements
if ($path === '/api/admin/promotions/placements') {
    $promotionController->scheduleAdminPromotion();
}

// GET /api/admin/promotions/points
if ($path === '/api/admin/promotions/points') {
    $promotionController->listAdminPointsPromotions();
}

// POST /api/admin/promotions/points/{id}/approve|reject
if (preg_match(
    '#^/api/admin/promotions/points/([0-9]+)/(approve|reject)$#',
    $path,
    $matches
)) {
    $promotionController->decideAdminPointsPromotion(
        (int) $matches[1],
        $matches[2]
    );
}

// DELETE /api/promoter/points-promotions/{id}
if (
    preg_match(
        '#^/api/promoter/points-promotions/([0-9]+)$#',
        $path,
        $matches
    )
    && $_SERVER['REQUEST_METHOD'] === 'DELETE'
) {
    $promotionController->cancelPointsPromotion((int) $matches[1]);
}
// Registered-user points promotion overview
if ($path === '/api/user/points-promotions/overview') {
    $promotionController->getUserPointsPromotionOverview();
}

// Registered-user points promotion history
if ($path === '/api/user/points-promotions/history') {
    $promotionController->getUserPointsPromotionHistory();
}
// =====================================================
// ADMIN LANGUAGE MANAGEMENT ROUTES
// =====================================================

if ($path === '/api/admin/language-suggestions') {
    $languageSuggestionController->adminIndex();
}

if (preg_match(
    '#^/api/admin/language-suggestions/([0-9]+)/review$#',
    $path,
    $matches
)) {
    $languageSuggestionController->adminReview((int) $matches[1]);
}

if ($path === '/api/admin/languages') {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $languageSuggestionController->adminLanguages();
    }

    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        $languageSuggestionController->adminCreateLanguage();
    }

    header('Allow: GET, POST');

    Response::json(405, [
        'success' => false,
        'message' => 'Method not allowed.'
    ]);
}

// =====================================================
// LANGUAGE SUGGESTION ROUTES
// =====================================================

// GET /api/language-suggestions
if ($path === '/api/language-suggestions') {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $languageSuggestionController->index();
        exit;
    }

    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        $languageSuggestionController->store();
        exit;
    }

    header('Allow: GET, POST');

    Response::json(405, [
        'success' => false,
        'message' => 'Method not allowed.'
    ]);
    exit;
}

// POST /api/language-suggestions/{id}/vote
if (preg_match(
    '#^/api/language-suggestions/([0-9]+)/vote$#',
    $path,
    $matches
)) {
    $languageSuggestionController->vote((int) $matches[1]);
}
// =====================================================
// RESOURCE ROUTES
// =====================================================

if ($path === '/api/resources') {
    $resourceController->index();
}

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
if ($path === '/api/support-agent/change-password') {
    $staffController->changeSupportAgentPassword();
}
// GET /api/support-agent/profile
if ($path === '/api/support-agent/profile') {
    $staffController->showSupportAgentProfile();
}

// POST /api/support-agent/profile/photo
if ($path === '/api/support-agent/profile/photo') {
    $staffController->uploadSupportAgentPhoto();
}
// GET /api/admin/profile
if ($path === '/api/admin/profile') {
    $staffController->showAdminProfile();
}

// POST /api/admin/profile/photo
if ($path === '/api/admin/profile/photo') {
    $staffController->uploadAdminPhoto();
}

// PUT /api/admin/change-password
if ($path === '/api/admin/change-password') {
    $staffController->changeAdminPassword();
}
// GET /api/analytics/owner-reports
if ($path === '/api/analytics/owner-reports' || $path === '/api/analytics/owner-reports.php') {
    $ownerAnalyticsController->reports();
}

// =====================================================
// AUTHENTICATION AND STAFF ROUTES
// =====================================================

switch ($path) {

    case '/api/auth/login.php':
    case '/api/auth/login':
        $authController->login();
        break;

    case '/api/auth/register.php':
    case '/api/auth/register':
        $authController->register();
        break;
    case '/api/auth/resend-registration-otp.php':
    case '/api/auth/resend-registration-otp':
        $authController->resendRegistrationOtp();
        break;

    case '/api/auth/verify-otp.php':
    case '/api/auth/verify-otp':
        $authController->verifyOtp();
        break;

    case '/api/auth/verify-registration-otp.php':
    case '/api/auth/verify-registration-otp':
        $authController->verifyRegistrationOtp();
        break;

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
                'role' => $authUser['role'] ?? '',
                'roles' => $authUser['roles'] ?? [$authUser['role'] ?? '']
            ] : null
        ]);

        break;

        // Log out and destroy the current authentication session.
    case '/api/auth/logout.php':
    case '/api/auth/logout':
        $authController->logout();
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
    // Change regular user's password.
    case '/api/profile/change-password':

        if ($_SERVER['REQUEST_METHOD'] === 'PUT') {
            $profileController->changePassword();
        }

        Response::json(405, [
            'message' => 'Method not allowed.'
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

        if ($_SERVER['REQUEST_METHOD'] === 'DELETE') {
            $profileController->removePhoto();
        }
        Response::json(405, [
            'message' => 'Method not allowed.'
        ]);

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

    // GET /api/admin/resources
    // POST /api/admin/resources
    case '/api/admin/resources':

        if ($_SERVER['REQUEST_METHOD'] === 'GET') {
            $resourceController->adminIndex();
        }

        if ($_SERVER['REQUEST_METHOD'] === 'POST') {
            $resourceController->adminCreate();
        }

        Response::json(405, [
            'success' => false,
            'message' => 'Method not allowed.'
        ]);

        break;
    // PUT /api/admin/resources/reorder
    case '/api/admin/resources/reorder':

        if ($_SERVER['REQUEST_METHOD'] !== 'PUT') {
            Response::json(405, [
                'success' => false,
                'message' => 'Method not allowed.'
            ]);
            break;
        }

        $resourceController->adminReorder();
        break;
    // PUT /api/admin/resources/{id}
   // PATCH /api/admin/resources/{id}/status
case (preg_match(
    '#^/api/admin/resources/([0-9]+)/status$#',
    $path,
    $matches
) ? $path : ''):

    if ($_SERVER['REQUEST_METHOD'] !== 'PATCH') {
        Response::json(405, [
            'success' => false,
            'message' => 'Method not allowed.'
        ]);
        break;
    }

    $resourceController->adminUpdateStatus((int) $matches[1]);
    break;
case (preg_match(
    '#^/api/admin/resources/([0-9]+)$#',
    $path,
    $matches
) ? $path : ''):

    if ($_SERVER['REQUEST_METHOD'] !== 'PUT') {
        Response::json(405, [
            'success' => false,
            'message' => 'Method not allowed.'
        ]);
        break;
    }

    $resourceController->adminUpdate((int) $matches[1]);
    break;
// POST /api/recommendations
case '/api/recommendations':

    $recommendationController->submit();
    break;
    // =================================================
    // ADMIN RECOMMENDATION ROUTES
    // =================================================

    // GET /api/admin/recommendations
    case '/api/admin/recommendations':

        $recommendationController->index();
        break;

    // PUT /api/admin/recommendations/{id}/review
    case (preg_match(
        '#^/api/admin/recommendations/([0-9]+)/review$#',
        $path,
        $matches
    ) ? $path : ''):

        $recommendationController->review((int) $matches[1]);
        break;

    default:

        Response::json(404, [
            'message' => 'Endpoint not found.',
        ]);
}