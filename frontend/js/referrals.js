(function () {
    const root = document.documentElement;
    const $ = (id) => document.getElementById(id);

    // ------------------------------------------
    // 1. Page Settings (synced with index.html)
    // ------------------------------------------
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

    // ------------------------------------------
    // 2. Copy Referral Link
    // ------------------------------------------
    const referralLinkInput = $("referralLinkInput");
    const copyReferralBtn = $("copyReferralBtn");
    const copyReferralStatus = $("copyReferralStatus");

    copyReferralBtn?.addEventListener("click", async () => {
        if (!referralLinkInput) return;
        const link = referralLinkInput.value;

        try {
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(link);
            } else {
                referralLinkInput.select();
                document.execCommand("copy");
            }
            if (copyReferralStatus) {
                copyReferralStatus.textContent = "Referral link copied to clipboard.";
                copyReferralStatus.hidden = false;
            }
        } catch (error) {
            if (copyReferralStatus) {
                copyReferralStatus.textContent = "Select and copy the referral link above.";
                copyReferralStatus.hidden = false;
            }
        }
    });

    // ------------------------------------------
    // 3. Points & 20-Point Promotion Request Form
    // ------------------------------------------
    const REQUIRED_POINTS = 20;
    let availablePoints = 24;
    let requestSequence = 206;

    const availablePointsEl = $("availablePointsValue");
    const eligibilityEl = $("eligibilityStatusValue");
    const promoForm = $("referralPromoForm");
    const formStatus = $("referralFormStatus");
    const submitBtn = $("submitPromoRequestBtn");
    const historyBody = $("referralHistoryBody");

    function updateEligibility() {
        const isEligible = availablePoints >= REQUIRED_POINTS;
        if (availablePointsEl) availablePointsEl.textContent = `${availablePoints} pts`;
        if (eligibilityEl) eligibilityEl.textContent = isEligible ? "Eligible" : "Not Enough Points";
        if (submitBtn) submitBtn.disabled = !isEligible;
    }

    function showFormStatus(message) {
        if (!formStatus) return;
        formStatus.textContent = message;
        formStatus.hidden = false;
    }

    promoForm?.addEventListener("submit", (event) => {
        event.preventDefault();

        if (!promoForm.checkValidity()) {
            promoForm.reportValidity();
            return;
        }

        if (availablePoints < REQUIRED_POINTS) {
            showFormStatus("You need at least 20 available contributor points to submit a request.");
            return;
        }

        const title = $("channelTitle")?.value.trim() || "";
        const language = $("targetLanguage")?.value || "";
        const today = new Date().toISOString().slice(0, 10);
        const requestId = `PRM-${requestSequence++}`;

        if (historyBody) {
            const row = document.createElement("tr");
            row.dataset.id = requestId;
            row.dataset.status = "pending";

            const cells = [
                requestId,
                title,
                language,
                today,
                "No deduction yet"
            ];

            cells.forEach((value) => {
                const td = document.createElement("td");
                td.textContent = value;
                row.appendChild(td);
            });

            const statusTd = document.createElement("td");
            const badge = document.createElement("span");
            badge.className = "rg-badge rg-badge--warning";
            badge.textContent = "Pending Admin Review";
            statusTd.appendChild(badge);
            row.appendChild(statusTd);

            const actionTd = document.createElement("td");
            const cancelBtn = document.createElement("button");
            cancelBtn.type = "button";
            cancelBtn.className = "rg-btn rg-btn-secondary";
            cancelBtn.dataset.action = "cancel-request";
            cancelBtn.textContent = "Cancel";
            actionTd.appendChild(cancelBtn);
            row.appendChild(actionTd);

            historyBody.prepend(row);
        }

        promoForm.reset();
        showFormStatus(`Request ${requestId} submitted for Administrator review. No points have been deducted yet.`);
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

        showFormStatus(`Request ${row.dataset.id} was cancelled. No points were deducted.`);
    });

    initSettings();
    updateEligibility();
}());
