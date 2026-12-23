<?php
declare(strict_types=1);

$projectRoot = dirname(__DIR__, 3);
require_once $projectRoot . '/vendor/autoload.php';

spl_autoload_register(static function (string $class) use ($projectRoot): void {
    $path = $projectRoot . '/backend/' . str_replace('\\', '/', $class) . '.php';
    if (is_file($path)) {
        require_once $path;
    }
});

use Middleware\SessionMiddleware;
use Services\OtpService;

SessionMiddleware::start();

$authUser = $_SESSION['auth_user'] ?? null;
$roles = is_array($authUser)
    ? ($authUser['roles'] ?? [$authUser['role'] ?? ''])
    : [];
$roles = array_map(
    static fn($role) => OtpService::normalizeRole((string) $role),
    $roles
);
$ownerId = is_array($authUser)
    ? (int) ($authUser['userId'] ?? $authUser['id'] ?? 0)
    : 0;

if (!is_array($authUser) || ($authUser['verified'] ?? false) !== true || $ownerId <= 0) {
    header('Location: /frontend/pages/auth/login.html', true, 302);
    exit;
}

if (!in_array('owner', $roles, true)) {
    http_response_code(403);
    header('Content-Type: text/html; charset=utf-8');
    echo '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>403 Forbidden | RightGuide</title></head><body><h1>403 Forbidden</h1><p>Access denied. System Owner authentication is required.</p><p><a href="/frontend/pages/auth/login.html">Return to login</a></p></body></html>';
    exit;
}

if (empty($_SESSION['csrf_token']) || !is_string($_SESSION['csrf_token'])) {
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
}

$csrfToken = htmlspecialchars($_SESSION['csrf_token'], ENT_QUOTES, 'UTF-8');
$ownerName = htmlspecialchars((string) ($authUser['name'] ?? 'System Owner'), ENT_QUOTES, 'UTF-8');
$ownerUsernameRaw = ltrim((string) ($authUser['username'] ?? ''), '@');
$ownerUsername = htmlspecialchars($ownerUsernameRaw, ENT_QUOTES, 'UTF-8');
$ownerInitials = '';
foreach (preg_split('/\s+/', trim((string) ($authUser['name'] ?? 'System Owner'))) ?: [] as $part) {
    if ($part !== '') {
        $ownerInitials .= mb_strtoupper(mb_substr($part, 0, 1));
    }
    if (mb_strlen($ownerInitials) >= 2) {
        break;
    }
}
$ownerInitials = htmlspecialchars($ownerInitials !== '' ? $ownerInitials : 'SO', ENT_QUOTES, 'UTF-8');
$defaultToMonth = date('Y-m');
$defaultFromMonth = (new DateTimeImmutable('first day of -5 months'))->format('Y-m');

header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Pragma: no-cache');
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="description" content="RightGuide system owner dashboard and staff management.">
    <meta name="theme-color" content="#f7f8fc">
    <meta name="csrf-token" content="<?= $csrfToken ?>">
    <title>Owner Dashboard | RightGuide</title>
    <link rel="stylesheet" href="../../components/tokens.css">
    <link rel="stylesheet" href="../../components/layout-pages.css">
    <link rel="stylesheet" href="../../css/homepage.css">
    <link rel="stylesheet" href="../../css/owner-dashbord.css">
    <style>
        .settings-wrap{position:relative;display:inline-flex;align-items:center;flex:0 0 34px}
        .settings-toggle{display:inline-grid;place-items:center;width:34px;height:34px;border:1px solid var(--color-border,#d9deea);border-radius:9px;background:transparent;color:inherit;font-size:19px;cursor:pointer}
        .settings-panel{position:absolute;z-index:1000;top:calc(100% + 10px);right:0;width:min(280px,calc(100vw - 32px));padding:16px;border:1px solid var(--color-border,#d9deea);border-radius:12px;background:var(--color-bg-surface,#fff);color:var(--color-text-primary,#172033);box-shadow:0 12px 32px rgba(0,0,0,.16)}
        .settings-panel[hidden]{display:none}
        .settings-panel h2{margin:0 0 12px;font-size:1rem}
        .settings-option{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:12px 0;font-size:.92rem}
        .settings-option select{max-width:125px;padding:6px;border-radius:6px}
        .settings-option input{accent-color:var(--color-primary,#4f46e5)}
        html[data-theme="dark"]{color-scheme:dark;--surface:#172033;--text:#edf2ff;--border-color:#3b465d;--page-bg:#101827}
        html[data-theme="dark"] body{background:#101827!important;color:#edf2ff!important}
        html[data-theme="dark"] .rg-navbar,html[data-theme="dark"] .site-header,html[data-theme="dark"] .owner-card,html[data-theme="dark"] .owner-stat,html[data-theme="dark"] .settings-panel,html[data-theme="dark"] .menu-drawer,html[data-theme="dark"] .owner-modal-dialog{background:#172033!important;color:#edf2ff!important;border-color:#3b465d!important}
        html[data-theme="dark"] .owner-profile-menu-btn{background:#202c40!important;color:#edf2ff!important;border-color:#3b465d!important}
        html[data-theme="dark"] .owner-profile-menu-btn:hover{background:#28364e!important;border-color:#536fdc!important}
        html[data-theme="dark"] input,html[data-theme="dark"] select,html[data-theme="dark"] textarea{background:#202c40!important;color:#edf2ff!important;border-color:#536078!important}
        html[data-theme="dark"] a{color:#a9c4ff}
        html[data-theme="dark"] .rg-btn-primary{color:#fff}
        html[data-font-size="small"] body{font-size:14px}
        html[data-font-size="large"] body{font-size:18px}
        html[data-reduce-motion="true"] *,html[data-reduce-motion="true"] *::before,html[data-reduce-motion="true"] *::after{animation-duration:.01ms!important;transition-duration:.01ms!important;scroll-behavior:auto!important}
        .owner-profile-shortcut{display:inline-grid;place-items:center;width:38px;height:38px;margin-left:10px;border:1px solid var(--color-border,#d9deea);border-radius:50%;color:inherit;text-decoration:none;transition:background .2s ease,color .2s ease}
        .owner-profile-shortcut:hover{background:var(--color-bg-subtle,#eef2ff);color:var(--color-primary,#4f46e5)}
        .owner-account-wrap{position:relative}
        .owner-account-avatar{display:grid;place-items:center;width:38px;height:38px;border:0;border-radius:50%;overflow:hidden;background:#536fdc;color:#fff;font-weight:700;cursor:pointer}
        .owner-account-avatar img{width:100%;height:100%;object-fit:cover}
        .owner-profile-options{position:absolute;right:0;top:calc(100% + 9px);z-index:1000;min-width:190px;padding:8px;border:1px solid var(--color-border);border-radius:10px;background:var(--color-bg-surface);box-shadow:0 10px 25px rgba(0,0,0,.12)}
        .owner-profile-options[hidden]{display:none}
        .owner-profile-options a{display:block;padding:9px 10px;border-radius:7px;text-decoration:none}
        .owner-profile-options a:hover{background:var(--color-bg-subtle)}
        .owner-staff-form{display:grid;gap:12px}
        .owner-staff-guidelines{padding-left:20px;line-height:1.8;margin:0}
        .owner-staff-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;align-items:stretch}
        .owner-staff-grid>.owner-card{height:100%;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between;gap:16px}
        .owner-staff-intro-body,.owner-staff-rules-body{display:grid;gap:10px;align-content:start}
        .owner-staff-intro-list{margin:0;padding-left:20px;line-height:1.7}
        .owner-staff-form .rg-field{margin:0}
        .owner-section-heading{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap}
        @media(max-width:760px){.owner-staff-grid{grid-template-columns:1fr}.desktop-nav{display:none!important}.header-actions{gap:6px!important}}
        /* Owner dashboard layout fixes */
        .rg-navbar.site-header{display:flex;align-items:center;justify-content:space-between;gap:18px;flex-wrap:nowrap}
        .rg-navbar.site-header>.header-start{flex:0 0 auto;min-width:0}
        .rg-navbar.site-header>.desktop-nav{display:flex;align-items:center;justify-content:center;gap:clamp(10px,1.4vw,22px);flex:1 1 auto;min-width:0}
        .rg-navbar.site-header>.header-actions{display:flex;align-items:center;justify-content:flex-end;gap:10px;flex:0 0 auto;min-width:0}
        /* Force the owner profile shortcut to remain visible above shared homepage styles */
        .owner-profile-shortcut-wrap{
            display:flex!important;align-items:center!important;justify-content:center!important;
            flex:0 0 40px!important;width:40px!important;height:40px!important;
            position:relative!important;visibility:visible!important;opacity:1!important;
        }
        .rg-navbar.site-header .header-actions .owner-profile-shortcut{
            display:inline-flex!important;align-items:center!important;justify-content:center!important;
            box-sizing:border-box!important;width:40px!important;height:40px!important;
            min-width:40px!important;min-height:40px!important;flex:0 0 40px!important;
            margin:0!important;padding:0!important;border:2px solid #536fdc!important;
            border-radius:50%!important;background:#536fdc!important;color:#fff!important;
            text-decoration:none!important;visibility:visible!important;opacity:1!important;
            overflow:visible!important;position:relative!important;z-index:5!important;
            cursor:pointer;
        }
        .rg-navbar.site-header .header-actions .owner-profile-shortcut svg{
            display:block!important;visibility:visible!important;opacity:1!important;
            width:22px!important;height:22px!important;min-width:22px!important;
            stroke:#fff!important;fill:none!important;flex:0 0 22px!important;
            pointer-events:none!important;
        }
        .rg-navbar.site-header .header-actions .owner-profile-shortcut:hover{
            background:#354fc2!important;border-color:#354fc2!important;color:#fff!important;
        }
        .owner-main{width:min(100% - 32px,1440px);margin-inline:auto}
        .owner-section{scroll-margin-top:90px}
        .owner-profile-card{display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:12px;min-width:0;text-align:center;padding:24px 18px}
        .owner-profile-avatar{position:relative;display:grid;place-items:center;width:132px;height:132px;flex:0 0 132px;overflow:hidden;border-radius:50%;border:4px solid var(--color-border,#d9deea);background:linear-gradient(135deg,#536fdc,#8298ef);color:#fff;font-size:2rem;font-weight:700;box-shadow:0 5px 18px rgba(35,55,110,.14)}
        .owner-profile-avatar #profile-initials{display:grid;place-items:center;width:100%;height:100%}
        .owner-profile-avatar img{position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:cover;border-radius:50%}
        .owner-profile-avatar img[hidden]{display:none!important}
        .owner-profile-card h3,.owner-profile-card p{margin:0;overflow-wrap:anywhere}
        .owner-profile-card .owner-file-input{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
        .owner-profile-card label[for="profile-image-input"]{cursor:pointer;margin-top:4px}
        .owner-profile-form,.owner-password-form{min-width:0;width:100%;box-sizing:border-box}
        .owner-profile-actions{display:flex;justify-content:flex-end;flex-wrap:wrap;gap:10px}
        .owner-staff-grid>*{min-width:0}
        .owner-table-wrap{max-width:100%;overflow-x:auto}
        .owner-table .rg-btn{padding:6px 12px;font-size:.84rem}

        /* Popup modal styles */
        .owner-modal{position:fixed;inset:0;z-index:1200;display:grid;place-items:center;padding:16px;background:rgba(15,23,42,.58);backdrop-filter:blur(3px)}
        .owner-modal[hidden]{display:none!important}
        .owner-modal-dialog{width:min(100%,540px);max-height:90vh;overflow-y:auto;padding:24px;border:1px solid var(--color-border,#d9deea);border-radius:16px;background:var(--color-bg-surface,#fff);color:var(--color-text-primary,#172033);box-shadow:0 24px 56px rgba(15,23,42,.26)}
        .owner-modal-header{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:16px}
        .owner-modal-title-wrap{display:grid;gap:4px}
        .owner-modal-title-wrap h2{margin:0;font-size:1.25rem}
        .owner-modal-title-wrap p{margin:0;font-size:.92rem;opacity:.85}
        .owner-modal-close{display:inline-grid;place-items:center;width:36px;height:36px;flex:0 0 36px;border:1px solid var(--color-border,#d9deea);border-radius:9px;background:transparent;color:inherit;font-size:1.35rem;line-height:1;cursor:pointer}
        .owner-modal-close:hover{background:var(--color-bg-subtle,#eef2ff)}
        .owner-modal-actions{display:flex;justify-content:flex-end;flex-wrap:wrap;gap:10px;margin-top:6px}
        .owner-profile-menu-list{display:grid;gap:12px;margin:0;padding:0;list-style:none}
        .owner-profile-menu-btn{width:100%;display:flex;align-items:center;justify-content:space-between;gap:14px;padding:15px 16px;border:1px solid var(--color-border,#d9deea);border-radius:12px;background:var(--color-bg-subtle,#f7f8fc);color:inherit;text-align:left;cursor:pointer;transition:border-color .18s ease,background .18s ease,transform .18s ease}
        .owner-profile-menu-btn:hover{border-color:#536fdc;background:#eef2ff;transform:translateY(-1px)}
        .owner-profile-menu-text{display:grid;gap:3px}
        .owner-profile-menu-text strong{font-size:1rem}
        .owner-profile-menu-text span{font-size:.86rem;opacity:.8}
        .owner-profile-menu-arrow{font-size:1.15rem;font-weight:700;opacity:.75}
        .owner-modal-back{display:inline-flex;align-items:center;gap:6px;margin-bottom:14px;padding:6px 10px;border:1px solid var(--color-border,#d9deea);border-radius:8px;background:transparent;color:inherit;font-size:.88rem;cursor:pointer}
        .owner-modal-back:hover{background:var(--color-bg-subtle,#eef2ff)}
        .owner-profile-view[hidden]{display:none!important}
        body.modal-open{overflow:hidden}

        @media(max-width:980px){
            .rg-navbar.site-header{gap:10px}
            .rg-navbar.site-header>.desktop-nav{gap:9px}
            .rg-navbar.site-header>.desktop-nav a{font-size:.84rem}
            .rg-navbar.site-header>.header-actions{gap:7px}
        }
        @media(max-width:760px){
            .rg-navbar.site-header{flex-wrap:wrap;padding-block:10px}
            .rg-navbar.site-header>.header-start{flex:1 1 auto}
            .rg-navbar.site-header>.desktop-nav{display:none!important}
            .rg-navbar.site-header>.header-actions{flex:0 0 auto;margin-left:auto}
            .owner-main{width:min(100% - 24px,1440px)}
            .owner-section-heading{align-items:flex-start}
        }
        @media(max-width:420px){
            .rg-navbar.site-header>.header-actions{gap:5px}
            .rg-navbar.site-header .header-actions .owner-profile-shortcut{width:36px!important;height:36px!important;min-width:36px!important;min-height:36px!important;flex-basis:36px!important}
            .settings-toggle{width:34px;height:34px}
            .language-select{max-width:54px}
            .join-link{padding-inline:8px}
        }
    </style>
</head>
<body class="owner-page">
<header class="rg-navbar site-header">
    <div class="header-start">
        <a class="brand" href="../../index.html" aria-label="RightGuide home">
            <span class="brand-mark" aria-hidden="true">R</span>
            <span>RightGuide <span class="rg-badge rg-badge--info">System Owner</span></span>
        </a>
    </div>
    <nav class="desktop-nav" aria-label="Main navigation">
        <a href="#overview">Overview</a>
        <a href="#performance">Performance</a>
        <a href="#report">Report</a>
        <a href="#costs">Costs</a>
        <a href="#top-voted-resources">Top Resources</a>
        <a href="#staff-management">Manage Staff</a>
    </nav>
    <div class="header-actions">
        <label class="sr-only" for="languageSelector">Language</label>
        <select class="language-select" id="languageSelector" aria-label="Select language">
            <option value="en">EN</option>
            <option value="am">አማ</option>
        </select>
        <div class="settings-wrap">
            <button class="settings-toggle" id="settingsToggle" type="button" aria-label="Page settings" title="Page settings" aria-expanded="false" aria-controls="settingsPanel">⚙</button>
            <section class="settings-panel" id="settingsPanel" aria-label="Page settings" hidden>
                <h2>Page settings</h2>
                <label class="settings-option" for="themeToggle"><span>Dark mode</span><input id="themeToggle" type="checkbox" role="switch"></label>
                <label class="settings-option" for="fontSizeSetting"><span>Text size</span><select id="fontSizeSetting"><option value="normal">Default</option><option value="small">Small</option><option value="large">Large</option></select></label>
                <label class="settings-option" for="motionSetting"><span>Reduce animations</span><input id="motionSetting" type="checkbox"></label>
            </section>
        </div>
        <div class="owner-profile-shortcut-wrap">
            <a class="owner-profile-shortcut" id="headerProfileBtn" href="#profile" aria-label="Go to owner profile" title="Owner profile" aria-haspopup="dialog" aria-controls="ownerProfileModal">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <circle cx="12" cy="8" r="3.5"></circle>
                    <path d="M5 20a7 7 0 0 1 14 0"></path>
                </svg>
            </a>
        </div>
        <a class="join-link" href="../../index.html" data-auth-exit>Exit</a>
    </div>
</header>

<button class="menu-toggle" id="menuToggle" type="button" aria-label="Open menu" aria-controls="siteMenu" aria-expanded="false"><span></span><span></span><span></span></button>
<div class="menu-backdrop" id="menuBackdrop"></div>
<aside class="menu-drawer" id="siteMenu" aria-label="Site menu" aria-hidden="true">
    <div class="drawer-top">
        <a class="brand" href="../../index.html"><span class="brand-mark" aria-hidden="true">R</span><span>RightGuide</span></a>
        <button class="drawer-close" id="menuClose" type="button" aria-label="Close menu">&times;</button>
    </div>
    <span class="drawer-label">Dashboard</span>
    <a class="drawer-link" href="#overview">Overview</a>
    <a class="drawer-link" href="#performance">Performance reports</a>
    <a class="drawer-link" href="#report">Promotion reports</a>
    <a class="drawer-link" href="#costs">System costs</a>
    <a class="drawer-link" href="#top-voted-resources">Top resources</a>
    <a class="drawer-link" href="#staff-management">Staff management</a>
    <span class="drawer-label">RightGuide</span>
    <a class="drawer-link" href="../../index.html#recommendations-title" data-i18n="navExplore">Explore</a>
    <a class="drawer-link" href="../../index.html#recommendHeading" data-i18n="navRecommend">Recommend</a>
    <a class="drawer-link" href="../../index.html#newLanguageHeading" data-i18n="dAddLang">Add language</a>
    <a class="drawer-link" href="../../index.html#featured" data-i18n="dPromotedCh">Promoted channels</a>
    <span class="drawer-label">Accounts</span>
    <a class="drawer-link" id="drawerProfileLink" href="#profile">Your profile</a>
    <span class="drawer-label" data-i18n="lblPromotions">Promotions</span>
    <a class="drawer-link" href="../promotions/promotion-center.html" data-i18n="navPromoCenter">Promotion Center</a>
    <a class="drawer-link" href="../promotions/new-promotion.html" data-i18n="dNewPromoDetails">New promotion details</a>
    <a class="drawer-link" href="../promotions/submit-promotions.html" data-i18n="dSubmitProof">Submit promotion proof</a>
    <span class="drawer-label" data-i18n="lblInfoSupport">Information &amp; support</span>
    <a class="drawer-link" href="../static/contact.html" data-i18n="contact">Contact</a>
    <a class="drawer-link" href="../static/privacy.html" data-i18n="privacy">Privacy</a>
    <a class="drawer-link" href="../static/about.html" data-i18n="aboutUs">About Us</a>
    <a class="drawer-link" href="../static/help.html" data-i18n="helpCenter">Help Center</a>
    <a class="drawer-link" href="../static/promoter-support.html" data-i18n="promoterSupport">Promoter Support</a>
    <a class="drawer-link" href="../static/terms.html" data-i18n="terms">Terms &amp; Conditions</a>
    <div class="drawer-note">Learn together. Share the resources that helped you get there.</div>
</aside>

<main class="rg-page-shell owner-main" id="overview">
    <section class="rg-hero-banner owner-hero" aria-labelledby="owner-title">
        <div>
            <span class="rg-badge rg-badge--info">System owner workspace</span>
            <h1 id="owner-title">Platform overview</h1>
            <p>Monitor platform activity, review business reports, and manage staff accounts.</p>
        </div>
        <div class="owner-hero-meta">
            <span class="rg-badge rg-badge--info" id="report-data-badge">Live database reports</span>
            <span class="rg-badge rg-badge--success">Owner access</span>
        </div>
    </section>

    <section class="owner-card" aria-label="Report date range">
        <form class="owner-report-filter" id="report-range">
            <div class="rg-field"><label class="rg-label" for="date-from">From</label><input class="rg-input" id="date-from" name="dateFrom" type="month" value="<?= $defaultFromMonth ?>" required></div>
            <div class="rg-field"><label class="rg-label" for="date-to">To</label><input class="rg-input" id="date-to" name="dateTo" type="month" value="<?= $defaultToMonth ?>" required></div>
            <button class="rg-btn rg-btn-primary" type="submit" id="apply-report-button">Apply date range</button>
        </form>
        <p class="owner-report-period">Report period: <strong id="period-label">Loading...</strong></p>
        <p class="owner-muted" id="report-status-message" role="status" aria-live="polite"></p>
    </section>

    <section class="owner-stats-grid" aria-label="Key platform metrics">
        <article class="owner-stat"><div class="owner-stat-top"><span class="owner-stat-label">Verified promotion revenue</span><span class="owner-stat-icon">ETB</span></div><div class="owner-stat-value" id="revenue-total">ETB 0</div><div class="owner-stat-note">Paid promotions with verified payments</div></article>
        <article class="owner-stat"><div class="owner-stat-top"><span class="owner-stat-label">New users</span><span class="owner-stat-icon">+</span></div><div class="owner-stat-value" id="new-users-total">0</div><div class="owner-stat-note">Registered during selected period</div></article>
        <article class="owner-stat"><div class="owner-stat-top"><span class="owner-stat-label">Platform engagement</span><span class="owner-stat-icon">↗</span></div><div class="owner-stat-value" id="interactions-total">0</div><div class="owner-stat-note">Resource votes recorded during period</div></article>
        <article class="owner-stat"><div class="owner-stat-top"><span class="owner-stat-label">System costs</span><span class="owner-stat-icon">−</span></div><div class="owner-stat-value" id="cost-total">ETB 0</div><div class="owner-stat-note">Recorded operating costs</div></article>
    </section>

    <section class="owner-section" id="performance" aria-labelledby="performance-title">
        <div class="owner-section-heading"><div><h2 id="performance-title">Monthly platform performance</h2><p>Growth and engagement trends across the selected reporting period.</p></div><span class="rg-badge rg-badge--info">Monthly view</span></div>
        <div class="owner-report-grid">
            <article class="owner-card"><h3 class="owner-panel-title">Monthly engagement</h3><p class="owner-panel-copy">Recorded resource votes by month</p>
                <div class="owner-chart" id="engagement-chart" role="img" aria-label="Monthly platform engagement"></div>
                <span class="owner-muted">Counts recorded votes from the database.</span>
            </article>
            <article class="owner-card"><h3 class="owner-panel-title">Community growth</h3><p class="owner-panel-copy">Registered user growth by month</p>
                <ul class="owner-growth-list" id="growth-list"></ul>
            </article>
        </div>
    </section>

    <section class="owner-section" id="report" aria-labelledby="monthly-report-title">
        <article class="owner-card"><h3 class="owner-panel-title" id="monthly-report-title">Monthly report</h3><p class="owner-panel-copy">Read-only summary of user growth, engagement, verified revenue, and system costs.</p>
            <div class="owner-table-wrap"><table class="rg-table owner-table"><thead><tr><th>Month</th><th>New users</th><th>Votes</th><th>Verified revenue</th><th>System costs</th></tr></thead><tbody id="monthly-report-rows">
                <tr><td colspan="5">Loading monthly report...</td></tr>
            </tbody></table></div>
        </article>
    </section>

    <section class="owner-section" id="promotions" aria-labelledby="promotions-title">
        <div class="owner-section-heading"><div><h2 id="promotions-title">Promotion revenue report</h2><p>Only verified promotion payments count as cash revenue.</p></div><span class="rg-badge rg-badge--success">Read-only</span></div>
        <article class="owner-card"><div class="owner-table-wrap"><table class="rg-table owner-table"><thead><tr><th>Promotion / resource</th><th>Placement</th><th>Type</th><th>Payment status</th><th>Fee</th><th>Requested</th></tr></thead><tbody id="promotion-report-rows">
            <tr><td colspan="6">Loading promotion report...</td></tr>
        </tbody></table></div><p class="owner-muted">Points-based placements are separate and do not count as cash revenue.</p></article>
    </section>

    <section class="owner-section" id="costs" aria-labelledby="costs-title">
        <div class="owner-section-heading"><div><h2 id="costs-title">System costs</h2><p>Recorded operating costs for the selected period.</p></div><span class="rg-badge rg-badge--info" id="costs-status-badge">Database source</span></div>
        <div class="owner-cost-grid">
            <article class="owner-card"><h3 class="owner-panel-title">Cost breakdown</h3><ul class="owner-cost-list" id="cost-breakdown-list">
                <li class="owner-muted">Loading system costs...</li>
            </ul></article>
            <article class="owner-card"><span class="rg-badge rg-badge--info" id="net-period-label">Selected period</span><h3 class="owner-panel-title">Revenue after system costs</h3><div class="owner-net-value" id="net-total">ETB 0</div><p class="owner-panel-copy">Calculated from verified promotion revenue minus recorded system costs.</p></article>
        </div>
        <div class="owner-note" id="system-costs-note" hidden></div>
    </section>

    <section class="owner-section" id="top-voted-resources" aria-labelledby="top-resources-title">
        <div class="owner-section-heading"><div><h2 id="top-resources-title">Top-voted resources</h2><p>Most popular published resources during the selected reporting period.</p></div><span class="rg-badge rg-badge--info">Read-only</span></div>
        <article class="owner-card"><div class="owner-table-wrap"><table class="rg-table owner-table"><thead><tr><th>Rank</th><th>Resource</th><th>Topic</th><th>Votes</th></tr></thead><tbody id="top-resources-rows">
            <tr><td colspan="4">Loading top-voted resources...</td></tr>
        </tbody></table></div></article>
    </section>

    <section class="owner-section" id="staff-management" aria-labelledby="staff-management-title">
        <div class="owner-section-heading"><div><h2 id="staff-management-title">Staff management</h2><p>Create and review the staff accounts that help operate RightGuide.</p></div><span class="rg-badge rg-badge--info">Owner only</span></div>
        <div class="owner-staff-grid">
            <article class="owner-card">
                <div class="owner-staff-intro-body">
                    <h3 class="owner-panel-title">Create a staff account</h3>
                    <p class="owner-panel-copy">Invite trusted administrators and support agents to help moderate resources and assist learners.</p>
                    <ul class="owner-staff-intro-list">
                        <li>Assign an Administrator or Customer Support Agent role.</li>
                        <li>Staff members sign in with their email and complete email verification.</li>
                        <li>Use the popup form to issue temporary credentials safely.</li>
                    </ul>
                </div>
                <div>
                    <button class="rg-btn rg-btn-primary" id="open-staff-modal-button" type="button" aria-haspopup="dialog" aria-controls="staffCreateModal">Create staff account</button>
                </div>
            </article>
            <article class="owner-card">
                <div class="owner-staff-rules-body">
                    <h3 class="owner-panel-title">Staff account rules</h3>
                    <ul class="owner-staff-guidelines">
                        <li>Only an authenticated System Owner may create staff accounts.</li>
                        <li>Allowed roles: Administrator and Customer Support Agent.</li>
                        <li>Staff sign-in requires email-based one-time verification.</li>
                        <li>This form cannot create or promote another Owner account.</li>
                    </ul>
                </div>
                <div class="owner-note">Never send temporary passwords through public channels. Provide credentials securely.</div>
            </article>
        </div>
        <article class="owner-card"><div class="owner-section-heading"><div><h3 class="owner-panel-title">Staff accounts</h3><p class="owner-panel-copy">Current staff accounts operating RightGuide.</p></div><button class="rg-btn rg-btn-secondary" id="refresh-staff-button" type="button">Refresh list</button></div>
            <div class="owner-table-wrap"><table class="rg-table owner-table"><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Created</th><th>Actions</th></tr></thead><tbody id="staff-list">
                <tr><td colspan="6">Loading staff accounts...</td></tr>
            </tbody></table></div>
        </article>
    </section>

    <div class="owner-note">Reports and staff management operations are loaded from authenticated, Owner-authorized database APIs.</div>
</main>

<!-- Staff Creation Popup Modal -->
<div class="owner-modal" id="staffCreateModal" role="dialog" aria-modal="true" aria-labelledby="staffModalTitle" hidden>
    <div class="owner-modal-dialog">
        <div class="owner-modal-header">
            <div class="owner-modal-title-wrap">
                <h2 id="staffModalTitle">Create a staff account</h2>
                <p>Staff members sign in with their email and complete email verification.</p>
            </div>
            <button class="owner-modal-close" id="closeStaffModalBtn" type="button" aria-label="Close staff creation dialog">&times;</button>
        </div>
        <form class="owner-staff-form" id="staff-create-form">
            <div class="rg-field"><label class="rg-label" for="staff-full-name">Full name</label><input class="rg-input" id="staff-full-name" name="name" type="text" maxlength="150" autocomplete="name" required></div>
            <div class="rg-field"><label class="rg-label" for="staff-email">Email address</label><input class="rg-input" id="staff-email" name="email" type="email" maxlength="254" autocomplete="email" required></div>
            <div class="rg-field"><label class="rg-label" for="staff-password">Temporary password</label><input class="rg-input" id="staff-password" name="password" type="password" minlength="12" autocomplete="new-password" required><span class="owner-muted">At least 12 characters. Do not reuse your password.</span></div>
            <div class="rg-field"><label class="rg-label" for="staff-role">Staff role</label><select class="rg-input" id="staff-role" name="role" required><option value="admin">Administrator</option><option value="customer_support_agent">Customer Support Agent</option></select></div>
            <div class="owner-modal-actions">
                <button class="rg-btn rg-btn-secondary" id="cancelStaffModalBtn" type="button">Cancel</button>
                <button class="rg-btn rg-btn-primary" id="create-staff-button" type="submit">Create staff account</button>
            </div>
            <p class="owner-muted" id="staff-form-message" role="status" aria-live="polite"></p>
        </form>
    </div>
</div>

<!-- Owner Profile Popup Modal -->
<div class="owner-modal" id="ownerProfileModal" role="dialog" aria-modal="true" aria-labelledby="profileModalTitle" hidden>
    <div class="owner-modal-dialog">
        <div class="owner-modal-header">
            <div class="owner-modal-title-wrap">
                <h2 id="profileModalTitle">Owner profile</h2>
                <p>Manage your account information and profile image.</p>
            </div>
            <button class="owner-modal-close" id="closeProfileModalBtn" type="button" aria-label="Close owner profile dialog">&times;</button>
        </div>

        <!-- Step 1: Three-item option list -->
        <div class="owner-profile-view" id="profileMenuView">
            <ul class="owner-profile-menu-list" aria-label="Owner profile options">
                <li>
                    <button class="owner-profile-menu-btn" type="button" data-profile-target="profileCurrentView">
                        <span class="owner-profile-menu-text">
                            <strong>Current profile</strong>
                            <span>View your account information and profile image</span>
                        </span>
                        <span class="owner-profile-menu-arrow" aria-hidden="true">→</span>
                    </button>
                </li>
                <li>
                    <button class="owner-profile-menu-btn" type="button" data-profile-target="profileUpdateView">
                        <span class="owner-profile-menu-text">
                            <strong>Profile update</strong>
                            <span>Edit your full name and username</span>
                        </span>
                        <span class="owner-profile-menu-arrow" aria-hidden="true">→</span>
                    </button>
                </li>
                <li>
                    <button class="owner-profile-menu-btn" type="button" data-profile-target="profilePasswordView">
                        <span class="owner-profile-menu-text">
                            <strong>Password change</strong>
                            <span>Use your current password and choose a new one</span>
                        </span>
                        <span class="owner-profile-menu-arrow" aria-hidden="true">→</span>
                    </button>
                </li>
            </ul>
        </div>

        <!-- Option 1: Current profile -->
        <div class="owner-profile-view" id="profileCurrentView" hidden>
            <button class="owner-modal-back" type="button" data-profile-back>← Back to options</button>
            <article class="owner-card owner-profile-card">
                <div class="owner-profile-avatar" id="profile-avatar"><span id="profile-initials"><?= $ownerInitials ?></span><img id="profile-image" alt="Owner profile photo" hidden></div>
                <h3 id="profile-display-name"><?= $ownerName ?></h3>
                <p id="profile-display-username"><?= $ownerUsername !== '' ? '@' . $ownerUsername : '' ?></p>
                <span class="rg-badge rg-badge--info">Private account</span>
                <label class="rg-btn rg-btn-secondary" for="profile-image-input">Choose profile image</label>
                <input class="owner-file-input" id="profile-image-input" type="file" accept="image/png,image/jpeg,image/webp">
                <span class="owner-muted">PNG, JPG, or WebP · maximum 5 MB</span>
                <span class="owner-muted" id="profile-image-message" role="status" aria-live="polite"></span>
            </article>
        </div>

        <!-- Option 2: Profile update -->
        <div class="owner-profile-view" id="profileUpdateView" hidden>
            <button class="owner-modal-back" type="button" data-profile-back>← Back to options</button>
            <form class="owner-card owner-profile-form" id="profile-form">
                <div class="rg-field"><label class="rg-label" for="owner-full-name">Full name</label><input class="rg-input" id="owner-full-name" name="name" type="text" value="<?= $ownerName ?>" autocomplete="name" maxlength="150" required></div>
                <div class="rg-field"><label class="rg-label" for="owner-username">Username</label><input class="rg-input" id="owner-username" name="username" type="text" value="<?= $ownerUsername ?>" autocomplete="username" minlength="3" maxlength="30"></div>
                <div class="owner-profile-actions"><button class="rg-btn rg-btn-primary" id="save-profile-button" type="submit">Save profile</button></div>
                <p class="owner-muted" id="profile-form-message" role="status" aria-live="polite"></p>
            </form>
        </div>

        <!-- Option 3: Password change -->
        <div class="owner-profile-view" id="profilePasswordView" hidden>
            <button class="owner-modal-back" type="button" data-profile-back>← Back to options</button>
            <form class="owner-card owner-password-form" id="password-form">
                <h3 class="owner-panel-title">Change password</h3>
                <p class="owner-panel-copy">Use your current password and choose a new one.</p>
                <div class="rg-field"><label class="rg-label" for="current-password">Current password</label><input class="rg-input" id="current-password" name="currentPassword" type="password" autocomplete="current-password" required></div>
                <div class="rg-field"><label class="rg-label" for="new-password">New password</label><input class="rg-input" id="new-password" name="newPassword" type="password" autocomplete="new-password" minlength="8" required></div>
                <div class="rg-field"><label class="rg-label" for="confirm-password">Confirm new password</label><input class="rg-input" id="confirm-password" name="confirmPassword" type="password" autocomplete="new-password" minlength="8" required></div>
                <button class="rg-btn rg-btn-primary" id="change-password-button" type="submit">Change password</button>
                <p class="owner-muted" id="password-form-message" role="status" aria-live="polite"></p>
            </form>
        </div>
    </div>
</div>

<div class="owner-toast" id="owner-toast" role="status" aria-live="polite" hidden></div>
<footer class="page-wrap rg-footer site-footer">
    <span>© 2026 RightGuide · Learn together, grow together.</span>
    <nav class="footer-links" aria-label="Footer navigation"><a href="../static/about.html">About</a><a href="../static/help.html">Help</a><a href="../static/contact.html">Contact</a><a href="../static/privacy.html">Privacy</a><a href="../static/terms.html">Terms &amp; Conditions</a></nav>
</footer>

<script src="../../js/homepage.js" defer></script>
<script src="../../js/owner-dashbord.js" defer></script>
<script>
(() => {
    const root = document.documentElement;
    const $ = id => document.getElementById(id);
    const settingsToggle = $('settingsToggle');
    const settingsPanel = $('settingsPanel');

    settingsToggle?.addEventListener('click', () => {
        const open = settingsPanel.hidden;
        settingsPanel.hidden = !open;
        settingsToggle.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('click', event => {
        if (settingsPanel && !event.target.closest('.settings-wrap')) {
            settingsPanel.hidden = true;
            settingsToggle?.setAttribute('aria-expanded', 'false');
        }
    });

    try {
        const theme = localStorage.getItem('rightguide-theme') || 'light';
        const font = localStorage.getItem('rightguide-font-size') || 'normal';
        const motion = localStorage.getItem('rightguide-reduce-motion') === 'true';
        root.dataset.theme = theme;
        root.dataset.fontSize = font;
        root.dataset.reduceMotion = String(motion);
        $('themeToggle').checked = theme === 'dark';
        $('fontSizeSetting').value = font;
        $('motionSetting').checked = motion;
    } catch (error) {
        root.dataset.theme = 'light';
        root.dataset.fontSize = 'normal';
        root.dataset.reduceMotion = 'false';
    }

    $('themeToggle')?.addEventListener('change', event => {
        const value = event.target.checked ? 'dark' : 'light';
        root.dataset.theme = value;
        try { localStorage.setItem('rightguide-theme', value); } catch (error) {}
    });
    $('fontSizeSetting')?.addEventListener('change', event => {
        root.dataset.fontSize = event.target.value;
        try { localStorage.setItem('rightguide-font-size', event.target.value); } catch (error) {}
    });
    $('motionSetting')?.addEventListener('change', event => {
        root.dataset.reduceMotion = String(event.target.checked);
        try { localStorage.setItem('rightguide-reduce-motion', String(event.target.checked)); } catch (error) {}
    });

    /* Popup Modal Controls: Staff Creation & Owner Profile */
    const staffModal = $('staffCreateModal');
    const openStaffBtn = $('open-staff-modal-button');
    const closeStaffBtn = $('closeStaffModalBtn');
    const cancelStaffBtn = $('cancelStaffModalBtn');

    const profileModal = $('ownerProfileModal');
    const headerProfileBtn = $('headerProfileBtn');
    const drawerProfileLink = $('drawerProfileLink');
    const closeProfileBtn = $('closeProfileModalBtn');
    const profileViews = Array.from(document.querySelectorAll('.owner-profile-view'));

    function syncBodyScroll() {
        const anyOpen = (staffModal && !staffModal.hidden) || (profileModal && !profileModal.hidden);
        document.body.classList.toggle('modal-open', anyOpen);
    }

    function openStaffModal() {
        if (!staffModal) return;
        staffModal.hidden = false;
        syncBodyScroll();
        $('staff-full-name')?.focus();
    }

    function closeStaffModal() {
        if (!staffModal) return;
        staffModal.hidden = true;
        syncBodyScroll();
        openStaffBtn?.focus();
    }

    function showProfileView(viewId) {
        profileViews.forEach(view => {
            view.hidden = view.id !== viewId;
        });
    }

    function openProfileModal() {
        if (!profileModal) return;
        showProfileView('profileMenuView');
        profileModal.hidden = false;
        syncBodyScroll();
        profileModal.querySelector('.owner-profile-menu-btn')?.focus();
    }

    function closeProfileModal() {
        if (!profileModal) return;
        profileModal.hidden = true;
        syncBodyScroll();
    }

    openStaffBtn?.addEventListener('click', openStaffModal);
    closeStaffBtn?.addEventListener('click', closeStaffModal);
    cancelStaffBtn?.addEventListener('click', closeStaffModal);
    staffModal?.addEventListener('click', event => {
        if (event.target === staffModal) closeStaffModal();
    });

    headerProfileBtn?.addEventListener('click', event => {
        event.preventDefault();
        openProfileModal();
    });

    drawerProfileLink?.addEventListener('click', event => {
        event.preventDefault();
        $('menuClose')?.click();
        openProfileModal();
    });

    closeProfileBtn?.addEventListener('click', closeProfileModal);
    profileModal?.addEventListener('click', event => {
        if (event.target === profileModal) closeProfileModal();
    });

    document.querySelectorAll('[data-profile-target]').forEach(btn => {
        btn.addEventListener('click', () => {
            showProfileView(btn.getAttribute('data-profile-target'));
        });
    });

    document.querySelectorAll('[data-profile-back]').forEach(btn => {
        btn.addEventListener('click', () => {
            showProfileView('profileMenuView');
        });
    });

    document.addEventListener('keydown', event => {
        if (event.key !== 'Escape') return;
        if (staffModal && !staffModal.hidden) closeStaffModal();
        if (profileModal && !profileModal.hidden) closeProfileModal();
    });

    /* Full-page English <-> Amharic translation */
    const am = {
        'Owner Dashboard | RightGuide': 'የባለቤት ዳሽቦርድ | RightGuide',
        'System Owner': 'የስርዓት ባለቤት',
        'Overview': 'አጠቃላይ እይታ',
        'Performance': 'አፈጻጸም',
        'Report': 'ሪፖርት',
        'Costs': 'ወጪዎች',
        'Top Resources': 'ከፍተኛ ምንጮች',
        'Manage Staff': 'ሰራተኞችን ያስተዳድሩ',
        'Page settings': 'የገጽ ቅንብሮች',
        'Dark mode': 'ጨለማ ሁነታ',
        'Text size': 'የጽሑፍ መጠን',
        'Default': 'መደበኛ',
        'Small': 'ትንሽ',
        'Large': 'ትልቅ',
        'Reduce animations': 'እንቅስቃሴዎችን ቀንስ',
        'Exit': 'ውጣ',
        'Dashboard': 'ዳሽቦርድ',
        'Performance reports': 'የአፈጻጸም ሪፖርቶች',
        'Promotion reports': 'የማስተዋወቂያ ሪፖርቶች',
        'System costs': 'የስርዓት ወጪዎች',
        'Top resources': 'ከፍተኛ ምንጮች',
        'Staff management': 'የሰራተኞች አስተዳደር',
        'Explore': 'ያስሱ',
        'Recommend': 'ይምከሩ',
        'Add language': 'ቋንቋ ያክሉ',
        'Promoted channels': 'የተስተዋወቁ ቻናሎች',
        'Accounts': 'መለያዎች',
        'Your profile': 'መገለጫዎ',
        'Promotions': 'ማስተዋወቂያዎች',
        'Promotion Center': 'የማስተዋወቂያ ማዕከል',
        'New promotion details': 'አዲስ የማስተዋወቂያ ዝርዝሮች',
        'Submit promotion proof': 'የማስተዋወቂያ ማረጋገጫ ያስገቡ',
        'Information & support': 'መረጃ እና ድጋፍ',
        'Contact': 'ያግኙን',
        'Privacy': 'ግላዊነት',
        'About Us': 'ስለ እኛ',
        'Help Center': 'የእርዳታ ማዕከል',
        'Promoter Support': 'የአስተዋዋቂ ድጋፍ',
        'Terms & Conditions': 'ውሎች እና ሁኔታዎች',
        'Learn together. Share the resources that helped you get there.': 'በጋራ ይማሩ። እዚያ ለመድረስ የረዱዎትን ምንጮች ያጋሩ።',
        'System owner workspace': 'የስርዓት ባለቤት የስራ ቦታ',
        'Platform overview': 'የመድረክ አጠቃላይ እይታ',
        'Monitor platform activity, review business reports, and manage staff accounts.': 'የመድረኩን እንቅስቃሴ ይቆጣጠሩ፣ የንግድ ሪፖርቶችን ይገምግሙ እና የሰራተኞች መለያዎችን ያስተዳድሩ።',
        'Demo report data': 'የማሳያ ሪፖርት መረጃ',
        'Owner access': 'የባለቤት መዳረሻ',
        'From': 'ከ',
        'To': 'እስከ',
        'Apply date range': 'የቀን ክልል ይተግብሩ',
        'Report period:': 'የሪፖርት ጊዜ:',
        'July 2026 – December 2026': 'ሐምሌ 2026 – ታኅሣሥ 2026',
        'Verified promotion revenue': 'የተረጋገጠ የማስተዋወቂያ ገቢ',
        'Paid promotions with verified payments': 'ክፍያቸው የተረጋገጠ የሚከፈልባቸው ማስተዋወቂያዎች',
        'New users': 'አዲስ ተጠቃሚዎች',
        'Registered during selected period': 'በተመረጠው ጊዜ ውስጥ የተመዘገቡ',
        'Platform interactions': 'የመድረክ መስተጋብሮች',
        'Votes, searches, and resource views': 'ድምፆች፣ ፍለጋዎች እና የምንጭ እይታዎች',
        'Estimated system costs': 'የተገመቱ የስርዓት ወጪዎች',
        'Illustrative operating-cost estimate': 'ማሳያ የስራ ማስኬጃ ወጪ ግምት',
        'Monthly platform performance': 'ወርሃዊ የመድረክ አፈጻጸም',
        'Growth and engagement trends across the selected reporting period.': 'በተመረጠው የሪፖርት ጊዜ ውስጥ የእድገት እና የተሳትፎ አዝማሚያዎች።',
        'Monthly view': 'ወርሃዊ እይታ',
        'Monthly engagement': 'ወርሃዊ ተሳትፎ',
        'Jul': 'ሐምሌ',
        'Aug': 'ነሐሴ',
        'Sep': 'መስከረም',
        'Oct': 'ጥቅምት',
        'Nov': 'ኅዳር',
        'Dec': 'ታኅሣሥ',
        'Community growth': 'የማህበረሰብ እድገት',
        'Registered user growth by month': 'የተመዘገቡ ተጠቃሚዎች እድገት በወር',
        'July': 'ሐምሌ',
        'August': 'ነሐሴ',
        'September': 'መስከረም',
        'October': 'ጥቅምት',
        'November': 'ኅዳር',
        'December': 'ታኅሣሥ',
        'Monthly report': 'ወርሃዊ ሪፖርት',
        'Read-only summary of user growth, engagement, verified revenue, and system costs.': 'የተጠቃሚ እድገት፣ ተሳትፎ፣ የተረጋገጠ ገቢ እና የስርዓት ወጪዎች ለንባብ ብቻ ማጠቃለያ።',
        'Month': 'ወር',
        'Verified revenue': 'የተረጋገጠ ገቢ',
        'System costs': 'የስርዓት ወጪዎች',
        'Promotion revenue report': 'የማስተዋወቂያ ገቢ ሪፖርት',
        'Only verified promotion payments count as cash revenue.': 'የተረጋገጡ የማስተዋወቂያ ክፍያዎች ብቻ እንደ ጥሬ ገንዘብ ገቢ ይቆጠራሉ።',
        'Read-only': 'ለንባብ ብቻ',
        'Promotion / resource': 'ማስተዋወቂያ / ምንጭ',
        'Placement': 'የማስቀመጫ ቦታ',
        'Type': 'ዓይነት',
        'Payment status': 'የክፍያ ሁኔታ',
        'Fee': 'ክፍያ',
        'Requested': 'የተጠየቀበት ቀን',
        'Paid': 'የተከፈለበት',
        'Verified': 'ተረጋግጧል',
        'Points redemption': 'በነጥብ የተወሰደ',
        'Approved · no payment': 'ጸድቋል · ክፍያ የለም',
        'Awaiting verification': 'ማረጋገጫ በመጠበቅ ላይ',
        'Not counted': 'አልተቆጠረም',
        'Points-based placements are separate and do not count as cash revenue.': 'በነጥብ የሚደረጉ ማስተዋወቂያዎች የተለዩ ናቸው እና እንደ ጥሬ ገንዘብ ገቢ አይቆጠሩም።',
        'Selected period': 'የተመረጠው ጊዜ',
        'Top-voted resources': 'ከፍተኛ ድምፅ ያገኙ ምንጮች',
        'Rank': 'ደረጃ',
        'Resource': 'ምንጭ',
        'Topic': 'ርዕስ',
        'Votes': 'ድምፆች',
        'Create and review the staff accounts that help operate RightGuide.': 'RightGuide ን ለማስኬድ የሚረዱ የሰራተኛ መለያዎችን ይፍጠሩ እና ይገምግሙ።',
        'Owner only': 'ባለቤት ብቻ',
        'Create a staff account': 'የሰራተኛ መለያ ይፍጠሩ',
        'Invite trusted administrators and support agents to help moderate resources and assist learners.': 'ምንጮችን ለመቆጣጠር እና ተማሪዎችን ለመርዳት የታመኑ አስተዳዳሪዎችን እና የድጋፍ ሰራተኞችን ይጋብዙ።',
        'Assign an Administrator or Customer Support Agent role.': 'የአስተዳዳሪ ወይም የደንበኛ ድጋፍ ሰራተኛ ሚና ይመድቡ።',
        'Staff members sign in with their email and complete email verification.': 'ሰራተኞች በኢሜይላቸው ይገባሉ እና የኢሜይል ማረጋገጫ ያጠናቅቃሉ።',
        'Use the popup form to issue temporary credentials safely.': 'ጊዜያዊ የመግቢያ መረጃዎችን በደህንነት ለመስጠት ብቅ ባይ ቅጹን ይጠቀሙ።',
        'Create staff account': 'የሰራተኛ መለያ ይፍጠሩ',
        'Staff account rules': 'የሰራተኛ መለያ ደንቦች',
        'Only an authenticated System Owner may create staff accounts.': 'የተረጋገጠ የስርዓት ባለቤት ብቻ የሰራተኛ መለያዎችን መፍጠር ይችላል።',
        'Allowed roles: Administrator and Customer Support Agent.': 'የተፈቀዱ ሚናዎች፡ አስተዳዳሪ እና የደንበኛ ድጋፍ ሰራተኛ።',
        'Staff sign-in requires email-based one-time verification.': 'የሰራተኛ መግቢያ በኢሜይል ላይ የተመሠረተ የአንድ ጊዜ ማረጋገጫ ይፈልጋል።',
        'This form cannot create or promote another Owner account.': 'ይህ ቅጽ ሌላ የባለቤት መለያ መፍጠር ወይም ማሳደግ አይችልም።',
        'Never send temporary passwords through public channels. Provide credentials securely.': 'ጊዜያዊ የይለፍ ቃሎችን በህዝብ መድረኮች በፍጹም አይላኩ። መረጃዎችን በደህንነት ያስተላልፉ።',
        'Staff accounts': 'የሰራተኞች መለያዎች',
        'Current staff accounts operating RightGuide.': 'RightGuide ን የሚያስኬዱ የአሁኑ የሰራተኞች መለያዎች።',
        'Refresh list': 'ዝርዝሩን ያድሱ',
        'Name': 'ስም',
        'Email': 'ኢሜይል',
        'Role': 'ሚና',
        'Status': 'ሁኔታ',
        'Created': 'የተፈጠረበት',
        'Actions': 'እርምጃዎች',
        'Administrator': 'አስተዳዳሪ',
        'Customer Support Agent': 'የደንበኛ ድጋፍ ሰራተኛ',
        'Active': 'ንቁ',
        'Inactive': 'ቦዝኗል',
        'Activate': 'አንቃ',
        'Deactivate': 'አቦዝን',
        'Full name': 'ሙሉ ስም',
        'Email address': 'የኢሜይል አድራሻ',
        'Temporary password': 'ጊዜያዊ የይለፍ ቃል',
        'At least 12 characters. Do not reuse your password.': 'ቢያንስ 12 ቁምፊዎች። የራስዎን የይለፍ ቃል እንደገና አይጠቀሙ።',
        'Staff role': 'የሰራተኛ ሚና',
        'Cancel': 'ሰርዝ',
        'Owner profile': 'የባለቤት መገለጫ',
        'Manage your account information and profile image.': 'የመለያ መረጃዎን እና የመገለጫ ምስልዎን ያስተዳድሩ።',
        'Current profile': 'የአሁኑ መገለጫ',
        'View your account information and profile image': 'የመለያ መረጃዎን እና የመገለጫ ምስልዎን ይመልከቱ',
        'Profile update': 'መገለጫ አዘምን',
        'Edit your full name and username': 'ሙሉ ስምዎን እና የተጠቃሚ ስምዎን ያስተካክሉ',
        'Password change': 'የይለፍ ቃል ቀይር',
        'Use your current password and choose a new one': 'የአሁኑን የይለፍ ቃልዎን ይጠቀሙ እና አዲስ ይምረጡ',
        '← Back to options': '← ወደ አማራጮች ተመለስ',
        'Private account': 'የግል መለያ',
        'Choose profile image': 'የመገለጫ ምስል ይምረጡ',
        'PNG, JPG, or WebP · maximum 5 MB': 'PNG፣ JPG ወይም WebP · ከፍተኛው 5 ሜባ',
        'Username': 'የተጠቃሚ ስም',
        'Change password': 'የይለፍ ቃል ይቀይሩ',
        'Use your current password and choose a new one.': 'የአሁኑን የይለፍ ቃልዎን ይጠቀሙ እና አዲስ ይምረጡ።',
        'Current password': 'የአሁኑ የይለፍ ቃል',
        'New password': 'አዲስ የይለፍ ቃል',
        'Confirm new password': 'አዲሱን የይለፍ ቃል ያረጋግጡ',
        '© 2026 RightGuide · Learn together, grow together.': '© 2026 RightGuide · በጋራ ይማሩ፣ በጋራ ያድጉ።',
        'About': 'ስለ እኛ',
        'Help': 'እርዳታ',
        'Language': 'ቋንቋ'
    };
    const en = Object.fromEntries(Object.entries(am).map(([key, value]) => [value, key]));
    const normalizedAm = Object.fromEntries(Object.entries(am).map(([k, v]) => [k.replace(/\s+/g, ' ').trim(), v]));
    const normalizedEn = Object.fromEntries(Object.entries(en).map(([k, v]) => [k.replace(/\s+/g, ' ').trim(), v]));

    function translatePage(language) {
        const dictionary = language === 'am' ? normalizedAm : normalizedEn;
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        let node;
        while ((node = walker.nextNode())) {
            const raw = node.nodeValue;
            const trimmed = raw.replace(/\s+/g, ' ').trim();
            if (trimmed && dictionary[trimmed]) {
                const leading = raw.match(/^\s*/)[0];
                const trailing = raw.match(/\s*$/)[0];
                node.nodeValue = leading + dictionary[trimmed] + trailing;
            }
        }
        document.querySelectorAll('[aria-label], [title]').forEach(el => {
            ['aria-label', 'title'].forEach(attr => {
                const val = el.getAttribute(attr);
                if (val && dictionary[val.trim()]) {
                    el.setAttribute(attr, dictionary[val.trim()]);
                }
            });
        });
        if (dictionary[document.title]) {
            document.title = dictionary[document.title];
        }
        document.documentElement.lang = language;
        const selector = $('languageSelector');
        if (selector) selector.value = language;
    }

    const languageSelector = $('languageSelector');
    let currentLanguage = 'en';
    try {
        const saved = localStorage.getItem('rightguide-language');
        if (saved === 'am' || saved === 'en') currentLanguage = saved;
    } catch (error) {}
    languageSelector.value = currentLanguage;

    window.addEventListener('DOMContentLoaded', () => {
        if (currentLanguage === 'am') translatePage('am');
    });
    if (currentLanguage === 'am') translatePage('am');

    languageSelector.addEventListener('change', () => {
        currentLanguage = languageSelector.value === 'am' ? 'am' : 'en';
        setTimeout(() => translatePage(currentLanguage), 0);
        try { localStorage.setItem('rightguide-language', currentLanguage); } catch (error) {}
    });
})();
</script>
<script src="../../js/auth-exit.js" defer></script>
</body>
</html>