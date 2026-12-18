(function () {
    const root = document.documentElement;
    const $ = (id) => document.getElementById(id);

    // ------------------------------------------
    // 1. Page Settings (synced with index.html)
    // ------------------------------------------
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

    // ------------------------------------------
    // 2. Agent Account Menu & Logout
    // ------------------------------------------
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
                    currentAgentName = staff.name;
                    if ($("agentAccountName")) $("agentAccountName").textContent = staff.name;
                    if ($("agentAvatarInitials")) $("agentAvatarInitials").textContent = getInitials(staff.name);
                }
                if (staff?.role && $("agentAccountRole")) {
                    $("agentAccountRole").textContent =
                        staff.role === "customer_support_agent" ? "Customer Support" : staff.role;
                }
            }
        } catch (error) {
            // Ignore malformed storage values.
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
            sessionStorage.removeItem("rg_staff_user_data");
            window.location.href = "../auth/login.html";
        });
    }

    // ------------------------------------------
    // 3. Workspace Tabs
    // ------------------------------------------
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

    // ------------------------------------------
    // 4. Overview Stats, Counts & Activity Log
    // ------------------------------------------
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

    // ------------------------------------------
    // 5. Table Filtering
    // ------------------------------------------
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

    // ------------------------------------------
    // 6. Dialog & Row Actions
    // ------------------------------------------
    const dialog = $("supportActionDialog");
    const dialogClose = $("supportDialogClose");
    const dialogKicker = $("supportDialogKicker");
    const dialogTitle = $("supportDialogTitle");
    const dialogBody = $("supportDialogBody");

    const promotionNotes = new Map();
    const ticketThreads = new Map([
        ["TKT-2094", ["Dawit Tadesse: I tried uploading my CBE receipt twice and got a timeout error."]],
        ["TKT-2091", ["Sara Mohammed: Can you confirm when my 20-point placement starts?", `${currentAgentName}: Your placement is scheduled to go live tomorrow at 08:00 UTC.`]],
        ["TKT-2085", ["Abebe Bikila: I need help updating my account email.", `${currentAgentName}: Your account email has been updated and verified.`]]
    ]);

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

    // Promotions actions
    promotionsBody?.addEventListener("click", (event) => {
        const btn = event.target.closest("button[data-action]");
        if (!btn) return;
        const row = btn.closest("tr[data-id]");
        if (!row) return;

        const id = row.dataset.id;
        const promoter = row.dataset.promoter;
        const subject = row.dataset.subject;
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
                    const form = document.createElement("form");
                    form.className = "support-dialog-form";

                    const textarea = document.createElement("textarea");
                    textarea.className = "rg-textarea";
                    textarea.rows = 3;
                    textarea.required = true;
                    textarea.placeholder = "Enter rejection reason for the promoter...";

                    const submit = document.createElement("button");
                    submit.type = "submit";
                    submit.className = "rg-btn rg-btn-primary";
                    submit.textContent = "Confirm Rejection";

                    form.append(textarea, submit);
                    form.addEventListener("submit", (submitEvent) => {
                        submitEvent.preventDefault();
                        promotionNotes.set(id, `Rejected: ${textarea.value.trim()}`);
                        row.dataset.status = "rejected";
                        setRowBadge(row, "Rejected", "danger");
                        setRowActions(row, [{ label: "View", action: "view-promotion", primary: false }]);
                        updateOverviewStats();
                        addActivity(`Promotion ${id} was rejected: ${textarea.value.trim()}`);
                        filterPromotions();
                        closeDialog();
                    });

                    container.appendChild(form);
                }
            });
            return;
        }

        if (action === "respond-promotion") {
            openDialog({
                kicker: "Promotion Inquiry",
                title: `Respond to ${id}`,
                render: (container) => {
                    const meta = document.createElement("div");
                    meta.className = "support-dialog-meta";
                    meta.innerHTML = `<div><strong>Promoter:</strong> ${promoter}</div><div><strong>Package:</strong> ${subject}</div>`;

                    const form = document.createElement("form");
                    form.className = "support-dialog-form";

                    const textarea = document.createElement("textarea");
                    textarea.className = "rg-textarea";
                    textarea.rows = 4;
                    textarea.required = true;
                    textarea.placeholder = "Write your response to the promoter...";
                    textarea.value = promotionNotes.get(id) || "";

                    const submit = document.createElement("button");
                    submit.type = "submit";
                    submit.className = "rg-btn rg-btn-primary";
                    submit.textContent = "Send Response";

                    form.append(textarea, submit);
                    form.addEventListener("submit", (submitEvent) => {
                        submitEvent.preventDefault();
                        promotionNotes.set(id, textarea.value.trim());
                        addActivity(`Sent response to ${promoter} regarding ${id}.`);
                        closeDialog();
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
                    const meta = document.createElement("div");
                    meta.className = "support-dialog-meta";
                    const note = promotionNotes.get(id);
                    meta.innerHTML = `
                        <div><strong>Promoter:</strong> ${promoter}</div>
                        <div><strong>Package:</strong> ${subject}</div>
                        <div><strong>Status:</strong> ${row.dataset.status}</div>
                        ${note ? `<div><strong>Agent Note:</strong> ${note}</div>` : ""}
                    `;
                    container.appendChild(meta);
                }
            });
        }
    });

    // Payment verification actions
    function verifyPaymentRow(row) {
        const id = row.dataset.id;
        const amount = row.dataset.amount;
        row.dataset.status = "verified";
        setRowBadge(row, "Verified", "success");
        setRowActions(row, [{ label: "View Receipt", action: "view-proof", primary: false }]);
        updateOverviewStats();
        addActivity(`Payment verification completed for ${id} (${amount}).`);
        filterPayments();
    }

    function openRejectPaymentDialog(row) {
        const id = row.dataset.id;
        openDialog({
            kicker: "Payment Verification",
            title: `Reject ${id}`,
            render: (container) => {
                const form = document.createElement("form");
                form.className = "support-dialog-form";

                const textarea = document.createElement("textarea");
                textarea.className = "rg-textarea";
                textarea.rows = 3;
                textarea.required = true;
                textarea.placeholder = "Enter rejection reason (e.g., unreadable receipt or mismatched amount)...";

                const submit = document.createElement("button");
                submit.type = "submit";
                submit.className = "rg-btn rg-btn-primary";
                submit.textContent = "Confirm Rejection";

                form.append(textarea, submit);
                form.addEventListener("submit", (submitEvent) => {
                    submitEvent.preventDefault();
                    row.dataset.status = "rejected";
                    setRowBadge(row, "Rejected", "danger");
                    setRowActions(row, [{ label: "View Receipt", action: "view-proof", primary: false }]);
                    updateOverviewStats();
                    addActivity(`Payment ${id} was rejected: ${textarea.value.trim()}`);
                    filterPayments();
                    closeDialog();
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

        const id = row.dataset.id;
        const promoter = row.dataset.promoter;
        const amount = row.dataset.amount;
        const bank = row.dataset.bank || "Bank Transfer";
        const ref = row.dataset.ref || "N/A";
        const action = btn.dataset.action;

        if (action === "view-proof") {
            openDialog({
                kicker: "Payment Evidence",
                title: `Receipt for ${id}`,
                render: (container) => {
                    const receipt = document.createElement("div");
                    receipt.className = "receipt-preview";
                    receipt.innerHTML = `
                        <div class="receipt-preview-header">
                            <span>${bank}</span>
                            <span>${amount}</span>
                        </div>
                        <div><strong>Transaction Ref:</strong> ${ref}</div>
                        <div><strong>Sender:</strong> ${promoter}</div>
                        <div><strong>Recipient:</strong> RightGuide Platform</div>
                        <div><strong>Date:</strong> ${row.dataset.date}</div>
                        <div><strong>Verification Status:</strong> ${row.dataset.status}</div>
                    `;
                    container.appendChild(receipt);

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

    // Support ticket actions
    ticketsBody?.addEventListener("click", (event) => {
        const btn = event.target.closest("button[data-action]");
        if (!btn) return;
        const row = btn.closest("tr[data-id]");
        if (!row) return;

        const id = row.dataset.id;
        const subject = row.dataset.subject;
        const user = row.dataset.user;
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
                    const meta = document.createElement("div");
                    meta.className = "support-dialog-meta";
                    meta.innerHTML = `
                        <div><strong>Submitted By:</strong> ${user}</div>
                        <div><strong>Assigned To:</strong> ${row.dataset.assignee || "Unassigned"}</div>
                        <div><strong>Status:</strong> ${row.dataset.status}</div>
                    `;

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
                        const form = document.createElement("form");
                        form.className = "support-dialog-form";

                        const textarea = document.createElement("textarea");
                        textarea.className = "rg-textarea";
                        textarea.rows = 3;
                        textarea.required = true;
                        textarea.placeholder = "Write a reply to the user...";

                        const submit = document.createElement("button");
                        submit.type = "submit";
                        submit.className = "rg-btn rg-btn-primary";
                        submit.textContent = "Send Reply";

                        form.append(textarea, submit);
                        form.addEventListener("submit", (submitEvent) => {
                            submitEvent.preventDefault();
                            const replyText = textarea.value.trim();
                            if (!ticketThreads.has(id)) ticketThreads.set(id, []);
                            ticketThreads.get(id).push(`${currentAgentName}: ${replyText}`);
                            if (row.dataset.status === "open") {
                                row.dataset.status = "in_progress";
                                row.dataset.assignee = currentAgentName;
                                const assigneeCell = row.querySelector('[data-cell="assignee"]');
                                if (assigneeCell) assigneeCell.textContent = currentAgentName;
                                setRowBadge(row, "In Progress", "info");
                            }
                            updateOverviewStats();
                            addActivity(`Replied to support ticket ${id}.`);
                            filterTickets();
                            closeDialog();
                        });

                        container.appendChild(form);
                    }
                }
            });
        }
    });

    initSettings();
    initAccountMenu();
    updateOverviewStats();
}());
