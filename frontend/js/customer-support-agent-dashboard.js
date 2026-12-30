(function () {
    const root = document.documentElement;
    const $ = (id) => document.getElementById(id);

    // -------------------------------------------------------------------------
    // 1. Page Settings (synced with index.html)
    // -------------------------------------------------------------------------
    const settingsToggle = $("settingsToggle");
    const settingsPanel = $("settingsPanel");
    const themeToggle = $("themeToggle");
    const fontSizeSetting = $("fontSizeSetting");
    const motionSetting = $("motionSetting");

    function initSettings() {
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
    // 2. Agent Account Display Menu & Logout
    // Security Note: sessionStorage is used ONLY for frontend display (name/initials).
    // Real authentication and role authorization (verifying customer_support_agent
    // permissions and blocking Owner-only or Admin-only endpoints) MUST happen
    // on the Laravel/PHP backend for every API request.
    // -------------------------------------------------------------------------
    let currentAgentName = "Support Agent";

    function getInitials(name) {
        const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
        if (parts.length === 0) return "SA";
        if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
        return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }

    function initAccountMenu() {
        const toggle = $("agentAccountToggle");
        const menu = $("agentAccountMenu");
        const logoutBtn = $("agentLogoutBtn");

        try {
            const raw = sessionStorage.getItem("rg_staff_user_data");
            if (raw) {
                const staff = JSON.parse(raw);
                if (staff?.name) {
                    currentAgentName = String(staff.name).trim() || "Support Agent";
                    if ($("agentAccountName")) $("agentAccountName").textContent = currentAgentName;
                    if ($("agentAvatarInitials")) $("agentAvatarInitials").textContent = getInitials(currentAgentName);
                }
                if (staff?.role && $("agentAccountRole")) {
                    $("agentAccountRole").textContent =
                        staff.role === "customer_support_agent" ? "Customer Support" : String(staff.role);
                }
            }
        } catch (error) {
            // Ignore malformed display data in sessionStorage.
        }

        toggle?.addEventListener("click", () => {
            if (!menu) return;
            const isOpen = menu.hidden;
            menu.hidden = !isOpen;
            toggle.setAttribute("aria-expanded", String(isOpen));
        });

        document.addEventListener("click", (event) => {
            if (menu && !event.target.closest(".agent-account-wrap")) {
                menu.hidden = true;
                toggle?.setAttribute("aria-expanded", "false");
            }
        });

        logoutBtn?.addEventListener("click", () => {
            // In production, also call POST /api/auth/logout before redirecting.
            sessionStorage.removeItem("rg_staff_user_data");
            window.location.href = "../auth/login.html";
        });
    }

    // -------------------------------------------------------------------------
    // 3. Workspace Tabs
    // -------------------------------------------------------------------------
    const tabButtons = Array.from(document.querySelectorAll(".support-nav-btn[data-tab]"));
    const tabPanels = Array.from(document.querySelectorAll(".support-tab-panel[data-panel]"));

    function activateTab(tabName) {
        tabButtons.forEach((btn) => {
            const isMatch = btn.dataset.tab === tabName;
            btn.classList.toggle("is-active", isMatch);
            btn.setAttribute("aria-selected", String(isMatch));
        });

        tabPanels.forEach((panel) => {
            panel.hidden = panel.dataset.panel !== tabName;
        });
    }

    tabButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
            activateTab(btn.dataset.tab);
        });
    });

    // -------------------------------------------------------------------------
    // 4. Overview Stats, Queue Counts & Activity Log
    // -------------------------------------------------------------------------
    const promotionsBody = $("promotions-table-body");
    const paymentsBody = $("payments-table-body");
    const ticketsBody = $("tickets-table-body");
    const activityList = $("supportActivityList");
    const supportNotice = $("supportNotice");

    function updateOverviewStats() {
        if (promotionsBody) {
            const promoRows = Array.from(promotionsBody.querySelectorAll("tr[data-id]"));
            const pendingPromos = promoRows.filter((r) => r.dataset.status === "pending").length;
            if ($("navCountPromotions")) $("navCountPromotions").textContent = String(pendingPromos);
        }

        if (paymentsBody) {
            const paymentRows = Array.from(paymentsBody.querySelectorAll("tr[data-id]"));
            const pendingCount = paymentRows.filter((r) => r.dataset.status === "pending").length;
            const verifiedCount = paymentRows.filter((r) => r.dataset.status === "verified").length;
            if ($("statPendingPayments")) $("statPendingPayments").textContent = String(pendingCount);
            if ($("statVerifiedPayments")) $("statVerifiedPayments").textContent = String(verifiedCount);
            if ($("navCountPayments")) $("navCountPayments").textContent = String(pendingCount);
        }

        if (ticketsBody) {
            const ticketRows = Array.from(ticketsBody.querySelectorAll("tr[data-id]"));
            const activeCount = ticketRows.filter((r) => r.dataset.status === "open" || r.dataset.status === "in_progress").length;
            const resolvedCount = ticketRows.filter((r) => r.dataset.status === "resolved" || r.dataset.status === "closed").length;
            if ($("statOpenTickets")) $("statOpenTickets").textContent = String(activeCount);
            if ($("statResolvedTickets")) $("statResolvedTickets").textContent = String(resolvedCount);
            if ($("navCountTickets")) $("navCountTickets").textContent = String(activeCount);
        }
    }

    function addActivity(message) {
        if (activityList) {
            const item = document.createElement("li");
            item.textContent = message;
            activityList.prepend(item);
        }
        if (supportNotice) {
            supportNotice.textContent = message;
            supportNotice.hidden = false;
        }
    }

    // -------------------------------------------------------------------------
    // 5. Table Filtering
    // -------------------------------------------------------------------------
    function setupTableFilter({ formSelector, tbody, searchInputId, statusSelectId, dateInputId, colCount, emptyText }) {
        const form = document.querySelector(formSelector);
        const searchInput = $(searchInputId);
        const statusSelect = $(statusSelectId);
        const dateInput = $(dateInputId);

        if (!form || !tbody) return () => {};

        const applyFilter = () => {
            if (tbody.dataset.queueState === "loading" || tbody.dataset.queueState === "error") return;

            const query = (searchInput?.value || "").trim().toLowerCase();
            const status = statusSelect?.value || "all";
            const date = dateInput?.value || "";

            const existingEmpty = tbody.querySelector(".support-empty-row");
            if (existingEmpty) existingEmpty.remove();

            const rows = Array.from(tbody.querySelectorAll("tr[data-id]"));
            let visibleCount = 0;

            rows.forEach((row) => {
                const text = row.textContent.toLowerCase();
                const rowStatus = row.dataset.status || "";
                const rowDate = row.dataset.date || "";

                const matchesQuery = !query || text.includes(query);
                const matchesStatus = status === "all" || rowStatus === status;
                const matchesDate = !date || rowDate === date;

                const isVisible = matchesQuery && matchesStatus && matchesDate;
                row.hidden = !isVisible;
                if (isVisible) visibleCount += 1;
            });

            if (visibleCount === 0) {
                const emptyRow = document.createElement("tr");
                emptyRow.className = "support-empty-row";
                const cell = document.createElement("td");
                cell.colSpan = colCount;
                cell.textContent = emptyText;
                emptyRow.appendChild(cell);
                tbody.appendChild(emptyRow);
            }
        };

        searchInput?.addEventListener("input", applyFilter);
        statusSelect?.addEventListener("change", applyFilter);
        dateInput?.addEventListener("change", applyFilter);

        form.addEventListener("submit", (event) => {
            event.preventDefault();
            applyFilter();
        });

        form.addEventListener("reset", () => {
            setTimeout(applyFilter, 0);
        });

        return applyFilter;
    }

    const filterPromotions = setupTableFilter({
        formSelector: 'form[aria-label="Promotion filters"]',
        tbody: promotionsBody,
        searchInputId: "promo-search",
        statusSelectId: "promo-status",
        dateInputId: "promo-date",
        colCount: 7,
        emptyText: "No promotion requests match the selected filters."
    });

    const filterPayments = setupTableFilter({
        formSelector: 'form[aria-label="Payment filters"]',
        tbody: paymentsBody,
        searchInputId: "payment-search",
        statusSelectId: "payment-status",
        dateInputId: "payment-date",
        colCount: 7,
        emptyText: "No payment records match the selected filters."
    });

    const filterTickets = setupTableFilter({
        formSelector: 'form[aria-label="Support ticket filters"]',
        tbody: ticketsBody,
        searchInputId: "ticket-search",
        statusSelectId: "ticket-status",
        dateInputId: "ticket-date",
        colCount: 7,
        emptyText: "No support tickets match the selected filters."
    });

    // -------------------------------------------------------------------------
    // 6. Safe DOM Helpers & Dialog Management (XSS-safe: no innerHTML)
    // -------------------------------------------------------------------------
    const dialog = $("supportActionDialog");
    const dialogClose = $("supportDialogClose");
    const dialogKicker = $("supportDialogKicker");
    const dialogTitle = $("supportDialogTitle");
    const dialogBody = $("supportDialogBody");

    function createMetaRow(label, value) {
        const row = document.createElement("div");
        const strong = document.createElement("strong");
        strong.textContent = `${label}: `;
        row.append(strong, document.createTextNode(String(value ?? "")));
        return row;
    }

    function createMetaBox(entries) {
        const box = document.createElement("div");
        box.className = "support-dialog-meta";
        entries.forEach(([label, value]) => {
            box.appendChild(createMetaRow(label, value));
        });
        return box;
    }

    function createDialogTextareaForm({ labelText, placeholder, submitLabel, initialValue = "", rows = 3, onSubmit }) {
        const form = document.createElement("form");
        form.className = "support-dialog-form";
        form.noValidate = true;

        const fieldId = "supportDialogTextarea";
        const label = document.createElement("label");
        label.className = "rg-label";
        label.htmlFor = fieldId;
        label.textContent = labelText;

        const textarea = document.createElement("textarea");
        textarea.id = fieldId;
        textarea.className = "rg-textarea";
        textarea.rows = rows;
        textarea.required = true;
        textarea.placeholder = placeholder;
        textarea.value = initialValue;

        const errorMsg = document.createElement("p");
        errorMsg.className = "support-dialog-error";
        errorMsg.hidden = true;

        const submit = document.createElement("button");
        submit.type = "submit";
        submit.className = "rg-btn rg-btn-primary";
        submit.textContent = submitLabel;

        form.append(label, textarea, errorMsg, submit);

        form.addEventListener("submit", (submitEvent) => {
            submitEvent.preventDefault();
            const trimmed = textarea.value.trim();
            if (!trimmed) {
                errorMsg.textContent = "Please enter a non-empty message before submitting.";
                errorMsg.hidden = false;
                textarea.focus();
                return;
            }
            errorMsg.hidden = true;
            onSubmit(trimmed);
        });

        return form;
    }

    function openDialog({ kicker, title, render }) {
        if (!dialog || !dialogBody) return;
        if (dialogKicker) dialogKicker.textContent = kicker;
        if (dialogTitle) dialogTitle.textContent = title;
        dialogBody.replaceChildren();
        render(dialogBody);
        if (typeof dialog.showModal === "function") {
            dialog.showModal();
        } else {
            dialog.setAttribute("open", "");
        }
    }

    function closeDialog() {
        if (!dialog) return;
        if (typeof dialog.close === "function") {
            dialog.close();
        } else {
            dialog.removeAttribute("open");
        }
    }

    dialogClose?.addEventListener("click", closeDialog);
    dialog?.addEventListener("click", (event) => {
        if (event.target === dialog) closeDialog();
    });

    function setRowBadge(row, text, variant) {
        const badge = row.querySelector(".rg-badge");
        if (!badge) return;
        badge.className = `rg-badge rg-badge--${variant}`;
        badge.textContent = text;
    }

    function setRowActions(row, buttons) {
        const actionsCell = row.querySelector(".table-actions");
        if (!actionsCell) return;
        actionsCell.replaceChildren();
        buttons.forEach(({ label, action, primary }) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = `rg-btn ${primary ? "rg-btn-primary" : "rg-btn-secondary"}`;
            btn.dataset.action = action;
            btn.textContent = label;
            actionsCell.appendChild(btn);
        });
    }

    function renderPromotionQueueState(message, isError = false) {
        if (!promotionsBody) return;

        const row = document.createElement("tr");
        row.className = "support-empty-row";

        const cell = document.createElement("td");
        cell.colSpan = 7;
        cell.setAttribute("role", isError ? "alert" : "status");
        cell.appendChild(document.createTextNode(message));

        if (isError) {
            const retryButton = document.createElement("button");
            retryButton.type = "button";
            retryButton.className = "rg-btn rg-btn-secondary";
            retryButton.textContent = "Retry";
            retryButton.addEventListener("click", loadPromotionRequests);
            cell.append(" ", retryButton);
        }

        row.appendChild(cell);
        promotionsBody.replaceChildren(row);
    }

    function showPromotionMessage(message, isError = false) {
        if (!supportNotice) return;
        supportNotice.textContent = message;
        supportNotice.hidden = false;
        supportNotice.setAttribute("role", isError ? "alert" : "status");
    }

    async function submitPromotionDecision(row, action) {
        if (row.dataset.decisionPending === "true") return;

        const requestId = row.dataset.id || "";
        const newStatus = action === "approve" ? "approved" : "rejected";
        const actionButtons = Array.from(row.querySelectorAll("button[data-action]"));

        row.dataset.decisionPending = "true";
        row.setAttribute("aria-busy", "true");
        actionButtons.forEach((button) => {
            button.disabled = true;
        });

        const decisionButton = actionButtons.find(
            (button) => button.dataset.action === `${action}-promotion`
        );
        if (decisionButton) {
            decisionButton.textContent = action === "approve" ? "Approving..." : "Rejecting...";
        }

        try {
            const response = await fetch(
                `/api/staff/promotion-requests/${encodeURIComponent(requestId)}/${action}`,
                {
                    method: "POST",
                    credentials: "same-origin",
                    headers: { Accept: "application/json" }
                }
            );
            const payload = await response.json();

            if (!response.ok) {
                throw new Error(payload?.message || "The promotion request could not be updated.");
            }

            if (
                String(payload.requestId) !== requestId
                || payload.promotionStatus !== newStatus
            ) {
                throw new Error("The server returned an unexpected promotion decision.");
            }

            row.dataset.status = newStatus;
            setRowBadge(
                row,
                newStatus === "approved" ? "Approved" : "Rejected",
                newStatus === "approved" ? "success" : "danger"
            );
            setRowActions(row, [
                { label: "View", action: "view-promotion", primary: false }
            ]);
            updateOverviewStats();
            filterPromotions();
            showPromotionMessage(payload.message || `Promotion request ${requestId} ${newStatus}.`);
        } catch (error) {
            console.error("Unable to decide promotion request.", error);
            actionButtons.forEach((button) => {
                button.disabled = false;
            });
            showPromotionMessage(
                error instanceof Error ? error.message : "The promotion request could not be updated.",
                true
            );
        } finally {
            delete row.dataset.decisionPending;
            row.removeAttribute("aria-busy");
        }
    }

    function createPromotionRequestRow(request) {
        const row = document.createElement("tr");
        const requestId = request.requestId;
        const status = request.promotionStatus;
        const requestedDate = request.requestedAt.slice(0, 10);
        const statusLabels = {
            pending: "Pending",
            approved: "Approved",
            rejected: "Rejected",
            completed: "Completed",
            cancelled: "Cancelled"
        };
        const statusVariants = {
            pending: "warning",
            approved: "success",
            rejected: "danger",
            completed: "success",
            cancelled: "neutral"
        };

        row.dataset.id = requestId;
        row.dataset.promoter = request.promoterName;
        row.dataset.subject = request.packageName;
        row.dataset.url = request.resourceUrl;
        row.dataset.date = requestedDate;
        row.dataset.status = status;

        const idCell = document.createElement("td");
        idCell.textContent = `PRM-${requestId}`;

        const promoterCell = document.createElement("td");
        const promoterName = document.createElement("strong");
        promoterName.textContent = request.promoterName;
        promoterCell.appendChild(promoterName);

        const resourceCell = document.createElement("td");
        const resourceName = document.createElement("strong");
        resourceName.textContent = request.resourceName;
        const resourceUrl = document.createElement("span");
        resourceUrl.className = "support-table-sub";
        resourceUrl.textContent = request.resourceUrl;
        resourceCell.append(resourceName, resourceUrl);

        const packageCell = document.createElement("td");
        packageCell.textContent = request.packageName;

        const dateCell = document.createElement("td");
        const dateElement = document.createElement("time");
        dateElement.dateTime = requestedDate;
        dateElement.textContent = requestedDate;
        dateCell.appendChild(dateElement);

        const statusCell = document.createElement("td");
        const statusBadge = document.createElement("span");
        statusBadge.className = `rg-badge rg-badge--${statusVariants[status] || "info"}`;
        statusBadge.textContent = statusLabels[status] || status;
        statusCell.appendChild(statusBadge);

        const actionsCell = document.createElement("td");
        actionsCell.className = "table-actions";

        row.append(
            idCell,
            promoterCell,
            resourceCell,
            packageCell,
            dateCell,
            statusCell,
            actionsCell
        );
        const actions = [
            { label: "View", action: "view-promotion", primary: false }
        ];
        if (status === "pending") {
            actions.push(
                { label: "Approve", action: "approve-promotion", primary: true },
                { label: "Reject", action: "reject-promotion", primary: false }
            );
        }
        setRowActions(row, actions);
        return row;
    }

    async function loadPromotionRequests() {
        if (!promotionsBody) return;

        promotionsBody.dataset.queueState = "loading";
        renderPromotionQueueState("Loading promotion requests...");
        updateOverviewStats();

        try {
            const response = await fetch("/api/staff/promotion-requests", {
                credentials: "same-origin",
                headers: { Accept: "application/json" }
            });
            const payload = await response.json();
            const requests = payload?.requests;

            if (!response.ok || !Array.isArray(requests)) {
                throw new Error("The promotion queue response was invalid.");
            }
// Checks that every promotion request contains the required information.
            const hasInvalidRequest = requests.some((request) => (
                !request
                || typeof request.requestId !== "string"
                || !/^\d+$/.test(request.requestId)
                || [
                    "promoterName",
                    "resourceName",
                    "resourceUrl",
                    "packageName",
                    "requestedAt",
                    "promotionStatus"
                ].some((field) => typeof request[field] !== "string")
            ));

            if (hasInvalidRequest) {
                throw new Error("The promotion queue contains invalid request data.");
            }

            promotionsBody.dataset.queueState = "ready";
            if (requests.length === 0) {
                renderPromotionQueueState("No promotion requests found.");
                updateOverviewStats();
                return;
            }

            promotionsBody.replaceChildren(...requests.map(createPromotionRequestRow));
            updateOverviewStats();
            filterPromotions();
        } catch (error) {
            console.error("Unable to load promotion requests.", error);
            promotionsBody.dataset.queueState = "error";
            renderPromotionQueueState("Unable to load promotion requests. Please retry.", true);
            updateOverviewStats();
        }
    }

    function renderPaymentQueueState(message, isError = false) {
        if (!paymentsBody) return;

        const row = document.createElement("tr");
        row.className = "support-empty-row";

        const cell = document.createElement("td");
        cell.colSpan = 7;
        cell.setAttribute("role", isError ? "alert" : "status");
        cell.appendChild(document.createTextNode(message));

        if (isError) {
            const retryButton = document.createElement("button");
            retryButton.type = "button";
            retryButton.className = "rg-btn rg-btn-secondary";
            retryButton.textContent = "Retry";
            retryButton.addEventListener("click", loadPaymentEvidence);
            cell.append(" ", retryButton);
        }

        row.appendChild(cell);
        paymentsBody.replaceChildren(row);
    }

    function createPaymentEvidenceRow(evidence) {
        const row = document.createElement("tr");
        const evidenceId = evidence.evidenceId;
        const requestId = evidence.requestId;
        const status = evidence.verificationStatus;
        const uploadedDate = evidence.uploadedAt.slice(0, 10);
        const statusLabels = {
            pending: "Pending",
            verified: "Verified",
            rejected: "Rejected"
        };
        const statusVariants = {
            pending: "warning",
            verified: "success",
            rejected: "danger"
        };

        row.dataset.id = `PAY-${evidenceId}`;
        row.dataset.evidenceId = evidenceId;
        row.dataset.requestId = requestId;
        row.dataset.promoter = evidence.promoterName;
        row.dataset.resourceName = evidence.resourceName;
        row.dataset.resourceUrl = evidence.resourceUrl;
        row.dataset.packageName = evidence.packageName;
        row.dataset.amount = evidence.amount;
        row.dataset.promotionStatus = evidence.promotionStatus;
        row.dataset.date = uploadedDate;
        row.dataset.status = status;
        row.dataset.verificationNote = evidence.verificationNote || "";
        row.dataset.verifiedAt = evidence.verifiedAt || "";
        row.dataset.agentId = evidence.agentId || "";

        const idCell = document.createElement("td");
        idCell.textContent = `PAY-${evidenceId}`;

        const requestCell = document.createElement("td");
        requestCell.textContent = `PRM-${requestId}`;

        const promoterCell = document.createElement("td");
        promoterCell.textContent = evidence.promoterName;

        const amountCell = document.createElement("td");
        amountCell.textContent = `${evidence.amount} ETB`;

        const dateCell = document.createElement("td");
        const dateElement = document.createElement("time");
        dateElement.dateTime = evidence.uploadedAt.replace(" ", "T");
        dateElement.textContent = uploadedDate;
        dateCell.appendChild(dateElement);

        const statusCell = document.createElement("td");
        const statusBadge = document.createElement("span");
        statusBadge.className = `rg-badge rg-badge--${statusVariants[status]}`;
        statusBadge.textContent = statusLabels[status];
        statusCell.appendChild(statusBadge);

        const actionsCell = document.createElement("td");
        actionsCell.className = "table-actions";
        row.append(
            idCell,
            requestCell,
            promoterCell,
            amountCell,
            dateCell,
            statusCell,
            actionsCell
        );

        const actions = [
            { label: "View Proof", action: "view-proof", primary: false }
        ];
        if (status === "pending") {
            actions.push(
                { label: "Verify", action: "verify-payment", primary: true },
                { label: "Reject", action: "reject-payment", primary: false }
            );
        }
        setRowActions(row, actions);
        return row;
    }

    async function loadPaymentEvidence() {
        if (!paymentsBody) return;

        paymentsBody.dataset.queueState = "loading";
        renderPaymentQueueState("Loading payment evidence...");
        updateOverviewStats();

        try {
            const response = await fetch("/api/staff/payment-evidence", {
                credentials: "same-origin",
                headers: { Accept: "application/json" }
            });
            const payload = await response.json();
            const evidenceList = payload?.evidence;

            if (!response.ok || !Array.isArray(evidenceList)) {
                throw new Error(
                    payload?.message || "The payment evidence response was invalid."
                );
            }

            const hasInvalidEvidence = evidenceList.some((evidence) => (
                !evidence
                || typeof evidence.evidenceId !== "string"
                || !/^\d+$/.test(evidence.evidenceId)
                || typeof evidence.requestId !== "string"
                || !/^\d+$/.test(evidence.requestId)
                || [
                    "promoterName",
                    "resourceName",
                    "resourceUrl",
                    "packageName",
                    "amount",
                    "promotionStatus",
                    "uploadedAt"
                ].some((field) => typeof evidence[field] !== "string")
                || !["pending", "verified", "rejected"].includes(
                    evidence.verificationStatus
                )
                || (
                    evidence.verificationNote !== null
                    && typeof evidence.verificationNote !== "string"
                )
                || (
                    evidence.verifiedAt !== null
                    && typeof evidence.verifiedAt !== "string"
                )
                || (
                    evidence.agentId !== null
                    && typeof evidence.agentId !== "string"
                )
            ));

            if (hasInvalidEvidence) {
                throw new Error("The payment evidence list contains invalid data.");
            }

            paymentsBody.dataset.queueState = "ready";
            if (evidenceList.length === 0) {
                renderPaymentQueueState("No payment evidence found.");
                updateOverviewStats();
                return;
            }

            paymentsBody.replaceChildren(
                ...evidenceList.map(createPaymentEvidenceRow)
            );
            updateOverviewStats();
            filterPayments();
        } catch (error) {
            console.error("Unable to load payment evidence.", error);
            paymentsBody.dataset.queueState = "error";
            renderPaymentQueueState(
                "Unable to load payment evidence. Please retry.",
                true
            );
            updateOverviewStats();
        }
    }

    // -------------------------------------------------------------------------
    // 7. Initialize Account Info & Prototype Data Maps
    // -------------------------------------------------------------------------
    initSettings();
    initAccountMenu();

    const promotionNotes = new Map();
    const ticketThreads = new Map([
        ["TKT-2094", ["Dawit Tadesse: I tried uploading my CBE receipt twice and got a timeout error."]],
        ["TKT-2091", ["Sara Mohammed: Can you confirm when my 20-point placement starts?", `${currentAgentName}: Your placement is scheduled to go live tomorrow at 08:00 UTC.`]],
        ["TKT-2085", ["Abebe Bikila: I need help updating my account email.", `${currentAgentName}: Your account email has been updated and verified.`]]
    ]);

    // -------------------------------------------------------------------------
    // 8. Promotions Actions
    // -------------------------------------------------------------------------
    promotionsBody?.addEventListener("click", (event) => {
        const btn = event.target.closest("button[data-action]");
        if (!btn) return;
        const row = btn.closest("tr[data-id]");
        if (!row) return;

        const id = row.dataset.id || "";
        const promoter = row.dataset.promoter || "";
        const subject = row.dataset.subject || "";
        const action = btn.dataset.action;

        if (action === "approve-promotion" || action === "reject-promotion") {
            if (row.dataset.decisionPending === "true") return;
            const decision = action === "approve-promotion" ? "approve" : "reject";
            const decisionLabel = decision === "approve" ? "Approve" : "Reject";
            if (!window.confirm(`${decisionLabel} promotion request PRM-${id}?`)) return;
            void submitPromotionDecision(row, decision);
            return;
        }

        if (action === "respond-promotion") {
            openDialog({
                kicker: "Promotion Inquiry",
                title: `Respond to ${id}`,
                render: (container) => {
                    const meta = createMetaBox([
                        ["Promoter", promoter],
                        ["Package", subject]
                    ]);

                    const form = createDialogTextareaForm({
                        labelText: "Response message",
                        placeholder: "Write your response to the promoter...",
                        submitLabel: "Send Response",
                        initialValue: promotionNotes.get(id) || "",
                        rows: 4,
                        onSubmit: (message) => {
                            promotionNotes.set(id, message);
                            addActivity(`Sent response to ${promoter} regarding ${id}.`);
                            closeDialog();
                        }
                    });

                    container.append(meta, form);
                }
            });
            return;
        }

        if (action === "view-promotion") {
            openDialog({
                kicker: "Promotion Details",
                title: id,
                render: (container) => {
                    const entries = [
                        ["Promoter", promoter],
                        ["Package", subject],
                        ["Status", row.dataset.status || ""]
                    ];
                    const note = promotionNotes.get(id);
                    if (note) entries.push(["Agent Note", note]);
                    container.appendChild(createMetaBox(entries));
                }
            });
        }
    });

    // -------------------------------------------------------------------------
    // 9. Payment Verification Actions
    // -------------------------------------------------------------------------
    async function submitPaymentDecision(row, action, note, submitButton) {
        if (row.dataset.verificationPending === "true") return;

        const evidenceId = row.dataset.evidenceId || "";
        const verificationStatus = action === "verify" ? "verified" : "rejected";
        const actionButtons = Array.from(row.querySelectorAll("button[data-action]"));

        row.dataset.verificationPending = "true";
        row.setAttribute("aria-busy", "true");
        actionButtons.forEach((button) => {
            button.disabled = true;
        });
        submitButton.disabled = true;
        submitButton.textContent = action === "verify" ? "Verifying..." : "Rejecting...";

        try {
            const response = await fetch(
                `/api/staff/payment-evidence/${encodeURIComponent(evidenceId)}/${action}`,
                {
                    method: "POST",
                    credentials: "same-origin",
                    headers: {
                        Accept: "application/json",
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({ note })
                }
            );
            const payload = await response.json();

            if (!response.ok) {
                throw new Error(
                    payload?.message || "The payment decision could not be saved."
                );
            }
// Makes sure the server returned the expected payment verification result.
            if (
                String(payload.evidenceId) !== evidenceId
                || payload.verificationStatus !== verificationStatus
                || typeof payload.verifiedAt !== "string"
            ) {
                throw new Error("The server returned an unexpected payment decision.");
            }

            row.dataset.status = verificationStatus;
            row.dataset.verificationNote = payload.verificationNote || "";
            row.dataset.verifiedAt = payload.verifiedAt;
            row.dataset.agentId = String(payload.agentId || "");
            setRowBadge(
                row,
                verificationStatus === "verified" ? "Verified" : "Rejected",
                verificationStatus === "verified" ? "success" : "danger"
            );
            setRowActions(row, [
                { label: "View Proof", action: "view-proof", primary: false }
            ]);
            updateOverviewStats();
            filterPayments();
            addActivity(
                `Payment evidence ${row.dataset.id} was ${verificationStatus}.`
            );
            closeDialog();
        } catch (error) {
            console.error("Unable to record payment decision.", error);
            actionButtons.forEach((button) => {
                button.disabled = false;
            });
            submitButton.disabled = false;
            submitButton.textContent = action === "verify"
                ? "Confirm Verification"
                : "Confirm Rejection";
            showPromotionMessage(
                error instanceof Error
                    ? error.message
                    : "The payment decision could not be saved.",
                true
            );
        } finally {
            delete row.dataset.verificationPending;
            row.removeAttribute("aria-busy");
        }
    }

    function openPaymentEvidenceDialog(row, decision = null) {
        const evidenceId = row.dataset.evidenceId || "";
        const paymentId = row.dataset.id || `PAY-${evidenceId}`;
        const isDecision = decision === "verify" || decision === "reject";
        const decisionLabel = decision === "verify" ? "Verify" : "Reject";

        openDialog({
            kicker: "Payment Verification",
            title: isDecision ? `${decisionLabel} ${paymentId}` : `Proof for ${paymentId}`,
            render: (container) => {
                const proofImage = document.createElement("img");
                proofImage.alt = `Submitted payment proof for ${paymentId}`;
                proofImage.style.display = "block";
                proofImage.style.maxWidth = "100%";
                proofImage.style.maxHeight = "60vh";
                proofImage.style.objectFit = "contain";
                proofImage.src = `/api/staff/payment-evidence/${encodeURIComponent(evidenceId)}/proof`;

                const proofError = document.createElement("p");
                proofError.className = "support-dialog-error";
                proofError.textContent = "The submitted proof could not be loaded.";
                proofError.hidden = true;
                proofImage.addEventListener("error", () => {
                    proofImage.hidden = true;
                    proofError.hidden = false;
                });

                const details = [
                    ["Request ID", `PRM-${row.dataset.requestId || ""}`],
                    ["Promoter", row.dataset.promoter || ""],
                    ["Resource", row.dataset.resourceName || ""],
                    ["Package", row.dataset.packageName || ""],
                    ["Amount", `${row.dataset.amount || ""} ETB`],
                    ["Promotion status", row.dataset.promotionStatus || ""],
                    ["Submitted", row.dataset.date || ""],
                    ["Verification status", row.dataset.status || ""]
                ];
                if (row.dataset.verifiedAt) {
                    details.push(["Decision time", row.dataset.verifiedAt]);
                }
                if (row.dataset.verificationNote) {
                    details.push(["Verification note", row.dataset.verificationNote]);
                }

                container.append(
                    proofImage,
                    proofError,
                    createMetaBox(details)
                );

                if (!isDecision) return;

                const form = document.createElement("form");
                form.className = "support-dialog-form";
                const label = document.createElement("label");
                label.className = "rg-label";
                label.htmlFor = "paymentVerificationNote";
                label.textContent = "Verification note (optional)";

                const noteInput = document.createElement("textarea");
                noteInput.id = "paymentVerificationNote";
                noteInput.className = "rg-textarea";
                noteInput.rows = 3;
                noteInput.maxLength = 65535;
                noteInput.placeholder = "Add a note about this payment decision...";

                const submitButton = document.createElement("button");
                submitButton.type = "submit";
                submitButton.className = "rg-btn rg-btn-primary";
                submitButton.textContent = decision === "verify"
                    ? "Confirm Verification"
                    : "Confirm Rejection";

                form.append(label, noteInput, submitButton);
                form.addEventListener("submit", (event) => {
                    event.preventDefault();
                    if (row.dataset.status !== "pending") return;
                    const confirmation = decision === "verify"
                        ? `Verify payment evidence ${paymentId}?`
                        : `Reject payment evidence ${paymentId}?`;
                    if (!window.confirm(confirmation)) return;
                    void submitPaymentDecision(
                        row,
                        decision,
                        noteInput.value.trim(),
                        submitButton
                    );
                });
                container.appendChild(form);
            }
        });
    }

    paymentsBody?.addEventListener("click", (event) => {
        const btn = event.target.closest("button[data-action]");
        if (!btn) return;
        const row = btn.closest("tr[data-id]");
        if (!row) return;

        const action = btn.dataset.action;

        if (action === "view-proof") {
            openPaymentEvidenceDialog(row);
            return;
        }

        if (action === "verify-payment" || action === "reject-payment") {
            if (
                row.dataset.status !== "pending"
                || row.dataset.verificationPending === "true"
            ) {
                return;
            }
            openPaymentEvidenceDialog(
                row,
                action === "verify-payment" ? "verify" : "reject"
            );
            return;
        }
    });

    // -------------------------------------------------------------------------
    // 10. Support Ticket Actions
    // -------------------------------------------------------------------------
    ticketsBody?.addEventListener("click", (event) => {
        const btn = event.target.closest("button[data-action]");
        if (!btn) return;
        const row = btn.closest("tr[data-id]");
        if (!row) return;

        const id = row.dataset.id || "";
        const subject = row.dataset.subject || "";
        const user = row.dataset.user || "";
        const action = btn.dataset.action;

        if (action === "assign-ticket") {
            row.dataset.assignee = currentAgentName;
            row.dataset.status = "in_progress";
            const assigneeCell = row.querySelector('[data-cell="assignee"]');
            if (assigneeCell) assigneeCell.textContent = currentAgentName;
            setRowBadge(row, "In Progress", "info");
            setRowActions(row, [
                { label: "Reply", action: "reply-ticket", primary: true },
                { label: "Resolve", action: "resolve-ticket", primary: false }
            ]);
            updateOverviewStats();
            addActivity(`Ticket ${id} assigned to ${currentAgentName} (In Progress).`);
            filterTickets();
            return;
        }

        if (action === "resolve-ticket") {
            row.dataset.status = "resolved";
            setRowBadge(row, "Resolved", "success");
            setRowActions(row, [
                { label: "View Thread", action: "view-ticket", primary: false },
                { label: "Close", action: "close-ticket", primary: false }
            ]);
            updateOverviewStats();
            addActivity(`Support ticket ${id} (${subject}) was marked Resolved.`);
            filterTickets();
            return;
        }

        if (action === "close-ticket") {
            row.dataset.status = "closed";
            setRowBadge(row, "Closed", "neutral");
            setRowActions(row, [{ label: "View Thread", action: "view-ticket", primary: false }]);
            updateOverviewStats();
            addActivity(`Support ticket ${id} was closed.`);
            filterTickets();
            return;
        }

        if (action === "reply-ticket" || action === "view-ticket") {
            const isReply = action === "reply-ticket";
            openDialog({
                kicker: "Support Ticket",
                title: `${id} — ${subject}`,
                render: (container) => {
                    const meta = createMetaBox([
                        ["Submitted By", user],
                        ["Assigned To", row.dataset.assignee || "Unassigned"],
                        ["Status", row.dataset.status || ""]
                    ]);

                    const threadWrap = document.createElement("div");
                    threadWrap.className = "support-dialog-thread";
                    const messages = ticketThreads.get(id) || [];
                    messages.forEach((msg) => {
                        const item = document.createElement("div");
                        item.className = "support-thread-item";
                        item.textContent = msg;
                        threadWrap.appendChild(item);
                    });

                    container.append(meta, threadWrap);

                    if (isReply) {
                        container.appendChild(createDialogTextareaForm({
                            labelText: "Reply message",
                            placeholder: "Write a reply to the user...",
                            submitLabel: "Send Reply",
                            onSubmit: (replyText) => {
                                if (!ticketThreads.has(id)) ticketThreads.set(id, []);
                                ticketThreads.get(id).push(`${currentAgentName}: ${replyText}`);
                                if (row.dataset.status === "open") {
                                    row.dataset.status = "in_progress";
                                    row.dataset.assignee = currentAgentName;
                                    const assigneeCell = row.querySelector('[data-cell="assignee"]');
                                    if (assigneeCell) assigneeCell.textContent = currentAgentName;
                                    setRowBadge(row, "In Progress", "info");
                                    setRowActions(row, [
                                        { label: "Reply", action: "reply-ticket", primary: true },
                                        { label: "Resolve", action: "resolve-ticket", primary: false }
                                    ]);
                                }
                                updateOverviewStats();
                                addActivity(`Replied to support ticket ${id}.`);
                                filterTickets();
                                closeDialog();
                            }
                        }));
                    }
                }
            });
        }
    });

    updateOverviewStats();
    loadPromotionRequests();
    loadPaymentEvidence();
}());

    (() => {
        const $ = id => document.getElementById(id);
        let currentLanguage = 'en';

        function showNotice(text) {
            const notice = $('supportNotice');
            if (!notice) return;
            notice.textContent = text;
            notice.hidden = false;
        }

        function addAuditRow(actionLabel, badgeClass, target, details) {
            const tbody = $('audit-log-body');
            if (!tbody) return;
            const now = new Date();
            const stamp = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>Today · ${stamp}</td>
                <td>${$('profile-display-name')?.textContent || 'Support Agent'}</td>
                <td><span class="rg-badge ${badgeClass}"></span></td>
                <td></td>
                <td></td>
            `;
            tr.querySelector('.rg-badge').textContent = actionLabel;
            tr.children[3].textContent = target;
            tr.children[4].textContent = details;
            tbody.prepend(tr);
        }

        /* Mirror support-dashboard.js activity additions into the Audit Log table */
        const activityFeed = $('supportActivityList');
        if (activityFeed) {
            let lastCount = activityFeed.children.length;
            const feedObserver = new MutationObserver(() => {
                if (activityFeed.children.length > lastCount) {
                    const newest = activityFeed.firstElementChild;
                    if (newest) {
                        addAuditRow(
                            currentLanguage === 'am' ? 'የስርዓት እርምጃ' : 'Support Action',
                            'rg-badge--info',
                            'Dashboard',
                            newest.textContent.trim()
                        );
                    }
                    lastCount = activityFeed.children.length;
                }
            });
            feedObserver.observe(activityFeed, { childList: true });
        }

        /* Manual Phone / Email Contact Logging on Tickets */
        $('tickets-table-body')?.addEventListener('click', event => {
            const btn = event.target.closest('[data-action="log-phone"], [data-action="log-email"]');
            if (!btn) return;
            const row = btn.closest('tr');
            if (!row) return;
            const isPhone = btn.dataset.action === 'log-phone';
            const channelCell = row.querySelector('[data-cell="channel"]');
            const ticketId = row.dataset.id || 'Ticket';
            const contactTarget = isPhone ? row.dataset.phone : row.dataset.email;

            row.dataset.channel = isPhone ? 'Phone' : 'Email';
            if (channelCell) {
                channelCell.innerHTML = isPhone
                    ? `<span class="rg-badge rg-badge--info">${currentLanguage === 'am' ? 'ስልክ' : 'Phone'}</span>`
                    : `<span class="rg-badge rg-badge--success">${currentLanguage === 'am' ? 'ኢሜይል' : 'Email'}</span>`;
            }
            const actionLabel = isPhone
                ? (currentLanguage === 'am' ? 'በስልክ ተገናኝቷል' : 'Manual Phone Contact')
                : (currentLanguage === 'am' ? 'በኢሜይል ተገናኝቷል' : 'Manual Email Contact');
            const msg = currentLanguage === 'am'
                ? `ለ ${ticketId} (${contactTarget}) ምላሽ መላኩ ተመዝግቧል።`
                : `Logged manual ${isPhone ? 'phone' : 'email'} response for ${ticketId} (${contactTarget}).`;
            addAuditRow(actionLabel, isPhone ? 'rg-badge--info' : 'rg-badge--success', ticketId, msg);
            showNotice(msg);
        });

        /* Manage Promotion Pages Content forms */
        document.querySelectorAll('[data-page-form]').forEach(form => {
            form.addEventListener('submit', event => {
                event.preventDefault();
                const pageName = form.getAttribute('data-page-form');
                const statusEl = form.querySelector('[data-page-status]');
                if (statusEl) {
                    statusEl.textContent = currentLanguage === 'am' ? 'ተቀምጧል (ቅድመ-እይታ)' : 'Saved (preview mode)';
                }
                const actionLabel = currentLanguage === 'am' ? 'የማስተዋወቂያ ገጽ ተዘምኗል' : 'Page Content Updated';
                const msg = currentLanguage === 'am'
                    ? `የ"${pageName}" ገጽ ይዘት ተዘምኗል።`
                    : `Updated ${pageName} page content (preview mode).`;
                addAuditRow(actionLabel, 'rg-badge--info', pageName, msg);
                showNotice(msg);
            });
        });

        /* Support Agent Profile Popup Controls */
        const profileModal = $('supportProfileModal');
        const headerProfileBtn = $('headerProfileBtn');
        const drawerProfileLink = $('drawerProfileLink');
        const closeProfileBtn = $('closeProfileModalBtn');
        const profileViews = Array.from(document.querySelectorAll('.owner-profile-view'));

        function showProfileView(viewId) {
            profileViews.forEach(view => {
                view.hidden = view.id !== viewId;
            });
        }

        function openProfileModal() {
            if (!profileModal) return;
            showProfileView('profileMenuView');
            profileModal.hidden = false;
            document.body.classList.add('modal-open');
            profileModal.querySelector('.owner-profile-menu-btn')?.focus();
        }

        function closeProfileModal() {
            if (!profileModal) return;
            profileModal.hidden = true;
            document.body.classList.remove('modal-open');
        }

        headerProfileBtn?.addEventListener('click', event => {
            event.preventDefault();
            openProfileModal();
        });
// Open the profile modal when redirected from the homepage.
if (new URLSearchParams(window.location.search).get('openProfile') === '1') {
    openProfileModal();
    window.history.replaceState({}, document.title, window.location.pathname);
}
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
            if (event.key === 'Escape' && profileModal && !profileModal.hidden) {
                closeProfileModal();
            }
        });

        /* Profile preview update & password validation */
        const profileForm = $('profile-form');
        profileForm?.addEventListener('submit', event => {
            event.preventDefault();
            const fullNameInput = $('agent-full-name');
            const usernameInput = $('agent-username');
            const name = (fullNameInput?.value || '').trim() || 'Support Agent';
            const username = (usernameInput?.value || '').trim().replace(/^@+/, '') || 'support.agent';
            if ($('profile-display-name')) $('profile-display-name').textContent = name;
            if ($('profile-display-username')) $('profile-display-username').textContent = '@' + username;
            const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0].toUpperCase()).join('') || 'SA';
            if ($('profile-initials')) $('profile-initials').textContent = initials;
            const msg = $('profile-form-message');
            if (msg) {
                msg.textContent = currentLanguage === 'am'
                    ? 'የመገለጫ ቅድመ-እይታ ተዘምኗል።'
                    : 'Profile preview updated.';
            }
        });

        const passwordForm = $('password-form');

passwordForm?.addEventListener('submit', async event => {
    event.preventDefault();

    const currentPassword = $('current-password')?.value || '';
    const newPassword = $('new-password')?.value || '';
    const confirmPassword = $('confirm-password')?.value || '';
    const msg = $('password-form-message');

    if (!msg) return;

    if (newPassword !== confirmPassword) {
        msg.textContent = 'New password and confirmation do not match.';
        return;
    }

    const csrfToken = document.querySelector('meta[name="csrf-token"]')?.content || '';

    if (!csrfToken) {
        msg.textContent = 'Security token missing. Refresh the page and try again.';
        return;
    }

    msg.textContent = 'Updating password...';

    try {
        const response = await fetch('/api/support-agent/change-password', {
            method: 'PUT',
            credentials: 'same-origin',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRF-Token': csrfToken
            },
            body: JSON.stringify({
                currentPassword,
                newPassword,
                confirmPassword
            })
        });

        const result = await response.json();

        if (!response.ok) {
            msg.textContent = result.message || 'Password update failed.';
            return;
        }

        if (result.csrf_token) {
            document.querySelector('meta[name="csrf-token"]').content =
                result.csrf_token;
        }

        msg.textContent = result.message || 'Password changed successfully.';
        passwordForm.reset();

    } catch (error) {
        msg.textContent = 'Server connection failed. Please try again.';
    }
});
        /* Profile image upload preview */
/* Support Agent profile photo upload and saved-photo loading */
const photoInput = $('profile-image-input');
const profileImage = $('profile-image');
const initialsElement = $('profile-initials');
const photoMessage = $('profile-image-message');

function setProfilePhoto(photoPath) {
    if (!photoPath) return;

    const headerImage = $('support-header-profile-image');
    const headerInitials = $('support-header-profile-initials');

    function showPhoto() {
        if (profileImage) profileImage.hidden = false;
        if (initialsElement) initialsElement.hidden = true;

        if (headerImage) headerImage.hidden = false;
        if (headerInitials) headerInitials.hidden = true;
    }

    function showInitials() {
        if (profileImage) profileImage.hidden = true;
        if (initialsElement) initialsElement.hidden = false;

        if (headerImage) headerImage.hidden = true;
        if (headerInitials) headerInitials.hidden = false;
    }

    if (profileImage) {
        profileImage.onload = showPhoto;
        profileImage.onerror = showInitials;
        profileImage.src = photoPath;
    }

    if (headerImage) {
        headerImage.onload = showPhoto;
        headerImage.onerror = showInitials;
        headerImage.src = photoPath;
    }
}

async function loadSupportAgentProfile() {
    try {
        const response = await fetch('/api/support-agent/profile', {
            method: 'GET',
            credentials: 'same-origin',
            headers: {
                'Accept': 'application/json'
            }
        });

        const result = await response.json();

        if (!response.ok) return;

        if (result.csrf_token) {
            const csrfMeta = document.querySelector('meta[name="csrf-token"]');
            if (csrfMeta) csrfMeta.content = result.csrf_token;
        }

        const profile = result.profile || {};
        const headerInitials = $('support-header-profile-initials');

if (headerInitials && profile.name) {
    headerInitials.textContent = profile.name
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map(part => part[0].toUpperCase())
        .join('');
}

        if (profile.name && $('profile-display-name')) {
            $('profile-display-name').textContent = profile.name;
        }

        if (profile.username && $('profile-display-username')) {
            $('profile-display-username').textContent = '@' + profile.username;
        }

        if (profile.profilePhoto) {
            setProfilePhoto(profile.profilePhoto);
        }
    } catch (error) {
        console.error('Could not load Support Agent profile:', error);
    }
}

loadSupportAgentProfile();

if (photoInput && profileImage && initialsElement) {
    photoInput.addEventListener('change', async () => {
        const file = photoInput.files?.[0];

        if (!file) return;

        const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];

        if (!allowedTypes.includes(file.type)) {
            if (photoMessage) {
                photoMessage.textContent = 'Choose a PNG, JPG, or WebP image.';
            }
            photoInput.value = '';
            return;
        }

        if (file.size <= 0 || file.size > 5 * 1024 * 1024) {
            if (photoMessage) {
                photoMessage.textContent = 'The image must be 5 MB or smaller.';
            }
            photoInput.value = '';
            return;
        }

        const csrfToken =
            document.querySelector('meta[name="csrf-token"]')?.content || '';

        if (!csrfToken) {
            if (photoMessage) {
                photoMessage.textContent =
                    'Security token missing. Refresh the page and try again.';
            }
            photoInput.value = '';
            return;
        }

        const formData = new FormData();
        formData.append('profilePhoto', file);

        if (photoMessage) {
            photoMessage.textContent = 'Uploading profile photo...';
        }

        photoInput.disabled = true;

        try {
            const response = await fetch('/api/support-agent/profile/photo', {
                method: 'POST',
                credentials: 'same-origin',
                headers: {
                    'X-CSRF-Token': csrfToken,
                    'Accept': 'application/json'
                },
                body: formData
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || 'Profile photo upload failed.');
            }

            if (result.csrf_token) {
                const csrfMeta = document.querySelector('meta[name="csrf-token"]');
                if (csrfMeta) csrfMeta.content = result.csrf_token;
            }

            setProfilePhoto(result.profilePhoto);

            if (photoMessage) {
                photoMessage.textContent =
                    result.message || 'Profile photo saved successfully.';
            }
        } catch (error) {
            if (photoMessage) {
                photoMessage.textContent =
                    error.message || 'Upload failed. Please try again.';
            }
        } finally {
            photoInput.disabled = false;
            photoInput.value = '';
        }
    });
}

        /* Full-page English <-> Amharic translation */
        const am = {
            'Customer Support Dashboard | RightGuide': 'የደንበኛ ድጋፍ ዳሽቦርድ | RightGuide',
            'Customer Support': 'የደንበኛ ድጋፍ',
            'Overview': 'አጠቃላይ እይታ',
            'Promotions': 'ማስተዋወቂያዎች',
            'Payments': 'ክፍያዎች',
            'Support': 'ድጋፍ',
            'Announcements': 'ማስታወቂያዎች',
            'Promo Pages': 'የማስተዋወቂያ ገጾች',
            'Audit Log': 'የኦዲት መዝገብ',
            'Language': 'ቋንቋ',
            'Page settings': 'የገጽ ቅንብሮች',
            'Dark mode': 'ጨለማ ሁነታ',
            'Text size': 'የጽሑፍ መጠን',
            'Default': 'መደበኛ',
            'Small': 'ትንሽ',
            'Large': 'ትልቅ',
            'Reduce animations': 'እንቅስቃሴዎችን ቀንስ',
            'Exit': 'ውጣ',
            'Dashboard': 'ዳሽቦርድ',
            'Promotion requests (Step 1)': 'የማስተዋወቂያ ጥያቄዎች (ደረጃ 1)',
            'Payment verification': 'የክፍያ ማረጋገጫ',
            'Support & promoter requests': 'የድጋፍ እና የአስተዋዋቂ ጥያቄዎች',
            'Announcements status': 'የማስታወቂያዎች ሁኔታ',
            'Manage promotion pages': 'የማስተዋወቂያ ገጾችን ያስተዳድሩ',
            'Activity / audit log': 'የእንቅስቃሴ / ኦዲት መዝገብ',
            'Explore': 'ያስሱ',
            'Recommend': 'ይምከሩ',
            'Add language': 'ቋንቋ ያክሉ',
            'Promoted channels': 'የተስተዋወቁ ቻናሎች',
            'Accounts': 'መለያዎች',
            'Your profile': 'መገለጫዎ',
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
            'SUPPORT MANAGEMENT': 'የድጋፍ አስተዳደር',
            'Customer Support Dashboard': 'የደንበኛ ድጋፍ ዳሽቦርድ',
            'Complete Step 1 promotion and payment verification, respond manually to promoter requests by phone or email, check announcement statuses, and manage promotion pages.': 'የደረጃ 1 ማስተዋወቂያ እና የክፍያ ማረጋገጫን ያጠናቅቁ፣ ለአስተዋዋቂ ጥያቄዎች በስልክ ወይም በኢሜይል ምላሽ ይስጡ፣ የማስታወቂያ ሁኔታዎችን ይመልከቱ እና የማስተዋወቂያ ገጾችን ያስተዳድሩ።',
            'Pending Payments': 'በመጠባበቅ ላይ ያሉ ክፍያዎች',
            'Verified Payments': 'የተረጋገጡ ክፍያዎች',
            'Active Tickets': 'ንቁ ቲኬቶች',
            'Resolved Tickets': 'የተፈቱ ቲኬቶች',
            'Promotion Requests (Step 1 · Channel Review)': 'የማስተዋወቂያ ጥያቄዎች (ደረጃ 1 · የቻናል ግምገማ)',
            'Review channel promotion requests submitted from the New Promotion page. Approving notifies the promoter and forwards the request to Admin (Step 2) after payment verification.': 'ከአዲስ ማስተዋወቂያ ገጽ የቀረቡ የቻናል ማስተዋወቂያ ጥያቄዎችን ይገምግሙ። ማጽደቅ ለአስተዋዋቂው ማሳወቂያ ይልካል እና ከክፍያ ማረጋገጫ በኋላ ወደ አስተዳዳሪ (ደረጃ 2) ያስተላልፋል።',
            'Step 1 · Part 1': 'ደረጃ 1 · ክፍል 1',
            'Search promotions': 'ማስተዋወቂያዎችን ይፈልጉ',
            'Search ID, promoter, channel, or package...': 'መለያ፣ አስተዋዋቂ፣ ቻናል ወይም ጥቅል ይፈልጉ...',
            'Promotion status': 'የማስተዋወቂያ ሁኔታ',
            'All Statuses': 'ሁሉም ሁኔታዎች',
            'Pending': 'በመጠባበቅ ላይ',
            'Approved': 'ጸድቋል',
            'Rejected': 'ውድቅ ተደርጓል',
            'Completed': 'ተጠናቋል',
            'Cancelled': 'ተሰርዟል',
            'Requested date': 'የተጠየቀበት ቀን',
            'Reset': 'ዳግም አስጀምር',
            'Request ID': 'የጥያቄ መለያ',
            'Promoter': 'አስተዋዋቂ',
            'Channel / URL': 'ቻናል / አድራሻ',
            'Package / Placement': 'ጥቅል / ማስቀመጫ ቦታ',
            'Requested': 'የተጠየቀበት',
            'Status': 'ሁኔታ',
            'Actions': 'እርምጃዎች',
            'Dawit Tadesse': 'ዳዊት ታደሰ',
            'Featured Channel Spotlight (7 Days)': 'ተለይቶ የቀረበ ቻናል ማሳያ (7 ቀናት)',
            'Dec 16, 2026': 'ታኅሣሥ 16, 2026',
            'Respond': 'ምላሽ ስጥ',
            'Approve': 'አጽድቅ',
            'Reject': 'ውድቅ አድርግ',
            'Sara Mohammed': 'ሳራ መሐመድ',
            'Homepage Feature (14 Days)': 'የመነሻ ገጽ ማሳያ (14 ቀናት)',
            'Dec 14, 2026': 'ታኅሣሥ 14, 2026',
            'View': 'ይመልከቱ',
            'Payment Verification (Step 1 · Payment Proof)': 'የክፍያ ማረጋገጫ (ደረጃ 1 · የክፍያ ማስረጃ)',
            'Manually inspect bank-transfer screenshots submitted from the Submit Promotion page. Verifying notifies the promoter and passes the promotion to Admin.': 'ከማስተዋወቂያ ማቅረቢያ ገጽ የቀረቡ የባንክ ዝውውር ቅጽበታዊ ገጽ እይታዎችን በእጅ ይመርምሩ። ማረጋገጥ ለአስተዋዋቂው ያሳውቃል እና ማስተዋወቂያውን ወደ አስተዳዳሪ ያስተላልፋል።',
            'Step 1 · Part 2': 'ደረጃ 1 · ክፍል 2',
            'Search payments': 'ክፍያዎችን ይፈልጉ',
            'Search payment ID, request ID, reference, or promoter...': 'የክፍያ መለያ፣ የጥያቄ መለያ፣ ማጣቀሻ ወይም አስተዋዋቂ ይፈልጉ...',
            'Verification status': 'የማረጋገጫ ሁኔታ',
            'Verified': 'ተረጋግጧል',
            'Submission date': 'የቀረበበት ቀን',
            'Payment ID': 'የክፍያ መለያ',
            'Amount': 'መጠን',
            'Submitted': 'የቀረበበት',
            '500 ETB': '500 ብር',
            'View Receipt': 'ደረሰኝ ይመልከቱ',
            'Verify': 'አረጋግጥ',
            'Hanna Tesfaye': 'ሐና ተስፋዬ',
            '800 ETB': '800 ብር',
            'Support & Promoter Requests': 'የድጋፍ እና የአስተዋዋቂ ጥያቄዎች',
            'Handle promotion-related complaints and inquiries from the Support page, and log manual responses sent by phone or email.': 'ከድጋፍ ገጽ የቀረቡ ከማስተዋወቂያ ጋር የተያያዙ ቅሬታዎችን እና ጥያቄዎችን ይያዙ እና በስልክ ወይም በኢሜይል የተላኩ ምላሾችን ይመዝግቡ።',
            'Manual Phone / Email': 'በስልክ / ኢሜይል ምላሽ',
            'Search tickets': 'ቲኬቶችን ይፈልጉ',
            'Search ticket ID, subject, promoter, phone, or email...': 'የቲኬት መለያ፣ ርዕስ፣ አስተዋዋቂ፣ ስልክ ወይም ኢሜይል ይፈልጉ...',
            'Ticket status': 'የቲኬት ሁኔታ',
            'Open': 'ክፍት',
            'In Progress': 'በሂደት ላይ',
            'Resolved': 'ተፈቷል',
            'Closed': 'ተዘግቷል',
            'Updated date': 'የተዘመነበት ቀን',
            'Ticket ID': 'የቲኬት መለያ',
            'Subject': 'ርዕስ',
            'Submitted By & Contact': 'ያቀረበው እና መገኛ',
            'Response Channel': 'የምላሽ መንገድ',
            'Assigned To': 'የተመደበለት',
            'Updated': 'የተዘመነበት',
            'Promotion Payment Receipt Upload Error': 'የማስተዋወቂያ ክፍያ ደረሰኝ መጫን ስህተት',
            'Awaiting contact': 'ምላሽ በመጠበቅ ላይ',
            'Unassigned': 'ያልተመደበ',
            'Dec 17, 2026': 'ታኅሣሥ 17, 2026',
            'Assign to me': 'ለእኔ መድብ',
            'Called': 'ተደውሏል',
            'Emailed': 'ኢሜይል ተልኳል',
            'Reply': 'መልስ ስጥ',
            'Resolve': 'ፍታ',
            'Featured Channel Dates Clarification': 'ስለተለየ ቻናል ቀናት ማብራሪያ',
            'Phone': 'ስልክ',
            'Support Agent': 'የድጋፍ ሰራተኛ',
            'Homepage Banner Duration Update': 'የመነሻ ገጽ ባነር ቆይታ ማሻሻያ',
            'Abebe Bikila': 'አበበ ቢቂላ',
            'Email': 'ኢሜይል',
            'View Thread': 'ውይይቱን ይመልከቱ',
            'Close': 'ዝጋ',
            'Announcements Status': 'የማስታወቂያዎች ሁኔታ',
            'Check current announcement statuses published by Admin to answer promoter and user inquiries accurately.': 'የአስተዋዋቂዎችን እና የተጠቃሚዎችን ጥያቄዎች በትክክል ለመመለስ በአስተዳዳሪ የታተሙ የአሁኑን የማስታወቂያ ሁኔታዎች ይመልከቱ።',
            'Read-only': 'ለንባብ ብቻ',
            'Announcement': 'ማስታወቂያ',
            'Placement': 'የማስቀመጫ ቦታ',
            'Linked Promotion': 'የተያያዘ ማስተዋወቂያ',
            'Schedule': 'መርሐግብር',
            'LearnDev Python Bootcamp Spotlight': 'የLearnDev Python ስልጠና ማሳያ',
            'Paid homepage banner promotion': 'የተከፈለበት የመነሻ ገጽ ባነር ማስተዋወቂያ',
            'Homepage Popup & Featured Bar': 'የመነሻ ገጽ ብቅ ባይ እና ተለይቶ የቀረበ ቦታ',
            'Dec 15, 2026 – Dec 29, 2026': 'ታኅሣሥ 15, 2026 – ታኅሣሥ 29, 2026',
            'Published': 'ታትሟል',
            'CodeEthiopia JavaScript Channel Week': 'የCodeEthiopia JavaScript ቻናል ሳምንት',
            'Scheduled upon Admin Step 2 activation': 'በአስተዳዳሪ ደረጃ 2 ሲነቃ የታቀደ',
            'Language Directory': 'የቋንቋ ማውጫ',
            'Dec 18, 2026 – Dec 25, 2026': 'ታኅሣሥ 18, 2026 – ታኅሣሥ 25, 2026',
            'Scheduled': 'ታቅዷል',
            '20-Point Community Reward Promo': 'የ20-ነጥብ የማህበረሰብ ሽልማት ማስተዋወቂያ',
            'Points-based announcement window completed': 'በነጥብ የተደረገ የማስታወቂያ ጊዜ ተጠናቋል',
            'Homepage Banner': 'የመነሻ ገጽ ባነር',
            'Points Reward': 'የነጥብ ሽልማት',
            'Dec 01, 2026 – Dec 10, 2026': 'ታኅሣሥ 01, 2026 – ታኅሣሥ 10, 2026',
            'Archived': 'ተቀምጧል',
            'Manage Promotion Pages Content': 'የማስተዋወቂያ ገጾችን ይዘት ያስተዳድሩ',
            'Update requirements, packages, fees, bank-transfer details, and instructions shown on the three promotion pages.': 'በሦስቱ የማስተዋወቂያ ገጾች ላይ የሚታዩ መስፈርቶችን፣ ጥቅሎችን፣ ክፍያዎችን፣ የባንክ ዝውውር ዝርዝሮችን እና መመሪያዎችን ያዘምኑ።',
            'Support managed': 'በድጋፍ የሚተዳደር',
            'Main overview, placement rules, and promoter instructions.': 'ዋና አጠቃላይ እይታ፣ የማስቀመጫ ደንቦች እና የአስተዋዋቂ መመሪያዎች።',
            'Page Headline': 'የገጽ ርዕስ',
            'Overview & Placement Rules': 'አጠቃላይ እይታ እና የማስቀመጫ ደንቦች',
            'Ready (preview mode)': 'ዝግጁ (የቅድመ-እይታ ሁነታ)',
            'Saved (preview mode)': 'ተቀምጧል (የቅድመ-እይታ ሁነታ)',
            'Save Promotion Center': 'Promotion Center አስቀምጥ',
            'New Promotion': 'አዲስ ማስተዋወቂያ',
            'Channel eligibility rules, placement tiers, and package fees.': 'የቻናል ብቁነት ደንቦች፣ የማስቀመጫ ደረጃዎች እና የጥቅል ክፍያዎች።',
            'Package Fees Summary': 'የጥቅል ክፍያዎች ማጠቃለያ',
            'Channel Requirements': 'የቻናል መስፈርቶች',
            'Save New Promotion': 'New Promotion አስቀምጥ',
            'Submit Promotion': 'ማስተዋወቂያ ያስገቡ',
            'Bank-transfer account details and receipt upload rules.': 'የባንክ ዝውውር መለያ ዝርዝሮች እና የደረሰኝ መጫን ደንቦች።',
            'Bank Account & Holder': 'የባንክ ሂሳብ እና ባለቤት',
            'Payment Proof Instructions': 'የክፍያ ማስረጃ መመሪያዎች',
            'Save Submit Promotion': 'Submit Promotion አስቀምጥ',
            'Activity & Audit Log': 'የእንቅስቃሴ እና ኦዲት መዝገብ',
            'Recorded verification, manual promoter contact, ticket resolution, and promotion-page update actions.': 'የተመዘገቡ ማረጋገጫዎች፣ የስልክ/ኢሜይል የአስተዋዋቂ ግንኙነቶች፣ የቲኬት መፍትሄዎች እና የማስተዋወቂያ ገጽ ማሻሻያዎች።',
            'Audit trail': 'የኦዲት መዝገብ',
            'Timestamp': 'ጊዜ',
            'Agent': 'ሰራተኛ',
            'Action': 'እርምጃ',
            'Target': 'ዒላማ',
            'Details': 'ዝርዝሮች',
            'Payment Verified': 'ክፍያ ተረጋግጧል',
            'Manual Phone Contact': 'የስልክ ግንኙነት',
            'Manual Email Contact': 'የኢሜይል ግንኙነት',
            'Step 1 Approved': 'ደረጃ 1 ጸድቋል',
            'Page Content Updated': 'የገጽ ይዘት ተዘምኗል',
            'Support Agent profile': 'የድጋፍ ሰራተኛ መገለጫ',
            'Manage your account information and profile image.': 'የመለያ መረጃዎን እና የመገለጫ ምስልዎን ያስተዳድሩ።',
            'Current profile': 'የአሁኑ መገለጫ',
            'View your account information and profile image': 'የመለያ መረጃዎን እና የመገለጫ ምስልዎን ይመልከቱ',
            'Profile update': 'መገለጫ አዘምን',
            'Edit your full name and username': 'ሙሉ ስምዎን እና የተጠቃሚ ስምዎን ያስተካክሉ',
            'Password change': 'የይለፍ ቃል ቀይር',
            'Use your current password and choose a new one': 'የአሁኑን የይለፍ ቃልዎን ይጠቀሙ እና አዲስ ይምረጡ',
            '← Back to options': '← ወደ አማራጮች ተመለስ',
            'Choose profile image': 'የመገለጫ ምስል ይምረጡ',
            'PNG, JPG, or WebP · maximum 5 MB': 'PNG፣ JPG ወይም WebP · ከፍተኛው 5 ሜባ',
            'Image is a local preview until profile storage is connected.': 'የመገለጫ ማከማቻ እስኪገናኝ ድረስ ምስሉ የአካባቢ ቅድመ-እይታ ነው።',
            'Full name': 'ሙሉ ስም',
            'Username': 'የተጠቃሚ ስም',
            'Update profile preview': 'የመገለጫ ቅድመ-እይታ አዘምን',
            'Change password': 'የይለፍ ቃል ይቀይሩ',
            'Use your current password and choose a new one.': 'የአሁኑን የይለፍ ቃልዎን ይጠቀሙ እና አዲስ ይምረጡ።',
            'Current password': 'የአሁኑ የይለፍ ቃል',
            'New password': 'አዲስ የይለፍ ቃል',
            'Confirm new password': 'አዲሱን የይለፍ ቃል ያረጋግጡ',
            'Validate password change': 'የይለፍ ቃል ለውጥን ያረጋግጡ',
            'Password changes are validated locally until the Support API is connected.': 'የድጋፍ API እስኪገናኝ ድረስ የይለፍ ቃል ለውጦች በአካባቢው ይረጋገጣሉ።',
            'Support action': 'የድጋፍ እርምጃ',
            '© 2026 RightGuide · Customer Support Operations': '© 2026 RightGuide · የደንበኛ ድጋፍ አገልግሎት',
            'Open menu': 'ምናሌ ክፈት',
            'Close menu': 'ምናሌ ዝጋ',
            'Page settings': 'የገጽ ቅንብሮች',
            'Select language': 'ቋንቋ ይምረጡ',
            'Close dialog': 'መስኮቱን ዝጋ',
            'Close support profile dialog': 'የድጋፍ መገለጫ መስኮቱን ዝጋ',
            'Go to support agent profile': 'ወደ የድጋፍ ሰራተኛ መገለጫ ይሂዱ'
        };

        const en = Object.fromEntries(Object.entries(am).map(([key, value]) => [value, key]));
        const normalizedAm = Object.fromEntries(Object.entries(am).map(([k, v]) => [k.replace(/\s+/g, ' ').trim(), v]));
        const normalizedEn = Object.fromEntries(Object.entries(en).map(([k, v]) => [k.replace(/\s+/g, ' ').trim(), v]));

        function translatePage(language) {
            const dictionary = language === 'am' ? normalizedAm : normalizedEn;
            const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
                acceptNode(node) {
                    const tag = node.parentElement?.tagName;
                    if (tag === 'SCRIPT' || tag === 'STYLE') return NodeFilter.FILTER_REJECT;
                    return NodeFilter.FILTER_ACCEPT;
                }
            });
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
            document.querySelectorAll('[placeholder], [aria-label], [title]').forEach(el => {
                ['placeholder', 'aria-label', 'title'].forEach(attr => {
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
        try {
            const saved = localStorage.getItem('rightguide-language');
            if (saved === 'am' || saved === 'en') currentLanguage = saved;
        } catch (error) {}

        if (languageSelector) {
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
        }
    })();