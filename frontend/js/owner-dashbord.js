
const toast = document.getElementById("owner-toast");
const profileMenuToggle = document.getElementById("header-avatar");
const profileOptions = document.getElementById("ownerProfileOptions");

let toastTimer;
let previewUrl = "";

function setProfileOptionsOpen(isOpen) {
    if (!profileMenuToggle || !profileOptions) return;

    profileOptions.hidden = !isOpen;
    profileMenuToggle.setAttribute("aria-expanded", String(isOpen));
    profileMenuToggle.setAttribute(
        "aria-label",
        isOpen ? "Close profile options" : "Open profile options"
    );
}

if (profileMenuToggle && profileOptions) {
    profileMenuToggle.addEventListener("click", () => {
        setProfileOptionsOpen(
            profileMenuToggle.getAttribute("aria-expanded") !== "true"
        );
    });

    profileOptions.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => {
            setProfileOptionsOpen(false);
        });
    });

    document.addEventListener("click", (event) => {
        if (profileMenuToggle.getAttribute("aria-expanded") !== "true") return;

        if (
            !profileOptions.contains(event.target) &&
            !profileMenuToggle.contains(event.target)
        ) {
            setProfileOptionsOpen(false);
        }
    });

    document.addEventListener("keydown", (event) => {
        if (
            event.key === "Escape" &&
            profileMenuToggle.getAttribute("aria-expanded") === "true"
        ) {
            setProfileOptionsOpen(false);
            profileMenuToggle.focus();
        }
    });
}


        document.addEventListener("keydown", (event) => {
            if (event.key === "Escape" && profileMenuToggle.getAttribute("aria-expanded") === "true") {
                setProfileOptionsOpen(false);
                profileMenuToggle.focus();
            }
        });

        function showToast(message) {
            toast.textContent = message;
            toast.hidden = false;
            window.clearTimeout(toastTimer);
            toastTimer = window.setTimeout(() => {
                toast.hidden = true;
            }, 4500);
        }

        function formatAmount(amount) {
            return `ETB ${new Intl.NumberFormat("en-US").format(amount)}`;
        }

        function formatMonth(month) {
            return new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" })
                .format(new Date(`${month}-01T00:00:00`));
        }

        function applyReportRange(event) {
            if (event) event.preventDefault();
            const fromInput = document.getElementById("date-from");
            const toInput = document.getElementById("date-to");
            const from = fromInput.value;
            const to = toInput.value;

            if (!from || !to || from > to) {
                toInput.setCustomValidity("Choose an end date on or after the start date.");
                toInput.reportValidity();
                return;
            }

            toInput.setCustomValidity("");
            const firstMonth = from;
            const lastMonth = to;
            const inRange = (month) => month >= firstMonth && month <= lastMonth;

            document.querySelectorAll("[data-month]").forEach((item) => {
                item.hidden = !inRange(item.dataset.month);
            });

            document.querySelectorAll("#promotion-report-rows tr[data-date]").forEach((row) => {
                row.hidden = row.dataset.date < from || row.dataset.date > to;
            });

            const reportRows = [...document.querySelectorAll("#monthly-report-rows tr[data-month]")]
                .filter((row) => inRange(row.dataset.month));
            const totals = reportRows.reduce((result, row) => {
                result.users += Number(row.dataset.users);
                result.interactions += Number(row.dataset.interactions);
                result.revenue += Number(row.dataset.revenue);
                result.costs += Number(row.dataset.costs);
                return result;
            }, { users: 0, interactions: 0, revenue: 0, costs: 0 });

            document.getElementById("new-users-total").textContent =
                new Intl.NumberFormat("en-US").format(totals.users);
            document.getElementById("interactions-total").textContent =
                new Intl.NumberFormat("en-US").format(totals.interactions);
            document.getElementById("revenue-total").textContent = formatAmount(totals.revenue);
            document.getElementById("cost-total").textContent = formatAmount(totals.costs);
            document.getElementById("net-total").textContent = formatAmount(totals.revenue - totals.costs);
            document.getElementById("net-period-label").textContent =
                `${formatMonth(firstMonth)} – ${formatMonth(lastMonth)}`;
            document.getElementById("period-label").textContent =
                `${formatMonth(firstMonth)} – ${formatMonth(lastMonth)}`;
            document.getElementById("engagement-chart").setAttribute(
                "aria-label",
                `Monthly platform interactions from ${formatMonth(firstMonth)} to ${formatMonth(lastMonth)}`
            );

            document.querySelectorAll("#promotion-report-rows tr[data-date]").forEach((row) => {
                const month = row.dataset.date.slice(0, 7);
                row.hidden = month < firstMonth || month > lastMonth;
            });

            let allocatedCosts = 0;
            const costItems = [...document.querySelectorAll("#cost-breakdown-list .owner-cost-value")];
            costItems.forEach((item, index) => {
                const amount = item.hasAttribute("data-cost-remainder")
                    ? totals.costs - allocatedCosts
                    : Math.round(totals.costs * Number(item.dataset.costShare));
                allocatedCosts += amount;
                item.textContent = formatAmount(amount);
            });
        }

        document.getElementById("report-range").addEventListener("submit", applyReportRange);

        document.getElementById("profile-image-input").addEventListener("change", (event) => {
            const [file] = event.currentTarget.files;
            if (!file) return;

            const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
            if (!allowedTypes.includes(file.type)) {
                event.currentTarget.value = "";
                showToast("Choose a PNG, JPG, or WebP image.");
                return;
            }

            if (file.size > 5 * 1024 * 1024) {
                event.currentTarget.value = "";
                showToast("The image must be 5 MB or smaller.");
                return;
            }

            if (previewUrl) URL.revokeObjectURL(previewUrl);
            previewUrl = URL.createObjectURL(file);
            const image = document.getElementById("profile-image");
            image.src = previewUrl;
            image.hidden = false;
            document.getElementById("profile-initials").hidden = true;
            const headerAvatarImage = document.getElementById("header-avatar-image");
            headerAvatarImage.src = previewUrl;
            headerAvatarImage.classList.add("is-profile-image");
            showToast("Profile image preview ready. It is not uploaded or saved in this prototype.");
        });

        document.getElementById("profile-form").addEventListener("submit", (event) => {
            event.preventDefault();
            const name = document.getElementById("owner-full-name").value.trim();
            const username = document.getElementById("owner-username").value.trim();

            if (!name || username.length < 3) {
                showToast("Enter a full name and a username with at least 3 characters.");
                return;
            }

            const initials = name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
            document.getElementById("profile-display-name").textContent = name;
            document.getElementById("profile-display-username").textContent = `@${username.replace(/^@/, "")}`;
            document.getElementById("header-owner-name").textContent = name;
            if (!previewUrl) {
                document.getElementById("profile-initials").textContent = initials;
            }
            showToast("Profile preview updated. Changes are not saved to an account in this prototype.");
        });

        const newPassword = document.getElementById("new-password");
        const confirmPassword = document.getElementById("confirm-password");

        confirmPassword.addEventListener("input", () => {
            confirmPassword.setCustomValidity(
                confirmPassword.value === newPassword.value ? "" : "New passwords do not match."
            );
        });

        newPassword.addEventListener("input", () => {
            if (confirmPassword.value) {
                confirmPassword.dispatchEvent(new Event("input"));
            }
        });

        document.getElementById("password-form").addEventListener("submit", (event) => {
            event.preventDefault();
            if (!event.currentTarget.reportValidity()) return;
            showToast("Password fields validated. No password was changed or stored; connect a secure backend endpoint.");
            event.currentTarget.reset();
            confirmPassword.setCustomValidity("");
        });

        applyReportRange();

// ==========================================
// OWNER STAFF MANAGEMENT API
// ==========================================

const staffApiUrl = "/api/owner/staff";

const staffForm = document.getElementById("staff-create-form");
const staffTable = document.getElementById("staff-list");
const staffMessage = document.getElementById("staff-form-message");
const createStaffButton = document.getElementById("create-staff-button");
const refreshStaffButton = document.getElementById("refresh-staff-button");

let staffCsrfToken = "";

function setStaffMessage(message, isError = false) {
    staffMessage.textContent = message;
    staffMessage.style.color = isError ? "#dc2626" : "";
}

function formatStaffDate(value) {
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
        .map(role => roleLabels[role.trim()] || role.trim())
        .join(", ") || "—";
}


function renderStaffAccounts(staff) {
    staffTable.replaceChildren();

    if (!Array.isArray(staff) || staff.length === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 5;
        cell.textContent = "No staff accounts found.";

        row.appendChild(cell);
        staffTable.appendChild(row);
        return;
    }

    staff.forEach((member) => {
        const row = document.createElement("tr");

        const isActive =
            member.isActive === true ||
            Number(member.isActive) === 1;

        const values = [
            member.name,
            member.email,
            getStaffRoleLabel(member.roles),
            isActive ? "Active" : "Inactive",
            formatStaffDate(member.createdAt)
        ];

        values.forEach((value) => {
            const cell = document.createElement("td");
            cell.textContent = value ?? "—";
            row.appendChild(cell);
        });

        staffTable.appendChild(row);
    });
}

async function loadStaffAccounts() {
    refreshStaffButton.disabled = true;
    staffTable.innerHTML = '<tr><td colspan="5">Loading staff accounts...</td></tr>';

    try {
        const response = await fetch(staffApiUrl, {
            method: "GET",
            credentials: "same-origin",
            headers: {
                "Accept": "application/json"
            }
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Unable to load staff accounts.");
        }

        staffCsrfToken = result.csrf_token;
        renderStaffAccounts(result.staff);

        setStaffMessage("Staff accounts loaded successfully.");
    } catch (error) {
        staffTable.innerHTML =
            '<tr><td colspan="5">Unable to load staff accounts.</td></tr>';

        setStaffMessage(error.message, true);
    } finally {
        refreshStaffButton.disabled = false;
    }
}

staffForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!staffForm.reportValidity()) return;

    if (!staffCsrfToken) {
        setStaffMessage("Security token unavailable. Refresh the staff list first.", true);
        return;
    }

    createStaffButton.disabled = true;
    createStaffButton.textContent = "Creating account...";

    try {
        const formData = new FormData(staffForm);

        const response = await fetch(staffApiUrl, {
            method: "POST",
            credentials: "same-origin",
            headers: {
                "Accept": "application/json",
                "X-CSRF-Token": staffCsrfToken
            },
            body: formData
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Staff account creation failed.");
        }

        staffForm.reset();

        setStaffMessage(result.message || "Staff account created successfully.");

        await loadStaffAccounts();

    } catch (error) {
        setStaffMessage(error.message, true);
    } finally {
        createStaffButton.disabled = false;
        createStaffButton.textContent = "Create staff account";
    }
});

refreshStaffButton.addEventListener("click", loadStaffAccounts);

// Load staff records and obtain the CSRF token when the dashboard opens.
loadStaffAccounts();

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