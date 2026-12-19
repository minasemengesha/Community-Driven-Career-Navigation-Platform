(function () {
    const root = document.documentElement;
    const $ = (id) => document.getElementById(id);

    // -------------------------------------------------------------------------
    // Prototype Configuration
    // Note: These values are for frontend demonstration only.
    // In production, the Laravel/PHP backend must verify the user's real point
    // balance and enforce the 20-point deduction when an Admin approves.
    // -------------------------------------------------------------------------
    const PROTOTYPE_DEMO_CONFIG = {
        demoAvailablePoints: 24,
        requiredPoints: 20,
        startingRequestNumber: 206
    };

    let nextRequestNumber = PROTOTYPE_DEMO_CONFIG.startingRequestNumber;

    // -------------------------------------------------------------------------
    // 1. Page Settings (synced with index.html)
    // -------------------------------------------------------------------------
    function initSettings() {
        const settingsToggle = $("settingsToggle");
        const settingsPanel = $("settingsPanel");
        const themeToggle = $("themeToggle");
        const fontSizeSetting = $("fontSizeSetting");
        const motionSetting = $("motionSetting");

        const savedTheme = localStorage.getItem("rightguide-theme") || "light";
        const savedFont = localStorage.getItem("rightguide-font-size") || "normal";
        const savedMotion = localStorage.getItem("rightguide-reduce-motion") === "true";

        root.dataset.theme = savedTheme;
        root.dataset.fontSize = savedFont;
        root.dataset.reduceMotion = String(savedMotion);

        if (themeToggle) themeToggle.checked = savedTheme === "dark";
        if (fontSizeSetting) fontSizeSetting.value = savedFont;
        if (motionSetting) motionSetting.checked = savedMotion;

        settingsToggle?.addEventListener("click", () => {
            if (!settingsPanel) return;
            const isOpen = settingsPanel.hidden;
            settingsPanel.hidden = !isOpen;
            settingsToggle.setAttribute("aria-expanded", String(isOpen));
        });

        document.addEventListener("click", (event) => {
            if (settingsPanel && !event.target.closest(".settings-wrap")) {
                settingsPanel.hidden = true;
                settingsToggle?.setAttribute("aria-expanded", "false");
            }
        });

        themeToggle?.addEventListener("change", (event) => {
            const theme = event.target.checked ? "dark" : "light";
            root.dataset.theme = theme;
            localStorage.setItem("rightguide-theme", theme);
        });

        fontSizeSetting?.addEventListener("change", (event) => {
            root.dataset.fontSize = event.target.value;
            localStorage.setItem("rightguide-font-size", event.target.value);
        });

        motionSetting?.addEventListener("change", (event) => {
            root.dataset.reduceMotion = String(event.target.checked);
            localStorage.setItem("rightguide-reduce-motion", String(event.target.checked));
        });
    }

    // -------------------------------------------------------------------------
    // 2. Eligibility Display & Form Validation
    // -------------------------------------------------------------------------
    const availablePointsEl = $("availablePointsValue");
    const requiredPointsEl = $("requiredPointsValue");
    const eligibilityEl = $("eligibilityStatusValue");
    const promoForm = $("referralPromoForm");
    const formStatus = $("referralFormStatus");
    const submitBtn = $("submitPromoRequestBtn");
    const historyBody = $("referralHistoryBody");

    function updateEligibilityDisplay() {
        const { demoAvailablePoints, requiredPoints } = PROTOTYPE_DEMO_CONFIG;
        const isEligible = demoAvailablePoints >= requiredPoints;

        if (availablePointsEl) availablePointsEl.textContent = `${demoAvailablePoints} pts`;
        if (requiredPointsEl) requiredPointsEl.textContent = `${requiredPoints} pts`;
        if (eligibilityEl) eligibilityEl.textContent = isEligible ? "Eligible" : "Not Enough Points";
        if (submitBtn) submitBtn.disabled = !isEligible;
    }

    function showFormStatus(message, isError = false) {
        if (!formStatus) return;
        formStatus.textContent = message;
        formStatus.classList.toggle("referral-status-msg--error", isError);
        formStatus.hidden = false;
    }

    function isValidHttpsUrl(value) {
        try {
            const parsed = new URL(value);
            return parsed.protocol === "https:";
        } catch (error) {
            return false;
        }
    }

    function buildPromotionRequestPayload() {
        return {
            channelTitle: ($("channelTitle")?.value || "").trim(),
            channelUrl: ($("channelUrl")?.value || "").trim(),
            programmingLanguage: ($("targetLanguage")?.value || "").trim(),
            accessType: ($("resourceCost")?.value || "").trim(),
            description: ($("channelSummary")?.value || "").trim(),
            agreedToTerms: Boolean($("agreeTerms")?.checked)
        };
    }

    function validatePromotionPayload(payload) {
        if (payload.channelTitle.length < 2) {
            return "Please enter a channel or website title (at least 2 characters).";
        }
        if (!isValidHttpsUrl(payload.channelUrl)) {
            return "Please enter a valid URL starting with https://.";
        }
        if (!payload.programmingLanguage) {
            return "Please select a target programming language.";
        }
        if (payload.accessType !== "free" && payload.accessType !== "paid") {
            return "Please select whether the resource is Free or Paid.";
        }
        if (payload.description.length < 10) {
            return "Please enter a short description (at least 10 characters).";
        }
        if (!payload.agreedToTerms) {
            return "Please confirm the content standards and 20-point approval rule.";
        }
        return "";
    }

    function renderHistoryRow(request) {
        const row = document.createElement("tr");
        row.dataset.id = request.requestId;
        row.dataset.status = "pending";

        // 1. Request ID
        const idCell = document.createElement("td");
        idCell.textContent = request.requestId;

        // 2. Channel & full submitted details (safe DOM creation, no innerHTML)
        const detailsCell = document.createElement("td");

        const titleEl = document.createElement("span");
        titleEl.className = "history-channel-title";
        titleEl.textContent = request.channelTitle;

        const urlEl = document.createElement("a");
        urlEl.className = "history-channel-url";
        urlEl.href = request.channelUrl;
        urlEl.target = "_blank";
        urlEl.rel = "noopener noreferrer";
        urlEl.textContent = request.channelUrl;

        const accessEl = document.createElement("span");
        accessEl.className = "history-channel-meta";
        accessEl.textContent = `Access: ${request.accessType === "free" ? "Free" : "Paid"}`;

        const descEl = document.createElement("p");
        descEl.className = "history-description";
        descEl.textContent = request.description;

        detailsCell.append(titleEl, urlEl, accessEl, descEl);

        // 3. Language
        const langCell = document.createElement("td");
        langCell.textContent = request.programmingLanguage;

        // 4. Submitted Date
        const dateCell = document.createElement("td");
        dateCell.textContent = request.submittedDate;

        // 5. Points (20-point approval rule: no deduction while pending)
        const pointsCell = document.createElement("td");
        pointsCell.textContent = "No deduction yet";

        // 6. Status badge
        const statusCell = document.createElement("td");
        const badge = document.createElement("span");
        badge.className = "rg-badge rg-badge--warning";
        badge.textContent = "Pending Admin Review";
        statusCell.appendChild(badge);

        // 7. Action button
        const actionCell = document.createElement("td");
        const cancelBtn = document.createElement("button");
        cancelBtn.type = "button";
        cancelBtn.className = "rg-btn rg-btn-secondary";
        cancelBtn.dataset.action = "cancel-request";
        cancelBtn.textContent = "Cancel";
        actionCell.appendChild(cancelBtn);

        row.append(idCell, detailsCell, langCell, dateCell, pointsCell, statusCell, actionCell);
        return row;
    }

    promoForm?.addEventListener("submit", (event) => {
        event.preventDefault();

        if (PROTOTYPE_DEMO_CONFIG.demoAvailablePoints < PROTOTYPE_DEMO_CONFIG.requiredPoints) {
            showFormStatus("You need at least 20 available contributor points to submit a request.", true);
            return;
        }

        const payload = buildPromotionRequestPayload();
        const validationError = validatePromotionPayload(payload);

        if (validationError) {
            showFormStatus(validationError, true);
            return;
        }

        const requestRecord = {
            requestId: `PRM-${nextRequestNumber++}`,
            ...payload,
            submittedDate: new Date().toISOString().slice(0, 10),
            status: "pending"
        };

        if (historyBody) {
            historyBody.prepend(renderHistoryRow(requestRecord));
        }

        promoForm.reset();
        showFormStatus(
            `Prototype request ${requestRecord.requestId} added to session history. ` +
            "No points have been deducted (20 points are deducted only after backend Admin approval)."
        );
    });

    historyBody?.addEventListener("click", (event) => {
        const btn = event.target.closest('button[data-action="cancel-request"]');
        if (!btn) return;
        const row = btn.closest("tr[data-id]");
        if (!row || row.dataset.status !== "pending") return;

        row.dataset.status = "cancelled";
        const badge = row.querySelector(".rg-badge");
        if (badge) {
            badge.className = "rg-badge rg-badge--neutral";
            badge.textContent = "Cancelled";
        }
        const actionTd = btn.closest("td");
        if (actionTd) actionTd.textContent = "—";

        showFormStatus(`Prototype request ${row.dataset.id} was cancelled. No points were deducted.`);
    });

    initSettings();
    updateEligibilityDisplay();
}());
