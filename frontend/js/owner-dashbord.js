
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