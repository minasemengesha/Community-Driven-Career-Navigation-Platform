(() => {
    "use strict";

    // ==========================================
    // SHARED CONFIG & HELPERS
    // ==========================================

    const API = {
        staff: "/api/owner/staff",
        staffStatus: (userId) => `/api/owner/staff/${encodeURIComponent(userId)}/status`,
        profile: "/api/owner/profile",
        profilePhoto: "/api/owner/profile/photo",
        changePassword: "/api/owner/change-password",
        analytics: "/api/analytics/owner-reports"
    };

    const metaCsrf = document.querySelector('meta[name="csrf-token"]');
    let csrfToken = metaCsrf ? metaCsrf.getAttribute("content") || "" : "";

    const toast = document.getElementById("owner-toast");
    let toastTimer = null;

    function getCurrentLanguage() {
        return document.documentElement.lang === "am" ? "am" : "en";
    }

    function showToast(message) {
        if (!toast) return;
        toast.textContent = message;
        toast.hidden = false;
        window.clearTimeout(toastTimer);
        toastTimer = window.setTimeout(() => {
            toast.hidden = true;
        }, 4500);
    }

    function setMessage(element, message, isError = false) {
        if (!element) return;
        element.textContent = message;
        element.style.color = isError ? "#dc2626" : "";
    }

    function updateCsrfToken(token) {
        if (typeof token === "string" && token.length > 0) {
            csrfToken = token;
            if (metaCsrf) metaCsrf.setAttribute("content", token);
        }
    }

    function formatNumber(value) {
        return new Intl.NumberFormat("en-US").format(Number(value) || 0);
    }

    function formatAmount(amount) {
        const num = Number(amount) || 0;
        return `ETB ${new Intl.NumberFormat("en-US", {
            maximumFractionDigits: 2
        }).format(num)}`;
    }

    function formatMonth(month) {
        if (!/^\d{4}-\d{2}$/.test(String(month || ""))) {
            return String(month || "—");
        }
        return new Intl.DateTimeFormat("en-US", {
            month: "long",
            year: "numeric"
        }).format(new Date(`${month}-01T00:00:00`));
    }

    function formatShortMonth(month) {
        if (!/^\d{4}-\d{2}$/.test(String(month || ""))) {
            return String(month || "");
        }
        return new Intl.DateTimeFormat("en-US", {
            month: "short"
        }).format(new Date(`${month}-01T00:00:00`));
    }

    function formatDate(value) {
        if (!value) return "—";
        const date = new Date(String(value).replace(" ", "T"));
        if (Number.isNaN(date.getTime())) {
            return String(value);
        }
        return new Intl.DateTimeFormat("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric"
        }).format(date);
    }

    function getInitials(name) {
        const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
        return parts.slice(0, 2).map((part) => part[0].toUpperCase()).join("") || "SO";
    }

    async function readJsonResponse(response) {
        const contentType = response.headers.get("content-type") || "";
        if (!contentType.includes("application/json")) {
            throw new Error(`Unexpected server response (HTTP ${response.status}).`);
        }
        return response.json();
    }

    // Helper for empty/error table rows using safe DOM APIs.
    function renderTableMessage(tbody, colSpan, message) {
        if (!tbody) return;
        const row = document.createElement("tr");
        const cell = document.createElement("td");
        cell.colSpan = colSpan;
        cell.textContent = message;
        row.appendChild(cell);
        tbody.replaceChildren(row);
    }

    // ==========================================
    // ANALYTICS & REPORTING (GET /api/analytics/owner-reports)
    // ==========================================

    const reportForm = document.getElementById("report-range");
    const dateFromInput = document.getElementById("date-from");
    const dateToInput = document.getElementById("date-to");
    // Restore the default report period from the original PHP dashboard.
const currentDate = new Date();

const currentMonth =
    `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, "0")}`;

const firstDate = new Date(
    currentDate.getFullYear(),
    currentDate.getMonth() - 5,
    1
);

const firstMonth =
    `${firstDate.getFullYear()}-${String(firstDate.getMonth() + 1).padStart(2, "0")}`;

if (dateFromInput && !dateFromInput.value) {
    dateFromInput.value = firstMonth;
}

if (dateToInput && !dateToInput.value) {
    dateToInput.value = currentMonth;
}
    const applyReportButton = document.getElementById("apply-report-button");
    const reportStatusMessage = document.getElementById("report-status-message");
    const periodLabel = document.getElementById("period-label");
    const netPeriodLabel = document.getElementById("net-period-label");
    const engagementChart = document.getElementById("engagement-chart");
    const growthList = document.getElementById("growth-list");
    const monthlyReportRows = document.getElementById("monthly-report-rows");
    const promotionReportRows = document.getElementById("promotion-report-rows");
    const costBreakdownList = document.getElementById("cost-breakdown-list");
    const systemCostsNote = document.getElementById("system-costs-note");
    const costsStatusBadge = document.getElementById("costs-status-badge");
    const topResourcesRows = document.getElementById("top-resources-rows");

    function renderEngagementChart(monthly) {
        if (!engagementChart) return;
        engagementChart.replaceChildren();

        if (!Array.isArray(monthly) || monthly.length === 0) {
            const empty = document.createElement("p");
            empty.className = "owner-muted";
            empty.textContent = "No engagement data for this period.";
            engagementChart.appendChild(empty);
            return;
        }

        const maxVotes = Math.max(
            1,
            ...monthly.map((item) => Number(item.interactions) || 0)
        );

        monthly.forEach((item) => {
            const value = Number(item.interactions) || 0;
            const heightPct = value === 0 ? 4 : Math.max(8, Math.round((value / maxVotes) * 100));

            const wrap = document.createElement("div");
            wrap.className = "owner-chart-month";

            const col = document.createElement("div");
            col.className = "owner-chart-column";

            const bar = document.createElement("span");
            bar.className = "owner-chart-bar";
            bar.style.setProperty("--bar-height", `${heightPct}%`);
            bar.setAttribute(
                "aria-label",
                `${formatMonth(item.month)}: ${formatNumber(value)} votes`
            );
            bar.title = `${formatMonth(item.month)}: ${formatNumber(value)} votes`;

            const label = document.createElement("span");
            label.className = "owner-chart-label";
            label.textContent = formatShortMonth(item.month);

            col.appendChild(bar);
            wrap.appendChild(col);
            wrap.appendChild(label);
            engagementChart.appendChild(wrap);
        });
    }

    function renderGrowthList(monthly) {
        if (!growthList) return;
        growthList.replaceChildren();

        if (!Array.isArray(monthly) || monthly.length === 0) {
            const li = document.createElement("li");
            li.className = "owner-muted";
            li.textContent = "No user growth records for this period.";
            growthList.appendChild(li);
            return;
        }

        const maxUsers = Math.max(
            1,
            ...monthly.map((item) => Number(item.newUsers) || 0)
        );

        monthly.forEach((item) => {
            const users = Number(item.newUsers) || 0;
            const pct = users === 0 ? 0 : Math.max(6, Math.round((users / maxUsers) * 100));

            const li = document.createElement("li");

            const top = document.createElement("div");
            top.className = "owner-growth-item";

            const label = document.createElement("span");
            label.className = "owner-growth-label";
            label.textContent = formatMonth(item.month);

            const strong = document.createElement("strong");
            strong.className = "owner-growth-value";
            strong.textContent = `+${formatNumber(users)}`;

            top.appendChild(label);
            top.appendChild(strong);

            const meter = document.createElement("div");
            meter.className = "owner-growth-meter";

            const fill = document.createElement("span");
            fill.style.setProperty("--meter-width", `${pct}%`);
            meter.appendChild(fill);

            li.appendChild(top);
            li.appendChild(meter);
            growthList.appendChild(li);
        });
    }

    function renderMonthlyTable(monthly) {
        if (!monthlyReportRows) return;
        if (!Array.isArray(monthly) || monthly.length === 0) {
            renderTableMessage(monthlyReportRows, 5, "No monthly records found.");
            return;
        }

        monthlyReportRows.replaceChildren();
        monthly.forEach((item) => {
            const tr = document.createElement("tr");

            const th = document.createElement("th");
            th.textContent = formatMonth(item.month);
            tr.appendChild(th);

            const cells = [
                formatNumber(item.newUsers),
                formatNumber(item.interactions),
                formatAmount(item.verifiedRevenue),
                formatAmount(item.systemCosts)
            ];

            cells.forEach((text) => {
                const td = document.createElement("td");
                td.textContent = text;
                tr.appendChild(td);
            });

            monthlyReportRows.appendChild(tr);
        });
    }

    function renderPromotionTable(promotions) {
        if (!promotionReportRows) return;
        if (!Array.isArray(promotions) || promotions.length === 0) {
            renderTableMessage(
                promotionReportRows,
                6,
                "No promotion requests found for the selected period."
            );
            return;
        }

        promotionReportRows.replaceChildren();
        promotions.forEach((promo) => {
            const tr = document.createElement("tr");

            const titleTd = document.createElement("td");
            const strong = document.createElement("strong");
            strong.textContent = promo.resourceTitle || "Untitled resource";
            titleTd.appendChild(strong);
            if (promo.promoterName) {
                const note = document.createElement("span");
                note.className = "owner-table-note";
                note.textContent = promo.promoterName;
                titleTd.appendChild(note);
            }
            tr.appendChild(titleTd);

            const placementTd = document.createElement("td");
            placementTd.textContent = promo.placementLocation || "Pending placement";
            tr.appendChild(placementTd);

            const typeTd = document.createElement("td");
            typeTd.textContent = promo.promotionType === "points" ? "Points redemption" : "Paid";
            tr.appendChild(typeTd);

            const statusLabels = {
                verified: "Verified",
                rejected: "Rejected",
                pending: "Awaiting verification",
                unsubmitted: "No payment proof"
            };
            const statusTd = document.createElement("td");
            statusTd.textContent = promo.promotionType === "points"
                ? `${promo.promotionStatus} · no payment`
                : (statusLabels[promo.paymentVerificationStatus] || promo.paymentVerificationStatus);
            tr.appendChild(statusTd);

            const feeTd = document.createElement("td");
            if (promo.promotionType === "points") {
                feeTd.textContent = "ETB 0";
            } else if (promo.countsAsRevenue) {
                feeTd.textContent = formatAmount(promo.feeAmount);
            } else {
                feeTd.textContent = "Not counted";
            }
            tr.appendChild(feeTd);

            const dateTd = document.createElement("td");
            dateTd.textContent = formatDate(promo.requestedAt);
            tr.appendChild(dateTd);

            promotionReportRows.appendChild(tr);
        });
    }

    function renderCostBreakdown(costBreakdown, available, note) {
        if (!costBreakdownList) return;
        costBreakdownList.replaceChildren();

        if (costsStatusBadge) {
            costsStatusBadge.textContent = available ? "Database source" : "Migration needed";
            costsStatusBadge.className = available
                ? "rg-badge rg-badge--success"
                : "rg-badge rg-badge--warning";
        }

        if (systemCostsNote) {
            if (note) {
                systemCostsNote.textContent = note;
                systemCostsNote.hidden = false;
            } else {
                systemCostsNote.textContent = "";
                systemCostsNote.hidden = true;
            }
        }

        if (!available) {
            const li = document.createElement("li");
            li.className = "owner-muted";
            li.textContent = "System costs table is not yet migrated.";
            costBreakdownList.appendChild(li);
            return;
        }

        if (!Array.isArray(costBreakdown) || costBreakdown.length === 0) {
            const li = document.createElement("li");
            li.className = "owner-muted";
            li.textContent = "No system cost records for the selected period.";
            costBreakdownList.appendChild(li);
            return;
        }

        const maxAmount = Math.max(
            1,
            ...costBreakdown.map((item) => Number(item.amount) || 0)
        );

        costBreakdown.forEach((item) => {
            const amount = Number(item.amount) || 0;
            const widthPct = Math.max(5, Math.round((amount / maxAmount) * 100));

            const li = document.createElement("li");
            li.className = "owner-cost-item";

            const nameSpan = document.createElement("span");
            nameSpan.className = "owner-cost-name";
            nameSpan.textContent = item.category || "Uncategorized";

            const track = document.createElement("span");
            track.className = "owner-cost-track";
            const fill = document.createElement("span");
            fill.style.setProperty("--cost-width", `${widthPct}%`);
            track.appendChild(fill);

            const valueSpan = document.createElement("span");
            valueSpan.className = "owner-cost-value";
            valueSpan.textContent = formatAmount(amount);

            li.appendChild(nameSpan);
            li.appendChild(track);
            li.appendChild(valueSpan);
            costBreakdownList.appendChild(li);
        });
    }

    function renderTopResources(resources) {
        if (!topResourcesRows) return;
        if (!Array.isArray(resources) || resources.length === 0) {
            renderTableMessage(
                topResourcesRows,
                4,
                "No published resources found for the selected period."
            );
            return;
        }

        topResourcesRows.replaceChildren();
        resources.forEach((resource) => {
            const tr = document.createElement("tr");

            const rankTh = document.createElement("th");
            rankTh.textContent = String(resource.rank).padStart(2, "0");
            tr.appendChild(rankTh);

            const resTd = document.createElement("td");
            const strong = document.createElement("strong");
            strong.textContent = resource.title || "Untitled";
            resTd.appendChild(strong);
            if (resource.resourceUrl) {
                const note = document.createElement("span");
                note.className = "owner-table-note";
                try {
                    const url = new URL(resource.resourceUrl);
                    note.textContent = url.hostname.replace(/^www\./, "");
                } catch (_err) {
                    note.textContent = resource.resourceUrl;
                }
                resTd.appendChild(note);
            }
            tr.appendChild(resTd);

            const topicTd = document.createElement("td");
            topicTd.textContent = resource.topicName || "—";
            tr.appendChild(topicTd);

            const votesTd = document.createElement("td");
            votesTd.textContent = formatNumber(resource.voteCount);
            tr.appendChild(votesTd);

            topResourcesRows.appendChild(tr);
        });
    }

    async function loadOwnerReports(event) {
        if (event) event.preventDefault();
        if (!dateFromInput || !dateToInput) return;
// Gets the selected date range for the analytics report.
        const from = dateFromInput.value;
        const to = dateToInput.value;

        if (!from || !to || from > to) {
            dateToInput.setCustomValidity("Choose an end month on or after the start month.");
            dateToInput.reportValidity();
            return;
        }
        dateToInput.setCustomValidity("");

        if (applyReportButton) applyReportButton.disabled = true;
        setMessage(reportStatusMessage, "Loading report data from database...");

        try {
            const params = new URLSearchParams({
                report_type: "all",
                date_from: from,
                date_to: to
            });

            const response = await fetch(`${API.analytics}?${params.toString()}`, {
                method: "GET",
                credentials: "same-origin",
                headers: { "Accept": "application/json" }
            });

            const payload = await readJsonResponse(response);

            if (!response.ok) {
                throw new Error(payload.message || "Unable to load analytics report.");
            }

            const report = payload.report || {};
            const totals = report.totals || {};
            const rangeText = `${formatMonth(report.dateFrom || from)} – ${formatMonth(report.dateTo || to)}`;

            if (periodLabel) periodLabel.textContent = rangeText;
            if (netPeriodLabel) netPeriodLabel.textContent = rangeText;

            const revenueEl = document.getElementById("revenue-total");
            const usersEl = document.getElementById("new-users-total");
            const interactionsEl = document.getElementById("interactions-total");
            const costEl = document.getElementById("cost-total");
            const netEl = document.getElementById("net-total");

            if (revenueEl) revenueEl.textContent = formatAmount(totals.verifiedRevenue);
            if (usersEl) usersEl.textContent = formatNumber(totals.newUsers);
            if (interactionsEl) interactionsEl.textContent = formatNumber(totals.interactions);
            if (costEl) costEl.textContent = formatAmount(totals.systemCosts);
            if (netEl) netEl.textContent = formatAmount(totals.netRevenue);

            if (engagementChart) {
                engagementChart.setAttribute(
                    "aria-label",
                    `Monthly resource votes from ${rangeText}`
                );
            }

            renderEngagementChart(report.monthly || []);
            renderGrowthList(report.monthly || []);
            renderMonthlyTable(report.monthly || []);
            renderPromotionTable(report.promotions || []);
            renderCostBreakdown(
                report.costBreakdown || [],
                report.systemCostsAvailable !== false,
                report.systemCostsNote || null
            );
            renderTopResources(report.topResources || []);

            setMessage(reportStatusMessage, "");
        } catch (error) {
            setMessage(reportStatusMessage, error.message, true);
            renderTableMessage(monthlyReportRows, 5, "Unable to load monthly report.");
            renderTableMessage(promotionReportRows, 6, "Unable to load promotion report.");
            renderTableMessage(topResourcesRows, 4, "Unable to load top-voted resources.");
        } finally {
            if (applyReportButton) applyReportButton.disabled = false;
        }
    }

    reportForm?.addEventListener("submit", loadOwnerReports);

    // ==========================================
    // OWNER PROFILE & PASSWORD API
    // ==========================================

    const profileImageInput = document.getElementById("profile-image-input");
    const profileImage = document.getElementById("profile-image");
    const profileInitials = document.getElementById("profile-initials");
    const profileImageMessage = document.getElementById("profile-image-message");
    const profileDisplayName = document.getElementById("profile-display-name");
    const profileDisplayUsername = document.getElementById("profile-display-username");
    const ownerFullNameInput = document.getElementById("owner-full-name");
    const ownerUsernameInput = document.getElementById("owner-username");
    const profileForm = document.getElementById("profile-form");
    const saveProfileButton = document.getElementById("save-profile-button");
    const profileFormMessage = document.getElementById("profile-form-message");

    const passwordForm = document.getElementById("password-form");
    const currentPasswordInput = document.getElementById("current-password");
    const newPasswordInput = document.getElementById("new-password");
    const confirmPasswordInput = document.getElementById("confirm-password");
    const changePasswordButton = document.getElementById("change-password-button");
    const passwordFormMessage = document.getElementById("password-form-message");

    function applyProfileToUI(profile) {
        if (!profile) return;

        const name = String(profile.name || "System Owner").trim();
        const username = String(profile.username || "").trim().replace(/^@+/, "");

        if (profileDisplayName) profileDisplayName.textContent = name;
        if (profileDisplayUsername) {
            profileDisplayUsername.textContent = username ? `@${username}` : "No username set";
        }
        if (ownerFullNameInput) ownerFullNameInput.value = name;
        if (ownerUsernameInput) ownerUsernameInput.value = username;
        if (profileInitials) profileInitials.textContent = getInitials(name);
        const headerProfileImage = document.getElementById("headerProfileImage");
const headerProfileInitials = document.getElementById("headerProfileInitials");

if (headerProfileImage && headerProfileInitials) {
    if (profile.profilePhoto) {
        headerProfileImage.src = profile.profilePhoto;
        headerProfileImage.hidden = false;
        headerProfileInitials.hidden = true;
    } else {
        headerProfileImage.removeAttribute("src");
        headerProfileImage.hidden = true;
        headerProfileInitials.textContent = getInitials(name);
        headerProfileInitials.hidden = false;
    }
}

        if (profile.profilePhoto && profileImage) {
            profileImage.src = profile.profilePhoto;
            profileImage.hidden = false;
            if (profileInitials) profileInitials.hidden = true;
        }
    }

    async function loadOwnerProfile() {
        try {
            const response = await fetch(API.profile, {
                method: "GET",
                credentials: "same-origin",
                headers: { "Accept": "application/json" }
            });

            const payload = await readJsonResponse(response);
            if (!response.ok) {
                throw new Error(payload.message || "Unable to load owner profile.");
            }

            updateCsrfToken(payload.csrf_token);
            applyProfileToUI(payload.profile);
        } catch (error) {
            setMessage(profileFormMessage, error.message, true);
        }
    }

    profileImageInput?.addEventListener("change", async (event) => {
        const input = event.currentTarget;
        const file = input.files && input.files[0];
        if (!file) return;

        const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
        if (!allowedTypes.includes(file.type)) {
            input.value = "";
            setMessage(profileImageMessage, "Choose a JPEG, PNG, or WebP image.", true);
            showToast("Choose a JPEG, PNG, or WebP image.");
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            input.value = "";
            setMessage(profileImageMessage, "The image must be 5 MB or smaller.", true);
            showToast("The image must be 5 MB or smaller.");
            return;
        }

        if (!csrfToken) {
            setMessage(profileImageMessage, "Security token missing. Refresh the page.", true);
            return;
        }

        setMessage(profileImageMessage, "Uploading profile image...");

        const formData = new FormData();
        formData.append("profilePhoto", file);

        try {
            const response = await fetch(API.profilePhoto, {
                method: "POST",
                credentials: "same-origin",
                headers: {
                    "Accept": "application/json",
                    "X-CSRF-Token": csrfToken
                },
                body: formData
            });

            const payload = await readJsonResponse(response);
            if (!response.ok) {
                throw new Error(payload.message || "Profile image upload failed.");
            }

            updateCsrfToken(payload.csrf_token);
            applyProfileToUI(payload.profile || { profilePhoto: payload.profilePhoto });
            setMessage(profileImageMessage, payload.message || "Profile image uploaded.");
            showToast(payload.message || "Profile image uploaded successfully.");
        } catch (error) {
            setMessage(profileImageMessage, error.message, true);
            showToast(error.message);
        } finally {
            const input = event.currentTarget;
            input.value = "";
        }
    });

    profileForm?.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (!profileForm.reportValidity()) return;

        const name = (ownerFullNameInput?.value || "").trim();
        const username = (ownerUsernameInput?.value || "").trim().replace(/^@+/, "");

        if (!name) {
            setMessage(profileFormMessage, "Enter a valid full name.", true);
            return;
        }

        if (!csrfToken) {
            setMessage(profileFormMessage, "Security token missing. Refresh the page.", true);
            return;
        }

        if (saveProfileButton) {
            saveProfileButton.disabled = true;
            saveProfileButton.textContent = "Saving...";
        }

        try {
            const response = await fetch(API.profile, {
                method: "PUT",
                credentials: "same-origin",
                headers: {
                    "Accept": "application/json",
                    "Content-Type": "application/json",
                    "X-CSRF-Token": csrfToken
                },
                body: JSON.stringify({ name, username })
            });

            const payload = await readJsonResponse(response);
            if (!response.ok) {
                throw new Error(payload.message || "Unable to update profile.");
            }

            updateCsrfToken(payload.csrf_token);
            applyProfileToUI(payload.profile);
            setMessage(profileFormMessage, payload.message || "Profile updated successfully.");
            showToast(payload.message || "Profile updated successfully.");
        } catch (error) {
            setMessage(profileFormMessage, error.message, true);
            showToast(error.message);
        } finally {
            if (saveProfileButton) {
                saveProfileButton.disabled = false;
                saveProfileButton.textContent = "Save profile";
            }
        }
    });

    confirmPasswordInput?.addEventListener("input", () => {
        confirmPasswordInput.setCustomValidity(
            confirmPasswordInput.value === newPasswordInput?.value
                ? ""
                : "New passwords do not match."
        );
    });

    newPasswordInput?.addEventListener("input", () => {
        if (confirmPasswordInput?.value) {
            confirmPasswordInput.dispatchEvent(new Event("input"));
        }
    });

    passwordForm?.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (!passwordForm.reportValidity()) return;

        if (!csrfToken) {
            setMessage(passwordFormMessage, "Security token missing. Refresh the page.", true);
            return;
        }

        const currentPassword = currentPasswordInput?.value || "";
        const newPassword = newPasswordInput?.value || "";
        const confirmPassword = confirmPasswordInput?.value || "";

        if (changePasswordButton) {
            changePasswordButton.disabled = true;
            changePasswordButton.textContent = "Updating...";
        }

        try {
            const response = await fetch(API.changePassword, {
                method: "PUT",
                credentials: "same-origin",
                headers: {
                    "Accept": "application/json",
                    "Content-Type": "application/json",
                    "X-CSRF-Token": csrfToken
                },
                body: JSON.stringify({
                    currentPassword,
                    newPassword,
                    confirmPassword
                })
            });

            const payload = await readJsonResponse(response);
            if (!response.ok) {
                throw new Error(payload.message || "Unable to change password.");
            }

            updateCsrfToken(payload.csrf_token);
            passwordForm.reset();
            confirmPasswordInput?.setCustomValidity("");
            setMessage(passwordFormMessage, payload.message || "Password changed successfully.");
            showToast(payload.message || "Password changed successfully.");
        } catch (error) {
            setMessage(passwordFormMessage, error.message, true);
            showToast(error.message);
        } finally {
            if (changePasswordButton) {
                changePasswordButton.disabled = false;
                changePasswordButton.textContent = "Change password";
            }
        }
    });

    // ==========================================
    // OWNER STAFF MANAGEMENT API
    // ==========================================

    const staffForm = document.getElementById("staff-create-form");
    const staffTable = document.getElementById("staff-list");
    const staffMessage = document.getElementById("staff-form-message");
    const createStaffButton = document.getElementById("create-staff-button");
    const refreshStaffButton = document.getElementById("refresh-staff-button");

    function getStaffRoleLabel(roles) {
        const roleLabels = {
            owner: "Owner",
            admin: "Administrator",
            customer_support_agent: "Customer Support Agent",
            registered_user: "Registered User",
            promoter: "Promoter",
            guest_user: "Guest User"
        };

        const roleList = Array.isArray(roles)
            ? roles
            : (roles ? String(roles).split(",") : []);

        return roleList
            .map((role) => roleLabels[role.trim()] || role.trim())
            .join(", ") || "—";
    }

    function renderStaffAccounts(staff) {
        if (!staffTable) return;
        staffTable.replaceChildren();

        if (!Array.isArray(staff) || staff.length === 0) {
            renderTableMessage(staffTable, 6, "No staff accounts found.");
            return;
        }

        const lang = getCurrentLanguage();

        staff.forEach((member) => {
            const row = document.createElement("tr");

            const isActive =
                member.isActive === true ||
                Number(member.isActive) === 1;

            const nameTd = document.createElement("td");
            const nameStrong = document.createElement("strong");
            nameStrong.textContent = member.name || "—";
            nameTd.appendChild(nameStrong);
            row.appendChild(nameTd);

            const emailTd = document.createElement("td");
            emailTd.textContent = member.email || "—";
            row.appendChild(emailTd);

            const roleTd = document.createElement("td");
            roleTd.textContent = getStaffRoleLabel(member.roles);
            row.appendChild(roleTd);

            const statusTd = document.createElement("td");
            const badge = document.createElement("span");
            badge.className = isActive
                ? "rg-badge rg-badge--success"
                : "rg-badge rg-badge--danger";
            badge.dataset.role = "staff-status";
            badge.textContent = isActive
                ? (lang === "am" ? "ንቁ" : "Active")
                : (lang === "am" ? "ቦዝኗል" : "Inactive");
            statusTd.appendChild(badge);
            row.appendChild(statusTd);

            const createdTd = document.createElement("td");
            createdTd.textContent = formatDate(member.createdAt);
            row.appendChild(createdTd);

            const actionTd = document.createElement("td");
            const toggleBtn = document.createElement("button");
            toggleBtn.type = "button";
            toggleBtn.className = isActive
                ? "rg-btn rg-btn-secondary"
                : "rg-btn rg-btn-primary";
            toggleBtn.dataset.action = "toggle-staff-status";
            toggleBtn.dataset.userId = String(member.userId);
            toggleBtn.dataset.status = isActive ? "active" : "inactive";
            toggleBtn.textContent = isActive
                ? (lang === "am" ? "አቦዝን" : "Deactivate")
                : (lang === "am" ? "አንቃ" : "Activate");
            actionTd.appendChild(toggleBtn);
            row.appendChild(actionTd);

            staffTable.appendChild(row);
        });
    }

    async function loadStaffAccounts() {
        if (refreshStaffButton) refreshStaffButton.disabled = true;
        renderTableMessage(staffTable, 6, "Loading staff accounts...");

        try {
            const response = await fetch(API.staff, {
                method: "GET",
                credentials: "same-origin",
                headers: { "Accept": "application/json" }
            });

            const result = await readJsonResponse(response);
            if (!response.ok) {
                throw new Error(result.message || "Unable to load staff accounts.");
            }

            updateCsrfToken(result.csrf_token);
            renderStaffAccounts(result.staff);
        } catch (error) {
            renderTableMessage(staffTable, 6, error.message || "Unable to load staff accounts.");
            showToast(error.message || "Unable to load staff accounts.");
        } finally {
            if (refreshStaffButton) refreshStaffButton.disabled = false;
        }
    }

    async function toggleStaffStatus(button) {
        const userId = button.dataset.userId;
        const currentlyActive = button.dataset.status === "active";
        // Changes the staff account to the opposite of its current status.
        const targetIsActive = !currentlyActive;

        if (!userId) return;
        if (!csrfToken) {
            showToast("Security token unavailable. Refresh the staff list first.");
            return;
        }

        const originalText = button.textContent;
        button.disabled = true;
        button.textContent = targetIsActive ? "Activating..." : "Deactivating...";

        try {
            const response = await fetch(API.staffStatus(userId), {
                method: "PUT",
                credentials: "same-origin",
                headers: {
                    "Accept": "application/json",
                    "Content-Type": "application/json",
                    "X-CSRF-Token": csrfToken
                },
                body: JSON.stringify({ isActive: targetIsActive })
            });

            const result = await readJsonResponse(response);
            if (!response.ok) {
                throw new Error(result.message || "Unable to update staff account status.");
            }

            updateCsrfToken(result.csrf_token);
            showToast(result.message || "Staff status updated successfully.");

            // Reload staff table strictly from the database after server confirmation.
            await loadStaffAccounts();
        } catch (error) {
            // The request may have failed after the database committed.
            await loadStaffAccounts();
            showToast(error.message || "Unable to update staff account status.");
        }
    }

    staffTable?.addEventListener("click", (event) => {
        const button = event.target.closest('[data-action="toggle-staff-status"]');
        if (!button) return;
        toggleStaffStatus(button);
    });

    staffForm?.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (!staffForm.reportValidity()) return;

        if (!csrfToken) {
            setMessage(staffMessage, "Security token unavailable. Refresh the staff list first.", true);
            return;
        }

        if (createStaffButton) {
            createStaffButton.disabled = true;
            createStaffButton.textContent = "Creating account...";
        }

        try {
            const formData = new FormData(staffForm);

            const response = await fetch(API.staff, {
                method: "POST",
                credentials: "same-origin",
                headers: {
                    "Accept": "application/json",
                    "X-CSRF-Token": csrfToken
                },
                body: formData
            });

            const result = await readJsonResponse(response);
            if (!response.ok) {
                throw new Error(result.message || "Staff account creation failed.");
            }

            staffForm.reset();
            setMessage(staffMessage, result.message || "Staff account created successfully.");
            showToast(result.message || "Staff account created successfully.");

            await loadStaffAccounts();
        } catch (error) {
            setMessage(staffMessage, error.message, true);
        } finally {
            if (createStaffButton) {
                createStaffButton.disabled = false;
                createStaffButton.textContent = "Create staff account";
            }
        }
    });

    refreshStaffButton?.addEventListener("click", loadStaffAccounts);

    // ==========================================
    // INITIAL LOAD
    // ==========================================
    loadOwnerProfile();
    loadStaffAccounts();
    loadOwnerReports();
})();


(() => {
    const root = document.documentElement;
    const $ = id => document.getElementById(id);
    const settingsToggle = $('settingsToggle');
    const settingsPanel = $('settingsPanel');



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
        if (event.key !== 'Escape') return;
        if (staffModal && !staffModal.hidden) closeStaffModal();
        if (profileModal && !profileModal.hidden) closeProfileModal();
    });

    /* Preserve sample staff rows if owner-dashbord.js fails to reach unconnected API */
    const staffListEl = $('staff-list');
    const fallbackStaffHtml = staffListEl ? staffListEl.innerHTML : '';
    let restoringStaff = false;

    if (staffListEl) {
        const staffObserver = new MutationObserver(() => {
            if (restoringStaff) return;
            const text = staffListEl.textContent.trim().toLowerCase();
            if (text.includes('unable to load staff accounts')) {
                restoringStaff = true;
                staffListEl.innerHTML = fallbackStaffHtml;
                if (currentLanguage === 'am') translatePage('am');
                restoringStaff = false;
            }
        });
        staffObserver.observe(staffListEl, { childList: true, subtree: true, characterData: true });
    }

    /* Staff Activate / Deactivate frontend toggle */
    const toast = $('owner-toast');
    let toastTimer;
    function showOwnerToast(message) {
        if (!toast) return;
        toast.textContent = message;
        toast.hidden = false;
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            toast.hidden = true;
        }, 3500);
    }

    staffListEl?.addEventListener('click', event => {
        const btn = event.target.closest('[data-action="toggle-staff-status"]');
        if (!btn) return;
        const row = btn.closest('tr');
        const badge = row?.querySelector('[data-role="staff-status"]');
        const isCurrentlyActive = btn.dataset.status === 'active';
        const nextStatus = isCurrentlyActive ? 'inactive' : 'active';

        btn.dataset.status = nextStatus;
        if (nextStatus === 'active') {
            btn.className = 'rg-btn rg-btn-secondary';
            btn.textContent = currentLanguage === 'am' ? 'አቦዝን' : 'Deactivate';
            if (badge) {
                badge.className = 'rg-badge rg-badge--success';
                badge.textContent = currentLanguage === 'am' ? 'ንቁ' : 'Active';
            }
            showOwnerToast(currentLanguage === 'am' ? 'የሰራተኛ መለያው ነቅቷል (የፊት-ገጽ ቅድመ-እይታ)።' : 'Staff account activated (frontend preview).');
        } else {
            btn.className = 'rg-btn rg-btn-primary';
            btn.textContent = currentLanguage === 'am' ? 'አንቃ' : 'Activate';
            if (badge) {
                badge.className = 'rg-badge rg-badge--danger';
                badge.textContent = currentLanguage === 'am' ? 'ቦዝኗል' : 'Inactive';
            }
            showOwnerToast(currentLanguage === 'am' ? 'የሰራተኛ መለያው ቦዝኗል (የፊት-ገጽ ቅድመ-እይታ)።' : 'Staff account deactivated (frontend preview).');
        }
    });

    /* Profile preview form & password validation fallback */
    const profileForm = $('profile-form');
    profileForm?.addEventListener('submit', event => {
        event.preventDefault();
        const fullNameInput = $('owner-full-name');
        const usernameInput = $('owner-username');
        const name = (fullNameInput?.value || '').trim() || 'System Owner';
        const username = (usernameInput?.value || '').trim().replace(/^@+/, '') || 'owner.admin';
        if ($('profile-display-name')) $('profile-display-name').textContent = name;
        if ($('profile-display-username')) $('profile-display-username').textContent = '@' + username;
        const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0].toUpperCase()).join('') || 'SO';
        if ($('profile-initials')) $('profile-initials').textContent = initials;
        const msg = $('profile-form-message');
        if (msg) {
            msg.textContent = currentLanguage === 'am'
                ? 'የመገለጫ ቅድመ-እይታ ተዘምኗል።'
                : 'Profile preview updated.';
        }
    });

    const passwordForm = $('password-form');
    passwordForm?.addEventListener('submit', event => {
        event.preventDefault();
        const newPw = $('new-password')?.value || '';
        const confirmPw = $('confirm-password')?.value || '';
        const msg = $('password-form-message');
        if (!msg) return;
        if (newPw !== confirmPw) {
            msg.textContent = currentLanguage === 'am'
                ? 'አዲሱ የይለፍ ቃል እና ማረጋገጫው አይመሳሰሉም።'
                : 'New password and confirmation do not match.';
            return;
        }
        msg.textContent = currentLanguage === 'am'
            ? 'የይለፍ ቃል ቅርጸት ትክክል ነው (ከባለቤት API ጋር ሲገናኝ ይቀየራል)።'
            : 'Password change validated (prototype mode until connected to the Owner API).';
        passwordForm.reset();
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
        'Platform interactions by month': 'የመድረክ መስተጋብሮች በወር',
        'Jul': 'ሐምሌ',
        'Aug': 'ነሐሴ',
        'Sep': 'መስከረም',
        'Oct': 'ጥቅምት',
        'Nov': 'ኅዳር',
        'Dec': 'ታኅሣሥ',
        'Interactions include votes, searches, and resource views.': 'መስተጋብሮች ድምፆችን፣ ፍለጋዎችን እና የምንጭ እይታዎችን ያካትታሉ።',
        'Community growth': 'የማህበረሰብ እድገት',
        'Registered user growth by month': 'የተመዘገቡ ተጠቃሚዎች እድገት በወር',
        'July': 'ሐምሌ',
        'August': 'ነሐሴ',
        'September': 'መስከረም',
        'October': 'ጥቅምት',
        'November': 'ኅዳር',
        'December': 'ታኅሣሥ',
        'Monthly report': 'ወርሃዊ ሪፖርት',
        'Read-only summary of user growth, engagement, verified revenue, and estimated costs.': 'የተጠቃሚ እድገት፣ ተሳትፎ፣ የተረጋገጠ ገቢ እና የተገመቱ ወጪዎች ለንባብ ብቻ ማጠቃለያ።',
        'Month': 'ወር',
        'Verified revenue': 'የተረጋገጠ ገቢ',
        'Estimated costs': 'የተገመቱ ወጪዎች',
        'July 2026': 'ሐምሌ 2026',
        'August 2026': 'ነሐሴ 2026',
        'September 2026': 'መስከረም 2026',
        'October 2026': 'ጥቅምት 2026',
        'November 2026': 'ኅዳር 2026',
        'December 2026': 'ታኅሣሥ 2026',
        'Promotion revenue report': 'የማስተዋወቂያ ገቢ ሪፖርት',
        'Only verified promotion payments count as cash revenue.': 'የተረጋገጡ የማስተዋወቂያ ክፍያዎች ብቻ እንደ ጥሬ ገንዘብ ገቢ ይቆጠራሉ።',
        'Read-only': 'ለንባብ ብቻ',
        'Promotion / resource': 'ማስተዋወቂያ / ምንጭ',
        'Placement': 'የማስቀመጫ ቦታ',
        'Type': 'ዓይነት',
        'Payment status': 'የክፍያ ሁኔታ',
        'Fee': 'ክፍያ',
        'Requested': 'የተጠየቀበት ቀን',
        'JavaScript essentials': 'የJavaScript መሰረታዊ ነገሮች',
        'CodePath Academy': 'ኮድፓዝ አካዳሚ',
        'Language directory': 'የቋንቋ ማውጫ',
        'Paid': 'የተከፈለበት',
        'Verified': 'ተረጋግጧል',
        'Jul 12, 2026': 'ሐምሌ 12, 2026',
        'Frontend Mentor': 'ፍሮንትኤንድ ሜንተር',
        'Learning resource': 'የመማሪያ ምንጭ',
        'Featured placement': 'ተለይቶ የቀረበ ቦታ',
        'Jul 21, 2026': 'ሐምሌ 21, 2026',
        'Python bootcamp': 'የPython ስልጠና',
        'LearnLab': 'ለርንላብ',
        'Homepage feature': 'የመነሻ ገጽ ማሳያ',
        'Aug 8, 2026': 'ነሐሴ 8, 2026',
        'Open-source learning path': 'ክፍት ምንጭ የመማሪያ መንገድ',
        'Community creator': 'የማህበረሰብ ፈጣሪ',
        'Points redemption': 'በነጥብ የተወሰደ',
        'Approved · no payment': 'ጸድቋል · ክፍያ የለም',
        'Sep 16, 2026': 'መስከረም 16, 2026',
        'Data skills academy': 'የዳታ ክህሎት አካዳሚ',
        'DataTrack': 'ዳታትራክ',
        'Oct 4, 2026': 'ጥቅምት 4, 2026',
        'Web developer pathway': 'የድር አበልጻጊ መንገድ',
        'SkillSpring': 'ስኪልስፕሪንግ',
        'Dec 2, 2026': 'ታኅሣሥ 2, 2026',
        'Cloud certification prep': 'የክላውድ ማረጋገጫ ዝግጅት',
        'CloudPath': 'ክላውድፓዝ',
        'Awaiting verification': 'ማረጋገጫ በመጠበቅ ላይ',
        'Not counted': 'አልተቆጠረም',
        'Dec 4, 2026': 'ታኅሣሥ 4, 2026',
        'Points-based placements are separate and do not count as cash revenue.': 'በነጥብ የሚደረጉ ማስተዋወቂያዎች የተለዩ ናቸው እና እንደ ጥሬ ገንዘብ ገቢ አይቆጠሩም።',
        'Illustrative operating costs for the selected period.': 'ለተመረጠው ጊዜ ማሳያ የስራ ማስኬጃ ወጪዎች።',
        'Demo estimate': 'የማሳያ ግምት',
        'Estimated cost breakdown': 'የተገመተ ወጪ ዝርዝር',
        'Hosting & infrastructure': 'ማስተናገጃ እና መሠረተ ልማት',
        'Platform operations': 'የመድረክ አሠራር',
        'Support & services': 'ድጋፍ እና አገልግሎቶች',
        'Selected period': 'የተመረጠው ጊዜ',
        'Revenue after estimated costs': 'ከተገመቱ ወጪዎች በኋላ ያለ ገቢ',
        'Not audited profit. Costs are illustrative demo values.': 'ኦዲት የተደረገ ትርፍ አይደለም። ወጪዎች ማሳያ እሴቶች ናቸው።',
        'The current project schema does not define an operating-expense data source. Connect an approved finance source before treating these figures as actual costs.': 'የአሁኑ የፕሮጀክት መዋቅር የስራ ማስኬጃ ወጪ መረጃ ምንጭን አይገልጽም። እነዚህን ቁጥሮች እንደ እውነተኛ ወጪ ከመውሰድዎ በፊት የተፈቀደ የፋይናንስ ምንጭ ያገናኙ።',
        'Top-voted resources': 'ከፍተኛ ድምፅ ያገኙ ምንጮች',
        'Most popular resources in the sample report dataset.': 'በናሙናው የሪፖርት መረጃ ውስጥ በጣም ታዋቂ ምንጮች።',
        'Rank': 'ደረጃ',
        'Resource': 'ምንጭ',
        'Topic': 'ርዕስ',
        'Votes': 'ድምፆች',
        'Web development': 'የድር ልማት',
        'Computer science': 'የኮምፒውተር ሳይንስ',
        'JavaScript': 'JavaScript',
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
        'Abebe Kebede': 'አበበ ከበደ',
        'Sara Tadesse': 'ሳራ ታደሰ',
        'Dawit Mekonnen': 'ዳዊት መኮንን',
        'Hanna Girma': 'ሐና ግርማ',
        'Administrator': 'አስተዳዳሪ',
        'Customer Support Agent': 'የደንበኛ ድጋፍ ሰራተኛ',
        'Active': 'ንቁ',
        'Inactive': 'ቦዝኗል',
        'Activate': 'አንቃ',
        'Deactivate': 'አቦዝን',
        'Aug 14, 2026': 'ነሐሴ 14, 2026',
        'Sep 22, 2026': 'መስከረም 22, 2026',
        'Nov 05, 2026': 'ኅዳር 05, 2026',
        'Dec 01, 2026': 'ታኅሣሥ 01, 2026',
        'Full name': 'ሙሉ ስም',
        'Email address': 'የኢሜይል አድራሻ',
        'Temporary password': 'ጊዜያዊ የይለፍ ቃል',
        'At least 12 characters. Do not reuse your password.': 'ቢያንስ 12 ቁምፊዎች። የራስዎን የይለፍ ቃል እንደገና አይጠቀሙ።',
        'Staff role': 'የሰራተኛ ሚና',
        'Cancel': 'ሰርዝ',
        'The form is a frontend prototype. Account creation will work after the secure Owner API is connected.': 'ይህ ቅጽ የፊት-ገጽ ናሙና ነው። ደህንነቱ የተጠበቀ የባለቤት API ከተገናኘ በኋላ የመለያ መፍጠር ይሰራል።',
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
        'Image is a local preview until profile storage is connected.': 'የመገለጫ ማከማቻ እስኪገናኝ ድረስ ምስሉ የአካባቢ ቅድመ-እይታ ነው።',
        'Username': 'የተጠቃሚ ስም',
        'Update profile preview': 'የመገለጫ ቅድመ-እይታ አዘምን',
        'Change password': 'የይለፍ ቃል ይቀይሩ',
        'Use your current password and choose a new one.': 'የአሁኑን የይለፍ ቃልዎን ይጠቀሙ እና አዲስ ይምረጡ።',
        'Current password': 'የአሁኑ የይለፍ ቃል',
        'New password': 'አዲስ የይለፍ ቃል',
        'Confirm new password': 'አዲሱን የይለፍ ቃል ያረጋግጡ',
        'Validate password change': 'የይለፍ ቃል ለውጥን ያረጋግጡ',
        'Password changes are validated locally until the Owner API is connected.': 'የባለቤት API እስኪገናኝ ድረስ የይለፍ ቃል ለውጦች በአካባቢው ይረጋገጣሉ።',
        'All report figures on this page are illustrative demo data. Real reports and staff operations must be supplied by authenticated, server-authorized APIs.': 'በዚህ ገጽ ላይ ያሉት ሁሉም የሪፖርት አሃዞች ማሳያ መረጃዎች ናቸው። እውነተኛ ሪፖርቶች እና የሰራተኛ ስራዎች በተረጋገጡ የአገልጋይ ኤፒአይዎች መቅረብ አለባቸው።',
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

(() => {
    const input = document.getElementById('profile-image-input');
    const image = document.getElementById('profile-image');
    const initials = document.getElementById('profile-initials');
    if (!input || !image || !initials) return;

    let currentObjectUrl = null;
    input.addEventListener('change', () => {
        const file = input.files && input.files[0];
        if (!file) return;

        const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
        if (!allowedTypes.includes(file.type)) {
            alert('Please choose a PNG, JPG, or WebP image.');
            input.value = '';
            return;
        }
        if (file.size > 5 * 1024 * 1024) {
            alert('The profile image must be 5 MB or smaller.');
            input.value = '';
            return;
        }

        if (currentObjectUrl) URL.revokeObjectURL(currentObjectUrl);
        currentObjectUrl = URL.createObjectURL(file);
        image.onload = () => {
            image.hidden = false;
            initials.hidden = true;
        };
        image.onerror = () => {
            image.hidden = true;
            initials.hidden = false;
            alert('The selected image could not be displayed. Please choose another file.');
        };
        image.src = currentObjectUrl;
    });
})();
