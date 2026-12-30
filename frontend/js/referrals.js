/* =========================================================
   RIGHTGUIDE — POINTS-BASED FREE PROMOTION
   Database-connected promoter workflow
   ========================================================= */

(() => {
    "use strict";

    const REQUIRED_POINTS = 20;
    const API = "/api";

    let csrfToken = "";
    let availablePoints = 0;
    let isLoading = false;

    const getElement = (id) => document.getElementById(id);

    async function apiRequest(url, options = {}) {
        const response = await fetch(`${API}${url}`, {
            credentials: "same-origin",
            ...options,
            headers: {
                Accept: "application/json",
                ...(options.body ? { "Content-Type": "application/json" } : {}),
                ...(csrfToken ? { "X-CSRF-Token": csrfToken } : {}),
                ...(options.headers || {})
            }
        });

        let result = {};
        try {
            result = await response.json();
        } catch {
            throw new Error("The server returned an invalid response.");
        }

        if (!response.ok || result.success === false) {
            throw new Error(
                result.message || `Request failed (${response.status}).`
            );
        }

        return result;
    }

    function showStatus(message, isError = false) {
        const status = getElement("referralHistoryStatus");
        if (!status) return;

        status.textContent = message;
        status.hidden = !message;
        status.classList.toggle("referral-status-msg--error", isError);
    }

    function getRequestData(result) {
        return result?.data || result;
    }

    /* ---------------------------------------------------------
       SETTINGS — preserves theme, font-size and motion settings
       --------------------------------------------------------- */

    function initSettings() {
        const root = document.documentElement;

        const settingsToggle = getElement("settingsToggle");
        const settingsPanel = getElement("settingsPanel");
        const themeToggle = getElement("themeToggle");
        const fontSizeSetting = getElement("fontSizeSetting");
        const motionSetting = getElement("motionSetting");

        const savedTheme = localStorage.getItem("rightguide-theme") || "light";
        const savedFontSize =
            localStorage.getItem("rightguide-font-size") || "medium";
        const savedMotion =
            localStorage.getItem("rightguide-reduce-motion") === "true";

        root.dataset.theme = savedTheme;
        root.dataset.fontSize = savedFontSize;
        root.dataset.reduceMotion = String(savedMotion);

        if (themeToggle) {
            themeToggle.checked = savedTheme === "dark";
        }

        if (fontSizeSetting) {
            fontSizeSetting.value = savedFontSize;
        }

        if (motionSetting) {
            motionSetting.checked = savedMotion;
        }

        settingsToggle?.addEventListener("click", () => {
            if (!settingsPanel) return;

            const isOpen = settingsPanel.classList.toggle("is-open");
            settingsToggle.setAttribute("aria-expanded", String(isOpen));
        });

        document.addEventListener("click", (event) => {
            if (
                settingsPanel &&
                settingsToggle &&
                !settingsPanel.contains(event.target) &&
                !settingsToggle.contains(event.target)
            ) {
                settingsPanel.classList.remove("is-open");
                settingsToggle.setAttribute("aria-expanded", "false");
            }
        });

        themeToggle?.addEventListener("change", () => {
            const theme = themeToggle.checked ? "dark" : "light";
            root.dataset.theme = theme;
            localStorage.setItem("rightguide-theme", theme);
        });

        fontSizeSetting?.addEventListener("change", () => {
            const size = fontSizeSetting.value;
            root.dataset.fontSize = size;
            localStorage.setItem("rightguide-font-size", size);
        });

        motionSetting?.addEventListener("change", () => {
            const reduceMotion = motionSetting.checked;
            root.dataset.reduceMotion = String(reduceMotion);
            localStorage.setItem(
                "rightguide-reduce-motion",
                String(reduceMotion)
            );
        });
    }

    /* ---------------------------------------------------------
       POINTS BALANCE
       --------------------------------------------------------- */

    function updateEligibilityDisplay() {
        const pointsElement = getElement("availablePointsValue");
        const requiredElement = getElement("requiredPointsValue");
        const eligibilityElement = getElement("eligibilityStatusValue");
        const submitButton = getElement("referralPromoForm")
            ?.querySelector('[type="submit"]');

        if (pointsElement) {
            pointsElement.textContent = `${availablePoints} pts`;
        }

        if (requiredElement) {
            requiredElement.textContent = `${REQUIRED_POINTS} pts`;
        }
// Checks whether the user has enough points to submit a promotion request.
        const eligible = availablePoints >= REQUIRED_POINTS;

        if (eligibilityElement) {
            eligibilityElement.textContent = eligible
                ? "Eligible"
                : "Not eligible";

            eligibilityElement.classList.toggle("is-eligible", eligible);
            eligibilityElement.classList.toggle("is-ineligible", !eligible);
        }

        if (submitButton) {
            submitButton.disabled = !eligible || isLoading;
        }
    }

    /* ---------------------------------------------------------
       HISTORY TABLE
       --------------------------------------------------------- */

    function createCell(text) {
        const cell = document.createElement("td");
        cell.textContent = text || "—";
        return cell;
    }

    function formatDate(value) {
        if (!value) return "—";

        const date = new Date(value.replace(" ", "T"));

        if (Number.isNaN(date.getTime())) {
            return value;
        }

        return date.toLocaleDateString();
    }

    function statusLabel(status) {
        const labels = {
            pending: "Pending Admin Review",
            approved: "Approved",
            rejected: "Rejected",
            cancelled: "Cancelled",
            completed: "Completed"
        };

        return labels[String(status || "").toLowerCase()] || status || "Unknown";
    }

    function renderHistoryRow(request) {
        const row = document.createElement("tr");

        const requestId = request.promotionRequestId;
        const status = String(request.promotionStatus || "").toLowerCase();

        row.appendChild(createCell(`#${requestId}`));

        const channelCell = document.createElement("td");

        const title = document.createElement("strong");
        title.className = "history-channel-title";
        title.textContent = request.resourceTitle || "Untitled resource";
        channelCell.appendChild(title);

        if (request.resourceUrl) {
            const link = document.createElement("a");
            link.className = "history-channel-url";
            link.href = request.resourceUrl;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.textContent = request.resourceUrl;
            channelCell.appendChild(link);
        }

        if (request.description) {
            const description = document.createElement("p");
            description.className = "history-description";
            description.textContent = request.description;
            channelCell.appendChild(description);
        }

        row.appendChild(channelCell);

        row.appendChild(createCell(
            request.programmingLanguage ||
            request.topic ||
            request.language ||
            "—"
        ));

        row.appendChild(createCell(formatDate(request.requestedAt)));

        row.appendChild(createCell(
            ["approved", "completed"].includes(status)
                ? `${REQUIRED_POINTS} pts deducted`
                : "No deduction"
        ));

        const statusCell = document.createElement("td");
        const badge = document.createElement("span");
        badge.className = `rg-badge ${
            status === "approved" || status === "completed"
                ? "rg-badge--success"
                : status === "rejected" || status === "cancelled"
                    ? "rg-badge--danger"
                    : "rg-badge--info"
        }`;
        badge.textContent = statusLabel(status);
        statusCell.appendChild(badge);
        row.appendChild(statusCell);

        const actionCell = document.createElement("td");

        if (status === "pending") {
            const cancelButton = document.createElement("button");
            cancelButton.type = "button";
            cancelButton.className = "rg-btn rg-btn--secondary";
            cancelButton.textContent = "Cancel";
            cancelButton.dataset.action = "cancel-points-promotion";
            cancelButton.dataset.requestId = String(requestId);
            actionCell.appendChild(cancelButton);
        } else {
            actionCell.textContent = "—";
        }

        row.appendChild(actionCell);

        return row;
    }

    function renderHistory(requests) {
        const body = getElement("referralHistoryBody");
        if (!body) return;

        body.replaceChildren();

        if (!requests.length) {
            const row = document.createElement("tr");
            const cell = document.createElement("td");
            cell.colSpan = 7;
            cell.textContent = "You have not submitted any free promotion requests.";
            row.appendChild(cell);
            body.appendChild(row);
            return;
        }

        requests.forEach((request) => {
            body.appendChild(renderHistoryRow(request));
        });
    }

    /* ---------------------------------------------------------
       LOAD DATABASE DATA
       --------------------------------------------------------- */

    async function loadCsrfToken() {
        const result = await apiRequest("/profile");
        csrfToken = result.csrf_token || result.data?.csrf_token || "";

        if (!csrfToken) {
            throw new Error("Security token unavailable. Please reload the page.");
        }
    }

    async function loadPointsAndHistory() {
        try {
            const [overviewResult, historyResult] = await Promise.all([
                apiRequest("/user/points-promotions/overview"),
                apiRequest("/user/points-promotions/history")
                    ]);

            const overview =
                overviewResult.overview ||
                overviewResult.data?.overview ||
                overviewResult.data ||
                {};

            availablePoints = Number(overview.contributorPoints ?? 0);

            const history =
                historyResult.history ||
                historyResult.data?.history ||
                [];
// Keeps only the promotion requests submitted using points.
            const pointsRequests = history.filter(
                (request) => request.promotionType === "points"
            );

            updateEligibilityDisplay();
            renderHistory(pointsRequests);
        } catch (error) {
            showStatus(error.message, true);
        }
    }

    /* ---------------------------------------------------------
       SUBMIT A POINTS-BASED PROMOTION REQUEST
       --------------------------------------------------------- */

    function isYouTubeUrl(url) {
        try {
            const hostname = new URL(url).hostname.toLowerCase();

            return (
                hostname === "youtube.com" ||
                hostname.endsWith(".youtube.com") ||
                hostname === "youtu.be"
            );
        } catch {
            return false;
        }
    }

    function validateForm(form) {
        const title = getElement("channelTitle")?.value.trim() || "";
        const url = getElement("channelUrl")?.value.trim() || "";
        const language = getElement("targetLanguage")?.value || "";
        const accessType = getElement("resourceCost")?.value || "";
        const description = getElement("channelSummary")?.value.trim() || "";
        const agreed = getElement("agreeTerms")?.checked || false;

        if (!form.checkValidity()) {
            form.reportValidity();
            return null;
        }

        if (title.length < 2 || title.length > 120) {
            showStatus("The resource title must be between 2 and 120 characters.", true);
            return null;
        }

        try {
            const parsedUrl = new URL(url);
            if (parsedUrl.protocol !== "https:") {
                throw new Error();
            }
        } catch {
            showStatus("Please enter a valid HTTPS resource URL.", true);
            return null;
        }

        if (!language || !["free", "paid"].includes(accessType)) {
            showStatus("Please select a programming language and access type.", true);
            return null;
        }

        if (description.length < 10 || description.length > 1000) {
            showStatus("The description must be between 10 and 1000 characters.", true);
            return null;
        }

        if (!agreed) {
            showStatus("Please agree to the promotion terms.", true);
            return null;
        }

        return {
            resourceName: title,
            resourceUrl: url,
            resourceType: isYouTubeUrl(url) ? "youtube" : "website",
            topic: language,
            accessType,
            description
        };
    }

    async function submitPromotion(event) {
        event.preventDefault();

        if (isLoading) return;

        const form = event.currentTarget;
        const payload = validateForm(form);

        if (!payload) return;

        if (availablePoints < REQUIRED_POINTS) {
            showStatus(
                `You need at least ${REQUIRED_POINTS} points to submit this request.`,
                true
            );
            return;
        }

        const submitButton = form.querySelector('[type="submit"]');

        try {
            isLoading = true;
            if (submitButton) submitButton.disabled = true;

            updateEligibilityDisplay();
            showStatus("Submitting your promotion request...");

            const result = await apiRequest("/promoter/points-promotions", {
                method: "POST",
                body: JSON.stringify(payload)
            });

            const data = getRequestData(result);

            if (typeof data.availablePoints !== "undefined") {
                availablePoints = Number(data.availablePoints);
            }

            form.reset();

            showStatus(
                `Request #${data.promotionRequestId} submitted successfully. ` +
                "No points have been deducted. Points are deducted only after Administrator approval."
            );

            await loadPointsAndHistory();
        } catch (error) {
            showStatus(error.message, true);
        } finally {
            isLoading = false;
            updateEligibilityDisplay();
        }
    }

    /* ---------------------------------------------------------
       CANCEL A PENDING REQUEST
       --------------------------------------------------------- */

    async function cancelPromotion(requestId, button) {
        if (!requestId || button.disabled) return;

        if (!window.confirm("Cancel this pending free promotion request?")) {
            return;
        }

        try {
            button.disabled = true;

            await apiRequest(
                `/promoter/points-promotions/${encodeURIComponent(requestId)}`,
                { method: "DELETE" }
            );

            showStatus("Your pending request has been cancelled. No points were deducted.");
            await loadPointsAndHistory();
        } catch (error) {
            showStatus(error.message, true);
            button.disabled = false;
        }
    }

    /* ---------------------------------------------------------
       INITIALIZATION
       --------------------------------------------------------- */

    async function initializePromotionPage() {
        initSettings();

        const form = getElement("referralPromoForm");

        form?.addEventListener("submit", submitPromotion);

        document.addEventListener("click", (event) => {
            const button = event.target.closest(
                '[data-action="cancel-points-promotion"]'
            );

            if (!button) return;

            cancelPromotion(button.dataset.requestId, button);
        });

        const body = getElement("referralHistoryBody");
        if (body) {
            const row = document.createElement("tr");
            const cell = document.createElement("td");
            cell.colSpan = 7;
            cell.textContent = "Loading promotion history...";
            row.appendChild(cell);
            body.replaceChildren(row);
        }

        try {
            await loadCsrfToken();
            await loadPointsAndHistory();
        } catch (error) {
            showStatus(
                "Please sign in with an active Promoter account to view your points and promotion history.",
                true
            );

            const pointsElement = getElement("availablePointsValue");
            if (pointsElement) pointsElement.textContent = "—";

            const eligibilityElement = getElement("eligibilityStatusValue");
            if (eligibilityElement) eligibilityElement.textContent = "Sign in required";
        }
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initializePromotionPage);
    } else {
        initializePromotionPage();
    }
})();
