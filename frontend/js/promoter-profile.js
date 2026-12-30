
(function () {
    "use strict";

    // =====================================================
    // ELEMENT REFERENCES
    // =====================================================

    const $ = id => document.getElementById(id);

    const menuToggle = $("menuToggle");
    const menuClose = $("menuClose");
    const menuBackdrop = $("menuBackdrop");
    const siteMenu = $("siteMenu");

    const profileForm = $("profileDetailsForm");
    const profileFormStatus = $("profileFormStatus");

    const passwordForm = $("passwordForm");
    const passwordFormStatus = $("passwordFormStatus");
    const currentPassword = $("currentPassword");
    const newPassword = $("newPassword");
    const confirmPassword = $("confirmPassword");

    const photoInput = $("profilePhotoInput");
    const photoPreview = $("photoPreview");
    const photoInitials = $("photoInitials");
    const photoStatus = $("photoStatus");
    const removePhotoButton = $("removePhotoButton");

    const fullNameInput = $("fullName");
    const emailInput = $("emailAddress");
    const phoneInput = $("phoneNumber");

    const memberName = $("memberName");
    const memberAvatar = document.querySelector(".member-avatar");
    let memberAvatarImage = null;
    const memberHandle = document.querySelector(".member-handle");
    const memberMeta = document.querySelector(".member-meta");

    const historyBody = $("ppHistoryBody");
    const historySearch = $("ppHistorySearch");
    const historyEmpty = $("ppHistoryEmpty");

    const overviewValues = document.querySelectorAll(".pp-stat-value");

    // =====================================================
    // STATE
    // =====================================================

    const API = "/api/promoter";

    let photoObjectUrl = null;
    let savedPhotoPath = null;
    let historyData = [];
    let activeHistoryFilter = "all";
    let csrfToken = "";

    // =====================================================
    // GENERAL HELPERS
    // =====================================================

    function setStatus(element, message, isError = false) {
        if (!element) return;

        element.textContent = message;
        element.classList.toggle("is-error", isError);
    }

    function getInitials(name) {
        const parts = String(name || "").trim().split(/\s+/).filter(Boolean);

        if (!parts.length) return "RG";

        return parts.slice(0, 2).map(part => part[0].toUpperCase()).join("");
    }

    function formatDate(value) {
        if (!value) return "—";

        const date = new Date(value.replace(" ", "T"));

        if (Number.isNaN(date.getTime())) return String(value);

        return new Intl.DateTimeFormat(
            document.documentElement.lang === "am" ? "am-ET" : "en-GB",
            {
                year: "numeric",
                month: "short",
                day: "numeric"
            }
        ).format(date);
    }

    function formatAmount(value) {
        if (value === null || value === undefined || value === "") {
            return "—";
        }

        const amount = Number(value);

        if (!Number.isFinite(amount)) return String(value);

        return new Intl.NumberFormat("en-ET", {
            maximumFractionDigits: 2
        }).format(amount) + " ETB";
    }

    async function apiRequest(endpoint, options = {}) {
        const response = await fetch(endpoint, {
            credentials: "same-origin",
            ...options,
            headers: {
                ...(options.body instanceof FormData
                    ? {}
                    : { "Content-Type": "application/json" }),
                ...(options.headers || {}),
                ...(csrfToken
                    ? { "X-CSRF-Token": csrfToken }
                    : {}),
            }
        });

        let data;

        try {
            data = await response.json();
        } catch {
            throw new Error(
                "The server returned an invalid response. Please try again."
            );
        }

        if (!response.ok) {
            throw new Error(
                data.message || `Request failed (${response.status}).`
            );
        }

        return data;
    }

    // The current local PHP server uses the project root as its
    // document root. Uploaded photos are stored under /public/uploads.
    function resolvePhotoUrl(path) {
        if (!path) return "";

        const value = String(path);

        if (/^https?:\/\//i.test(value)) {
            return value;
        }

        if (value.startsWith("/uploads/")) {
            return "/public" + value;
        }

        return value.startsWith("/") ? value : "/" + value;
    }

  function updateAvatar(name, photoPath = savedPhotoPath) {
    const initials = getInitials(name);

    if (!memberAvatar) return;

    if (photoPath) {
        const image = document.createElement("img");

        image.src = resolvePhotoUrl(photoPath);
        image.alt = "";
        image.className = "member-avatar-photo";

        image.style.width = "100%";
        image.style.height = "100%";
        image.style.objectFit = "cover";
        image.style.borderRadius = "inherit";
        image.style.display = "block";

        image.addEventListener("error", () => {
            memberAvatarImage = null;
            memberAvatar.textContent = initials;
        }, { once: true });

        memberAvatar.replaceChildren(image);
        memberAvatarImage = image;

    } else {
        memberAvatarImage = null;
        memberAvatar.textContent = initials;
    }

    if (photoInitials) {
        photoInitials.textContent = initials;
    }
}
    function updateMemberDetails(profile) {
        const name = profile.name || "";
        const email = profile.email || "";
        const phone = profile.phoneNumber || "";

        if (memberName) {
            memberName.textContent = name;
        }

        updateAvatar(name);

        if (memberHandle) {
            const textNodes = Array.from(memberHandle.childNodes)
                .filter(node => node.nodeType === Node.TEXT_NODE);

            if (textNodes.length) {
                textNodes[textNodes.length - 1].nodeValue = " " + email;
            }
        }

        if (memberMeta) {
            const items = memberMeta.querySelectorAll(":scope > span");

            if (items.length > 1) {
                const phoneText = items[1].lastElementChild;

                if (phoneText) {
                    phoneText.textContent = phone;
                } else {
                    items[1].textContent = "☎ " + phone;
                }
            }
        }
    }

    // =====================================================
    // MOBILE NAVIGATION
    // =====================================================

    function setMenuOpen(isOpen) {
        if (!siteMenu || !menuBackdrop || !menuToggle) return;

        siteMenu.classList.toggle("is-open", isOpen);
        menuBackdrop.classList.toggle("is-open", isOpen);
        siteMenu.setAttribute("aria-hidden", String(!isOpen));
        menuToggle.setAttribute("aria-expanded", String(isOpen));
        menuToggle.setAttribute(
            "aria-label",
            isOpen ? "Close menu" : "Open menu"
        );

        document.body.classList.toggle("menu-open", isOpen);

        if (isOpen) {
            menuClose?.focus();
        } else {
            menuToggle.focus();
        }
    }

    if (menuToggle && menuClose && menuBackdrop && siteMenu) {
        menuToggle.addEventListener("click", () => {
            setMenuOpen(menuToggle.getAttribute("aria-expanded") !== "true");
        });

        menuClose.addEventListener("click", () => setMenuOpen(false));
        menuBackdrop.addEventListener("click", () => setMenuOpen(false));

        siteMenu.querySelectorAll("a").forEach(link => {
            link.addEventListener("click", () => setMenuOpen(false));
        });

        document.addEventListener("keydown", event => {
            if (
                event.key === "Escape" &&
                menuToggle.getAttribute("aria-expanded") === "true"
            ) {
                setMenuOpen(false);
            }
        });
    }

    // =====================================================
    // LOAD PROFILE
    // =====================================================

    async function loadProfile() {
        try {
            const data = await apiRequest(`${API}/profile`);
            // Saves the security token used for later profile requests.
            csrfToken = data.csrf_token || "";

            const profile = data.profile;

            if (!profile) {
                throw new Error("The server did not return profile information.");
            }

            if (fullNameInput) fullNameInput.value = profile.name || "";
            if (emailInput) emailInput.value = profile.email || "";
            if (phoneInput) phoneInput.value = profile.phoneNumber || "";

            const usernameInput = $("username");

            if (usernameInput && profile.username) {
                usernameInput.value = profile.username;
            }

            updateMemberDetails(profile);

            savedPhotoPath = profile.profilePhotoPath || null;

          if (savedPhotoPath && photoPreview) {
    showSavedPhoto(savedPhotoPath);
} else {
    clearPhotoPreview();
    updateAvatar(profile.name, null);
}    
            return Boolean(csrfToken);

        } catch (error) {
            console.error("Promoter profile loading failed:", error);
            setStatus(
                profileFormStatus,
                error.message || "Could not load your profile.",
                true
            );
            return false;
        }
    }

    // =====================================================
    // UPDATE PROFILE
    // =====================================================

    if (profileForm) {
        profileForm.addEventListener("submit", async event => {
            event.preventDefault();

            if (!fullNameInput || !emailInput || !phoneInput) return;

            const name = fullNameInput.value.trim();
            const email = emailInput.value.trim();
            const phoneNumber = phoneInput.value.trim();

            if (!name || !email) {
                setStatus(
                    profileFormStatus,
                    "Please enter your name and email address.",
                    true
                );
                return;
            }

            const submitButton = profileForm.querySelector(
                'button[type="submit"]'
            );

            if (submitButton) submitButton.disabled = true;

            setStatus(profileFormStatus, "Saving your profile...");

            try {
                const data = await apiRequest(`${API}/profile`, {
                    method: "PUT",
                    body: JSON.stringify({
                        name,
                        email,
                        phoneNumber
                    })
                });

                const profile = data.profile || {
                    name,
                    email,
                    phoneNumber
                };

                updateMemberDetails(profile);

                if (fullNameInput) {
                    fullNameInput.value = profile.name || name;
                }

                if (emailInput) {
                    emailInput.value = profile.email || email;
                }

                if (phoneInput) {
                    phoneInput.value = profile.phoneNumber || phoneNumber;
                }

                setStatus(
                    profileFormStatus,
                    data.message || "Profile updated successfully."
                );

            } catch (error) {
                setStatus(
                    profileFormStatus,
                    error.message || "Could not update your profile.",
                    true
                );
            } finally {
                if (submitButton) submitButton.disabled = false;
            }
        });
    }

    // =====================================================
    // PASSWORD VALIDATION AND UPDATE
    // =====================================================

    function validatePasswordConfirmation() {
        if (!confirmPassword || !newPassword) return true;

        const mismatch =
            confirmPassword.value !== "" &&
            confirmPassword.value !== newPassword.value;

        confirmPassword.setCustomValidity(
            mismatch ? "The new passwords do not match." : ""
        );

        return !mismatch;
    }

    confirmPassword?.addEventListener(
        "input",
        validatePasswordConfirmation
    );

    newPassword?.addEventListener(
        "input",
        validatePasswordConfirmation
    );

    if (passwordForm) {
        passwordForm.addEventListener("submit", async event => {
            event.preventDefault();

            validatePasswordConfirmation();

            if (!passwordForm.reportValidity()) return;

            const submitButton = passwordForm.querySelector(
                'button[type="submit"]'
            );

            if (submitButton) submitButton.disabled = true;

            setStatus(passwordFormStatus, "Updating your password...");

            try {
                const data = await apiRequest(`${API}/change-password`, {
                    method: "PUT",
                    body: JSON.stringify({
                        currentPassword: currentPassword.value,
                        newPassword: newPassword.value,
                        confirmPassword: confirmPassword.value
                    })
                });

                currentPassword.value = "";
                newPassword.value = "";
                confirmPassword.value = "";

                setStatus(
                    passwordFormStatus,
                    data.message || "Password changed successfully."
                );

            } catch (error) {
                setStatus(
                    passwordFormStatus,
                    error.message || "Could not change your password.",
                    true
                );
            } finally {
                if (submitButton) submitButton.disabled = false;
            }
        });
    }

    // =====================================================
    // PROFILE PHOTO
    // =====================================================

    function clearPhotoPreview() {
        if (photoObjectUrl) {
            URL.revokeObjectURL(photoObjectUrl);
            photoObjectUrl = null;
        }

        if (photoPreview) {
            photoPreview.removeAttribute("src");
            photoPreview.hidden = true;
        }

        if (photoInitials) photoInitials.hidden = false;
        if (removePhotoButton) removePhotoButton.hidden = true;
    }

   function showSavedPhoto(path) {
    if (!photoPreview || !path) return;

    if (photoObjectUrl) {
        URL.revokeObjectURL(photoObjectUrl);
        photoObjectUrl = null;
    }

    photoPreview.src = resolvePhotoUrl(path);
    photoPreview.hidden = false;

    if (photoInitials) photoInitials.hidden = true;
    if (removePhotoButton) removePhotoButton.hidden = false;

    // Display the uploaded photo beside the member's name.
    updateAvatar(memberName?.textContent || "", path);
}

    photoPreview?.addEventListener("error", () => {
        if (!photoPreview.getAttribute("src")) return;

        photoPreview.removeAttribute("src");
        photoPreview.hidden = true;

        if (photoInitials) photoInitials.hidden = false;

        setStatus(
            photoStatus,
            "The profile photo could not be displayed. Please check the image path.",
            true
        );
    });

    if (photoInput) {
        photoInput.addEventListener("change", async () => {
            const file = photoInput.files?.[0];

            if (!file) return;

            if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
                photoInput.value = "";
                setStatus(
                    photoStatus,
                    "Only JPG, PNG, and WEBP images are allowed.",
                    true
                );
                return;
            }

            if (file.size <= 0 || file.size > 5 * 1024 * 1024) {
                photoInput.value = "";
                setStatus(
                    photoStatus,
                    "Choose an image no larger than 5 MB.",
                    true
                );
                return;
            }

            if (photoObjectUrl) {
                URL.revokeObjectURL(photoObjectUrl);
                photoObjectUrl = null;
            }

            photoObjectUrl = URL.createObjectURL(file);

            if (photoPreview) {
                photoPreview.src = photoObjectUrl;
                photoPreview.hidden = false;
            }

            if (photoInitials) photoInitials.hidden = true;
            if (removePhotoButton) removePhotoButton.hidden = false;
// Prepares the selected photo for uploading to the server.
            const formData = new FormData();
            formData.append("photo", file);

            setStatus(photoStatus, "Uploading your profile photo...");

            photoInput.disabled = true;

            try {
                const data = await apiRequest(`${API}/profile`, {
                    method: "POST",
                    body: formData
                });

                savedPhotoPath = data.photoPath || null;

                if (savedPhotoPath) {
                    showSavedPhoto(savedPhotoPath);
                }

                setStatus(
                    photoStatus,
                    data.message || "Profile photo uploaded successfully."
                );

            } catch (error) {
                if (savedPhotoPath) {
                    showSavedPhoto(savedPhotoPath);
                } else {
                    clearPhotoPreview();
                }

                photoInput.value = "";

                setStatus(
                    photoStatus,
                    error.message || "Could not upload the profile photo.",
                    true
                );
            } finally {
                photoInput.disabled = false;
            }
        });
    }

    if (removePhotoButton) {
        removePhotoButton.addEventListener("click", async event => {
            event.preventDefault();

            // If no saved photo exists, only clear a local preview.
            if (!savedPhotoPath) {
                clearPhotoPreview();

                if (photoInput) photoInput.value = "";

                setStatus(photoStatus, "Image preview removed.");
                return;
            }

            removePhotoButton.disabled = true;
            setStatus(photoStatus, "Removing your profile photo...");

            try {
                const data = await apiRequest(`${API}/profile`, {
                    method: "DELETE"
                });
savedPhotoPath = null;
clearPhotoPreview();

// Restore the initials beside the member's name.
updateAvatar(memberName?.textContent || "", null);

if (photoInput) photoInput.value = "";
                setStatus(
                    photoStatus,
                    data.message || "Profile photo removed successfully."
                );

            } catch (error) {
                setStatus(
                    photoStatus,
                    error.message || "Could not remove the profile photo.",
                    true
                );
            } finally {
                removePhotoButton.disabled = false;
            }
        });
    }

    // =====================================================
    // LOAD OVERVIEW
    // =====================================================

    async function loadOverview() {
        try {
            const data = await apiRequest(`${API}/overview`);
            const overview = data.overview || {};

            const values = [
                overview.totalRequests,
                overview.approvedPlacements,
                overview.pendingVerification,
                overview.contributorPoints
            ];

            overviewValues.forEach((element, index) => {
                if (values[index] !== undefined) {
                    element.textContent = String(values[index]);
                }
            });

        } catch (error) {
            console.error("Promoter overview loading failed:", error);
        }
    }

    // =====================================================
    // HISTORY STATUS MAPPING
    // =====================================================

function getHistoryStatus(item) {
    const promotion = String(item.promotionStatus || "").toLowerCase();
    const verification = String(item.verificationStatus || "").toLowerCase();
    const placement = String(item.placementStatus || "").toLowerCase();

    // Rejected or cancelled requests, payments, and placements.
    if (
        ["rejected", "declined", "cancelled", "canceled", "failed"]
            .includes(promotion) ||
        ["rejected", "declined", "failed"]
            .includes(verification) ||
        ["rejected", "cancelled", "canceled", "failed"]
            .includes(placement)
    ) {
        let label = "Request Unsuccessful";

        if (verification === "rejected" || verification === "declined") {
            label = "Payment Rejected";
        } else if (placement === "rejected") {
            label = "Placement Rejected";
        } else if (placement === "cancelled" || placement === "canceled") {
            label = "Placement Cancelled";
        } else if (promotion === "cancelled" || promotion === "canceled") {
            label = "Request Cancelled";
        } else if (promotion === "rejected" || promotion === "declined") {
            label = "Request Rejected";
        }

        return { filter: "unsuccessful", label };
    }

    // A placement exists and has reached an approved stage.
    if (["scheduled", "active", "completed"].includes(placement)) {
        const labels = {
            scheduled: "Scheduled",
            active: "Active",
            completed: "Completed"
        };

        return {
            filter: "approved",
            label: labels[placement]
        };
    }

    // Payment verification is still pending.
    if (verification === "pending") {
        return {
            filter: "pending",
            label: "Payment Verification Pending"
        };
    }

    // Admin has not reviewed the request yet.
    if (promotion === "pending") {
        return {
            filter: "pending",
            label: "Awaiting Review"
        };
    }

    // Support has verified payment; Admin must still schedule placement.
    if (promotion === "approved" && verification === "verified") {
        return {
            filter: "pending",
            label: "Awaiting Scheduling"
        };
    }

    return {
        filter: "pending",
        label: "Pending"
    };
}
    // =====================================================
    // BUILD HISTORY TABLE SAFELY
    // =====================================================

    function createCell(value) {
        const cell = document.createElement("td");
        cell.textContent = value === null || value === undefined || value === ""
            ? "—"
            : String(value);

        return cell;
    }

    function createHistoryRow(item) {
        const row = document.createElement("tr");
        const statusInfo = getHistoryStatus(item);

        row.dataset.status = statusInfo.filter;

        const requestId = item.promotionRequestId
            ? "#" + item.promotionRequestId
            : "—";

        const resource = item.resourceTitle || "—";

        const format =
            item.advertisementFormat ||
            item.promotionType ||
            "—";

        // The current API does not provide a separate access-type field.
        const accessType = String(item.accessType || "").toLowerCase();

        const access = accessType === "paid"
            ? "Paid"
            : accessType === "free"
                ? "Free"
                : "—";

        const packageName = item.packageName || "—";
        const fee = formatAmount(item.feeAmount);

        const plan = packageName === "—"
            ? fee
            : packageName + " · " + fee;

        const statusCell = createCell(statusInfo.label);
        statusCell.classList.add("pp-history-status");

        const placementParts = [];

        if (item.placementStatus) {
            placementParts.push(String(item.placementStatus));
        }

        if (item.placementStartDate) {
            placementParts.push(formatDate(item.placementStartDate));
        }

        const placement = placementParts.length
            ? placementParts.join(" · ")
            : "—";

        row.append(
            createCell(requestId),
            createCell(resource),
            createCell(format),
            createCell(access),
            createCell(plan),
            statusCell,
            createCell(placement)
        );

        return row;
    }

    // =====================================================
    // HISTORY SEARCH AND FILTER
    // =====================================================

    function applyHistoryFilter() {
        if (!historyBody || !historyEmpty) return;

        const query = historySearch
            ? historySearch.value.trim().toLowerCase()
            : "";

        let shown = 0;

        Array.from(historyBody.querySelectorAll("tr")).forEach(row => {
            const matchesFilter =
                activeHistoryFilter === "all" ||
                row.dataset.status === activeHistoryFilter;

            const matchesSearch =
                !query ||
                row.textContent.toLowerCase().includes(query);

            const visible = matchesFilter && matchesSearch;

            row.hidden = !visible;

            if (visible) shown++;
        });

        historyEmpty.hidden = shown > 0;
    }

    function renderHistory(items) {
        if (!historyBody) return;

        historyBody.replaceChildren();

        if (!items.length) {
            applyHistoryFilter();
            return;
        }

        const fragment = document.createDocumentFragment();

        items.forEach(item => {
            fragment.appendChild(createHistoryRow(item));
        });

        historyBody.appendChild(fragment);

        applyHistoryFilter();
    }

    async function loadHistory() {
        if (!historyBody) return;

        try {
            const data = await apiRequest(`${API}/history`);

            historyData = Array.isArray(data.history)
                ? data.history
                : [];

            renderHistory(historyData);

        } catch (error) {
            console.error("Promoter history loading failed:", error);

            historyBody.replaceChildren();

            if (historyEmpty) {
                historyEmpty.hidden = false;
                historyEmpty.textContent =
                    error.message || "Could not load promotion history.";
            }
        }
    }

    if (historySearch) {
        historySearch.addEventListener("input", applyHistoryFilter);
    }

    document.querySelectorAll(".pp-filter").forEach(button => {
        button.addEventListener("click", () => {
            activeHistoryFilter = button.dataset.filter || "all";

            document.querySelectorAll(".pp-filter").forEach(filterButton => {
                const selected = filterButton === button;

                filterButton.classList.toggle("is-selected", selected);
                filterButton.setAttribute(
                    "aria-pressed",
                    String(selected)
                );
            });

            applyHistoryFilter();
        });
    });

    // =====================================================
    // CLEANUP
    // =====================================================

    window.addEventListener("pagehide", () => {
        if (photoObjectUrl) {
            URL.revokeObjectURL(photoObjectUrl);
            photoObjectUrl = null;
        }
    });

    // =====================================================
    // INITIALIZE
    // =====================================================
async function initializePromoterProfile() {
    try {
        const session = await window.RightGuideAuth.getSession();

        if (session.authenticated !== true) {
            window.location.replace("../auth/login.html");
            return;
        }

        const user = session.user;
        const roles = Array.isArray(user?.roles) ? user.roles : [];

        if (!roles.includes("promoter")) {
            window.location.replace("../../index.html");
            return;
        }

    } catch (error) {
        console.error("Promoter session check failed:", error);
        setStatus(
            profileFormStatus,
            "Unable to verify your login session. Please refresh and try again.",
            true
        );
        return;
    }

    const profileLoaded = await loadProfile();

    if (!profileLoaded) {
        console.error(
            "Promoter dashboard initialization stopped: CSRF token unavailable."
        );
        return;
    }

    await Promise.all([
        loadOverview(),
        loadHistory()
    ]);
}

initializePromoterProfile();

})();
