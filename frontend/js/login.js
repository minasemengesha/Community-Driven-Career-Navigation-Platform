// This file handles user login and staff account verification.
(function () {
    // Gets the login forms and other elements used on this page.
    const loginForm = document.getElementById("loginForm");
    const rolePromptPanel = document.getElementById("rolePromptPanel");
    const otpForm = document.getElementById("staffOtpForm");
    const loginStatus = document.getElementById("loginStatus");
    const rolePromptStatus = document.getElementById("rolePromptStatus");
    const otpStatus = document.getElementById("otpStatus");
    const promoterYesBtn = document.getElementById("promoterYesBtn");
    const promoterNoBtn = document.getElementById("promoterNoBtn");
    const backFromRolePrompt = document.getElementById("backFromRolePrompt");
    const backToLogin = document.getElementById("backToLogin");
    const passwordInput = document.getElementById("password");
    const passwordToggle = document.querySelector(".password-toggle");
// Stops the script if the required forms are not available.
    if (!loginForm || !otpForm) {
        return;
    }
// Stores the keys used to save staff information in the browser.
    const STAFF_STORAGE_KEY = "rg_staff_user_data";
    const ACCOUNT_NOTICES_KEY = "rg_staff_account_notices";
    // These staff roles receive notifications about staff account changes.
    const NOTIFIED_STAFF_ROLES = [
        "admin",
        "owner",
        "customer_support_agent"
    ];
// Sets the page where promoters are redirected after login.
    const promotionCenterUrl =
        loginForm.dataset.promotionCenterUrl ||
        "../promotions/promotion-center.html";
// Sets the homepage address for ordinary users.
    const homeUrl =
        loginForm.dataset.homeUrl || "../../index.html";
// Connects each staff role to its correct dashboard page.
    const staffDashboardRoutes = {
        owner: "../staff/owner-dashboard.html",
        system_owner: "../staff/owner-dashboard.html",
        admin: "../staff/admin-dashboard.html",
        administrator: "../staff/admin-dashboard.html",
customer_support_agent:
    "../staff/custemer-support-agent-dashboard.html",
support_agent:
    "../staff/custemer-support-agent-dashboard.html"
    };
// Changes different role names into the standard role names used by the system.
    const normalizeRole = (rawRole) => {
        const role = String(rawRole || "").trim().toLowerCase();

        if (role === "system_owner") return "owner";
        if (role === "administrator") return "admin";
        if (role === "support_agent") return "customer_support_agent";

        return role;
    };
// Checks whether the given role belongs to a staff account.
    const isStaffRole = (role) =>
        Boolean(staffDashboardRoutes[role]);
// Checks the server response format before reading the returned data.
    const readJson = async (response) => {
        const contentType =
            response.headers.get("content-type") || "";

        if (!contentType.includes("application/json")) {
            throw new Error(
                "The login service returned an unexpected response."
            );
        }

        return response.json();
    };
// Displays success or error messages on the login page.
    const setStatus = (element, message, isError) => {
        if (!element) return;

        element.textContent = message;
        element.classList.toggle(
            "rg-alert--danger",
            Boolean(isError)
        );
    };

   // Saves staff account information after a successful login.
    const storeStaffUserData = (payload, identifier) => {
        const canonicalRole = normalizeRole(payload.role);

        if (!isStaffRole(canonicalRole)) {
            sessionStorage.removeItem(STAFF_STORAGE_KEY);
            return null;
        }

        const staffRecord = {
            role: canonicalRole,
            email: String(
                payload.email ||
                (identifier && identifier.includes("@")
                    ? identifier
                    : "")
            ).trim(),
            name: String(payload.name || "").trim(),
            isAdvertiser: false,
            updatedAt: new Date().toISOString()
        };

        sessionStorage.setItem(
            STAFF_STORAGE_KEY,
            JSON.stringify(staffRecord)
        );

        return staffRecord;
    };
// Removes saved staff information when it is no longer needed.
    const clearNonStaffState = () => {
        sessionStorage.removeItem(STAFF_STORAGE_KEY);
    };
// Shows the selected form and hides the other login panels.
    const showPanel = (targetPanel) => {
        loginForm.hidden = targetPanel !== loginForm;

        if (rolePromptPanel) {
            rolePromptPanel.hidden =
                targetPanel !== rolePromptPanel;
        }

        otpForm.hidden = targetPanel !== otpForm;
    };
// Sends each user to the page that matches their account role.
    const redirectForRole = (rawRole, answeredPromoterYes) => {
        const role = normalizeRole(rawRole);

        if (isStaffRole(role)) {
            window.location.assign(staffDashboardRoutes[role]);
            return;
        }

        if (role === "promoter" || answeredPromoterYes === true) {
            clearNonStaffState();
            window.location.assign(promotionCenterUrl);
            return;
        }

        clearNonStaffState();
        window.location.assign(homeUrl);
    };

    // Creates notifications when staff accounts are created or deleted.
    const notifyStaffAccountChange = ({
        action,
        targetRole,
        targetEmail,
        actorRole = "owner"
    }) => {
        const normalizedAction =
            String(action || "").toLowerCase();

        if (
            normalizedAction !== "created" &&
            normalizedAction !== "deleted"
        ) {
            return null;
        }

        const notice = {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            action: normalizedAction,
            actorRole: normalizeRole(actorRole) || "owner",
            targetRole: normalizeRole(targetRole),
            targetEmail: String(targetEmail || "").trim(),
            recipients: [...NOTIFIED_STAFF_ROLES],
            timestamp: new Date().toISOString()
        };
// Saves the staff account notification in browser storage.
        try {
            const existingRaw =
                sessionStorage.getItem(ACCOUNT_NOTICES_KEY);

            const existing = existingRaw
                ? JSON.parse(existingRaw)
                : [];

            const nextList = Array.isArray(existing)
                ? [...existing, notice]
                : [notice];

            sessionStorage.setItem(
                ACCOUNT_NOTICES_KEY,
                JSON.stringify(nextList)
            );
        } catch (_err) {
            // Ignore storage quota errors.
        }
// Notifies other parts of the website about the staff account change.
        window.dispatchEvent(
            new CustomEvent("rightguide:staff-account-change", {
                detail: notice
            })
        );

        return notice;
    };
// Makes the staff account functions available to other JavaScript files.
window.RightGuideAuth = Object.freeze(
    Object.assign(window.RightGuideAuth || {}, {
        getStaffUserData: () => {
            try {
                const raw =
                    sessionStorage.getItem(STAFF_STORAGE_KEY);

                return raw ? JSON.parse(raw) : null;
            } catch (_err) {
                return null;
            }
        },

        clearStaffUserData: clearNonStaffState,
        notifyStaffAccountChange
    })
);

  // Allows users to show or hide their password while typing.
    passwordToggle?.addEventListener("click", () => {
        const showPassword =
            passwordInput.type === "password";

        passwordInput.type =
            showPassword ? "text" : "password";

        passwordToggle.textContent =
            showPassword ? "Hide" : "Show";

        passwordToggle.setAttribute(
            "aria-label",
            showPassword ? "Hide password" : "Show password"
        );
    });

   // Handles the login form when the user submits their details.
    loginForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        setStatus(loginStatus, "", false);
// Checks that all required login fields contain valid information.
        if (!loginForm.checkValidity()) {
            loginForm.reportValidity();
            return;
        }
// Gets the submit button so it can be disabled during login.
        const submitButton =
            loginForm.querySelector('button[type="submit"]');

        submitButton.disabled = true;
// Collects the information entered in the login form.
        const formData = new FormData(loginForm);

        const submittedIdentifier = String(
            formData.get("username") || ""
        ).trim();
// Starts the login request and handles possible errors.
        try {
            // CORRECT LOGIN ENDPOINT.
            const response = await fetch(
                loginForm.dataset.loginUrl,
                {
                    method: "POST",
                    credentials: "include",
                    headers: {
                        "Accept": "application/json",
                        "Content-Type":
                            "application/x-www-form-urlencoded"
                    },
                    body: new URLSearchParams(formData)
                }
            );

            const data = await readJson(response);

            if (!response.ok) {
                throw new Error(
                    data.message || "Unable to log in."
                );
            }
// Gets the user's role and clears any old session information.
            const role = normalizeRole(data.role);
            window.RightGuideAuth?.clearSessionCache?.();
// Saves account information for staff users only.
            if (isStaffRole(role)) {
                storeStaffUserData(
                    data,
                    submittedIdentifier
                );
            } else {
                clearNonStaffState();
            }

          // Opens the OTP form when staff login requires email verification.
            if (data.requiresOtp || data.requiresOTP) {
                showPanel(otpForm);

                document.getElementById("staffOtp")?.focus();

                setStatus(
                    otpStatus,
                    data.message ||
                    "Enter the verification code sent to your email.",
                    false
                );

                return;
            }
// Uses the redirect address returned by the backend for ordinary users.
            if (data.redirectUrl && !isStaffRole(role)) {
                window.location.assign(data.redirectUrl);
                return;
            }

            redirectForRole(role);
// Displays an error if the login request does not succeed.
        } catch (error) {
            setStatus(loginStatus, error.message, true);
// Enables the login button again after the request finishes.
        } finally {
            submitButton.disabled = false;
        }
    });

    // Redirects the user to the promotion center when they choose to become a promoter.
    promoterYesBtn?.addEventListener("click", () => {
        clearNonStaffState();
        redirectForRole("promoter", true);
    });
// Continues with the normal registered user homepage.
    promoterNoBtn?.addEventListener("click", () => {
        clearNonStaffState();
        redirectForRole("registered_user", false);
    });
// Returns the user to the login form from the role selection panel.
    backFromRolePrompt?.addEventListener("click", () => {
        clearNonStaffState();

        setStatus(rolePromptStatus, "", false);
        setStatus(loginStatus, "", false);

        showPanel(loginForm);

        document.getElementById("username")?.focus();
    });

   // Handles the OTP form when a staff member submits the verification code.
    otpForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        setStatus(otpStatus, "", false);
// Checks that the OTP form has valid information before sending it.
        if (!otpForm.checkValidity()) {
            otpForm.reportValidity();
            return;
        }

        const submitButton =
            otpForm.querySelector('button[type="submit"]');

        submitButton.disabled = true;
// Sends the verification code to the backend for checking.
        try {
            // CORRECT OTP VERIFICATION ENDPOINT.
            const response = await fetch(
                otpForm.dataset.otpUrl,
                {
                    method: "POST",
                  credentials: "include",
                    headers: {
                        "Accept": "application/json",
                        "Content-Type":
                            "application/x-www-form-urlencoded"
                    },
                    body: new URLSearchParams(
                        new FormData(otpForm)
                    )
                }
            );

            const data = await readJson(response);

            if (!response.ok) {
                throw new Error(
                    data.message ||
                    "Unable to verify the code."
                );
            }
// Gets the staff information saved during the login process.
            const existingStaff =
                window.RightGuideAuth.getStaffUserData();

            const finalRole = normalizeRole(
                data.role || existingStaff?.role
            );
// Updates the saved staff information after successful verification.
            if (isStaffRole(finalRole)) {
                storeStaffUserData(
                    {
                        ...existingStaff,
                        ...data,
                        role: finalRole
                    },
                    existingStaff?.email || ""
                );
            }
// Redirects the verified staff member to the correct dashboard.
            redirectForRole(finalRole);
            window.RightGuideAuth?.clearSessionCache?.();
// Displays an error if the verification code is incorrect or the request fails.
        } catch (error) {
            setStatus(otpStatus, error.message, true);
// Enables the OTP button again after verification finishes.
        } finally {
            submitButton.disabled = false;
        }
    });

   // Allows staff members to return to the login form from OTP verification.
    backToLogin?.addEventListener("click", () => {
        clearNonStaffState();

        showPanel(loginForm);

        loginForm.querySelector("#password").value = "";
        document.getElementById("staffOtp").value = "";

        setStatus(loginStatus, "", false);
        setStatus(otpStatus, "", false);

        document.getElementById("username")?.focus();
    });
})();

