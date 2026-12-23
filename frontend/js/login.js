(function () {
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

    if (!loginForm || !otpForm) {
        return;
    }

    const STAFF_STORAGE_KEY = "rg_staff_user_data";
    const ACCOUNT_NOTICES_KEY = "rg_staff_account_notices";
    const NOTIFIED_STAFF_ROLES = [
        "admin",
        "owner",
        "customer_support_agent"
    ];

    const promotionCenterUrl =
        loginForm.dataset.promotionCenterUrl ||
        "../promotions/promotion-center.html";

    const homeUrl =
        loginForm.dataset.homeUrl || "../../index.html";

    const staffDashboardRoutes = {
        owner: "../staff/owner-dashboard.php",
        system_owner: "../staff/owner-dashboard.php",
        admin: "../staff/admin-dashboard.html",
        administrator: "../staff/admin-dashboard.html",
        customer_support_agent:
            "../staff/custemer-support-agent-dashboard.html",
        support_agent:
            "../staff/custemer-support-agent-dashboard.html"
    };

    const normalizeRole = (rawRole) => {
        const role = String(rawRole || "").trim().toLowerCase();

        if (role === "system_owner") return "owner";
        if (role === "administrator") return "admin";
        if (role === "support_agent") return "customer_support_agent";

        return role;
    };

    const isStaffRole = (role) =>
        Boolean(staffDashboardRoutes[role]);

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

    const setStatus = (element, message, isError) => {
        if (!element) return;

        element.textContent = message;
        element.classList.toggle(
            "rg-alert--danger",
            Boolean(isError)
        );
    };

    // Store staff account information.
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

    const clearNonStaffState = () => {
        sessionStorage.removeItem(STAFF_STORAGE_KEY);
    };

    const showPanel = (targetPanel) => {
        loginForm.hidden = targetPanel !== loginForm;

        if (rolePromptPanel) {
            rolePromptPanel.hidden =
                targetPanel !== rolePromptPanel;
        }

        otpForm.hidden = targetPanel !== otpForm;
    };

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

    // Staff account change notifications.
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

        window.dispatchEvent(
            new CustomEvent("rightguide:staff-account-change", {
                detail: notice
            })
        );

        return notice;
    };

    window.RightGuideAuth = Object.freeze({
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
    });

    // Show or hide password.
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

    // ==========================================
    // LOGIN FORM
    // ==========================================

    loginForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        setStatus(loginStatus, "", false);

        if (!loginForm.checkValidity()) {
            loginForm.reportValidity();
            return;
        }

        const submitButton =
            loginForm.querySelector('button[type="submit"]');

        submitButton.disabled = true;

        const formData = new FormData(loginForm);

        const submittedIdentifier = String(
            formData.get("username") || ""
        ).trim();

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

            const role = normalizeRole(data.role);

            if (isStaffRole(role)) {
                storeStaffUserData(
                    data,
                    submittedIdentifier
                );
            } else {
                clearNonStaffState();
            }

            // Display OTP panel for staff accounts.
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

            // Promoter selection for non-staff accounts.
            if (
                !isStaffRole(role) &&
                (data.askPromoterPrompt ||
                    (!role && !data.redirectUrl))
            ) {
                showPanel(rolePromptPanel);

                setStatus(rolePromptStatus, "", false);

                promoterYesBtn?.focus();

                return;
            }

            if (data.redirectUrl && !isStaffRole(role)) {
                window.location.assign(data.redirectUrl);
                return;
            }

            redirectForRole(role);

        } catch (error) {
            setStatus(loginStatus, error.message, true);

        } finally {
            submitButton.disabled = false;
        }
    });

    // ==========================================
    // PROMOTER SELECTION
    // ==========================================

    promoterYesBtn?.addEventListener("click", () => {
        clearNonStaffState();
        redirectForRole("promoter", true);
    });

    promoterNoBtn?.addEventListener("click", () => {
        clearNonStaffState();
        redirectForRole("registered_user", false);
    });

    backFromRolePrompt?.addEventListener("click", () => {
        clearNonStaffState();

        setStatus(rolePromptStatus, "", false);
        setStatus(loginStatus, "", false);

        showPanel(loginForm);

        document.getElementById("username")?.focus();
    });

    // ==========================================
    // OTP VERIFICATION FORM
    // ==========================================

    otpForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        setStatus(otpStatus, "", false);

        if (!otpForm.checkValidity()) {
            otpForm.reportValidity();
            return;
        }

        const submitButton =
            otpForm.querySelector('button[type="submit"]');

        submitButton.disabled = true;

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

            const existingStaff =
                window.RightGuideAuth.getStaffUserData();

            const finalRole = normalizeRole(
                data.role || existingStaff?.role
            );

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

            redirectForRole(finalRole);

        } catch (error) {
            setStatus(otpStatus, error.message, true);

        } finally {
            submitButton.disabled = false;
        }
    });

    // ==========================================
    // RETURN TO LOGIN FROM OTP PANEL
    // ==========================================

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
