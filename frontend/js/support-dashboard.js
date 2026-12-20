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
        colCount: 6,
        emptyText: "No promotion records match the selected filters."
    });

    const filterPayments = setupTableFilter({
        formSelector: 'form[aria-label="Payment filters"]',
        tbody: paymentsBody,
        searchInputId: "payment-search",
        statusSelectId: "payment-status",
        dateInputId: "payment-date",
        colCount: 6,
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

        if (action === "approve-promotion") {
            row.dataset.status = "approved";
            setRowBadge(row, "Approved", "success");
            setRowActions(row, [{ label: "View", action: "view-promotion", primary: false }]);
            updateOverviewStats();
            addActivity(`Promotion ${id} (${subject}) was approved.`);
            filterPromotions();
            return;
        }

        if (action === "reject-promotion") {
            openDialog({
                kicker: "Promotion Request",
                title: `Reject ${id}`,
                render: (container) => {
                    container.appendChild(createDialogTextareaForm({
                        labelText: "Rejection reason",
                        placeholder: "Enter rejection reason for the promoter...",
                        submitLabel: "Confirm Rejection",
                        onSubmit: (reason) => {
                            promotionNotes.set(id, `Rejected: ${reason}`);
                            row.dataset.status = "rejected";
                            setRowBadge(row, "Rejected", "danger");
                            setRowActions(row, [{ label: "View", action: "view-promotion", primary: false }]);
                            updateOverviewStats();
                            addActivity(`Promotion ${id} was rejected: ${reason}`);
                            filterPromotions();
                            closeDialog();
                        }
                    }));
                }
            });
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
    function verifyPaymentRow(row) {
        const id = row.dataset.id || "";
        const amount = row.dataset.amount || "";
        row.dataset.status = "verified";
        setRowBadge(row, "Verified", "success");
        setRowActions(row, [{ label: "View Receipt", action: "view-proof", primary: false }]);
        updateOverviewStats();
        addActivity(`Payment verification completed for ${id} (${amount}).`);
        filterPayments();
    }

    function openRejectPaymentDialog(row) {
        const id = row.dataset.id || "";
        openDialog({
            kicker: "Payment Verification",
            title: `Reject ${id}`,
            render: (container) => {
                container.appendChild(createDialogTextareaForm({
                    labelText: "Rejection reason",
                    placeholder: "Enter rejection reason (e.g., unreadable receipt or mismatched amount)...",
                    submitLabel: "Confirm Rejection",
                    onSubmit: (reason) => {
                        row.dataset.status = "rejected";
                        setRowBadge(row, "Rejected", "danger");
                        setRowActions(row, [{ label: "View Receipt", action: "view-proof", primary: false }]);
                        updateOverviewStats();
                        addActivity(`Payment ${id} was rejected: ${reason}`);
                        filterPayments();
                        closeDialog();
                    }
                }));
            }
        });
    }

    function createReceiptPreview({ bank, amount, ref, promoter, date, status }) {
        const receipt = document.createElement("div");
        receipt.className = "receipt-preview";

        const header = document.createElement("div");
        header.className = "receipt-preview-header";
        const bankSpan = document.createElement("span");
        bankSpan.textContent = bank;
        const amountSpan = document.createElement("span");
        amountSpan.textContent = amount;
        header.append(bankSpan, amountSpan);

        receipt.append(
            header,
            createMetaRow("Transaction Ref", ref),
            createMetaRow("Sender", promoter),
            createMetaRow("Recipient", "RightGuide Platform"),
            createMetaRow("Date", date),
            createMetaRow("Verification Status", status)
        );
        return receipt;
    }

    paymentsBody?.addEventListener("click", (event) => {
        const btn = event.target.closest("button[data-action]");
        if (!btn) return;
        const row = btn.closest("tr[data-id]");
        if (!row) return;

        const id = row.dataset.id || "";
        const promoter = row.dataset.promoter || "";
        const amount = row.dataset.amount || "";
        const bank = row.dataset.bank || "Bank Transfer";
        const ref = row.dataset.ref || "N/A";
        const action = btn.dataset.action;

        if (action === "view-proof") {
            openDialog({
                kicker: "Payment Evidence",
                title: `Receipt for ${id}`,
                render: (container) => {
                    container.appendChild(createReceiptPreview({
                        bank,
                        amount,
                        ref,
                        promoter,
                        date: row.dataset.date || "",
                        status: row.dataset.status || ""
                    }));

                    if (row.dataset.status === "pending") {
                        const actionRow = document.createElement("div");
                        actionRow.className = "receipt-actions-row";

                        const verifyBtn = document.createElement("button");
                        verifyBtn.type = "button";
                        verifyBtn.className = "rg-btn rg-btn-primary";
                        verifyBtn.textContent = "Verify Payment";
                        verifyBtn.addEventListener("click", () => {
                            verifyPaymentRow(row);
                            closeDialog();
                        });

                        const rejectBtn = document.createElement("button");
                        rejectBtn.type = "button";
                        rejectBtn.className = "rg-btn rg-btn-secondary";
                        rejectBtn.textContent = "Reject Payment";
                        rejectBtn.addEventListener("click", () => {
                            openRejectPaymentDialog(row);
                        });

                        actionRow.append(verifyBtn, rejectBtn);
                        container.appendChild(actionRow);
                    }
                }
            });
            return;
        }

        if (action === "verify-payment") {
            verifyPaymentRow(row);
            return;
        }

        if (action === "reject-payment") {
            openRejectPaymentDialog(row);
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
}());
