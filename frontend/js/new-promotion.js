
(function () {
    "use strict";

    // ==========================================
    // 1. GET HTML ELEMENTS
    // ==========================================

    const menuToggle = document.getElementById("menuToggle");
    const menuClose = document.getElementById("menuClose");
    const menuBackdrop = document.getElementById("menuBackdrop");
    const siteMenu = document.getElementById("siteMenu");

    const form = document.getElementById("newPromotionForm");

    const planInputs = Array.from(
        document.querySelectorAll('input[name="promotionOption"]')
    );

    const selectedPlanName = document.getElementById("selectedPlanName");
    const selectedPlanPrice = document.getElementById("selectedPlanPrice");
    const selectedPlanDuration = document.getElementById("selectedPlanDuration");

    const formStatus = document.getElementById("promotionFormStatus");
    const modalStatus = document.getElementById("promotionModalStatus");
    const submitButton = document.getElementById("proposalSubmitBtn");


    // ==========================================
    // 2. MOBILE MENU
    // ==========================================

    // Mobile menu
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

        if (isOpen && menuClose) {
            menuClose.focus();
        } else {
            menuToggle.focus();
        }
    }

    if (menuToggle && menuClose && menuBackdrop && siteMenu) {

        menuToggle.addEventListener("click", function () {
            setMenuOpen(
                menuToggle.getAttribute("aria-expanded") !== "true"
            );
        });

        menuClose.addEventListener("click", function () {
            setMenuOpen(false);
        });

        menuBackdrop.addEventListener("click", function () {
            setMenuOpen(false);
        });

        siteMenu.querySelectorAll("a").forEach(function (link) {
            link.addEventListener("click", function () {
                setMenuOpen(false);
            });
        });

        document.addEventListener("keydown", function (event) {
            if (
                event.key === "Escape" &&
                menuToggle.getAttribute("aria-expanded") === "true"
            ) {
                setMenuOpen(false);
            }
        });
    }


    // ==========================================
    // 3. SELECTED PROMOTION PACKAGE
    // ==========================================

    function updateSelectedPlan(input) {

        planInputs.forEach(function (planInput) {
            const card = planInput.closest(".plan-card");

            if (card) {
                card.classList.toggle(
                    "is-selected",
                    planInput === input
                );
            }
        });

        if (selectedPlanName) {
            selectedPlanName.textContent = input.dataset.name || "";
        }

        if (selectedPlanPrice) {
            selectedPlanPrice.textContent =
                (input.dataset.price || "0") + " ETB";
        }

        if (selectedPlanDuration) {
            selectedPlanDuration.textContent =
                input.dataset.duration || "";
        }
    }

    planInputs.forEach(function (input) {
        input.addEventListener("change", function () {
            if (input.checked) {
                updateSelectedPlan(input);
            }
        });
    });

    const initialPlan = planInputs.find(function (input) {
        return input.checked;
    });

    if (initialPlan) {
        updateSelectedPlan(initialPlan);
    }


    // ==========================================
    // 4. FORM SUBMISSION
    // ==========================================

    if (form) {

        let isSubmitting = false;

function showStatus(message, isError) {
    [modalStatus, formStatus].forEach(function (element) {
        if (!element) return;

        element.textContent = message;
        element.classList.toggle("is-error", isError);
        element.classList.toggle("is-success", !isError);
    });
}
        function getFieldValue(id, name) {
            const field = document.getElementById(id);

            if (field) {
                return field.value.trim();
            }

            const namedField = form.elements.namedItem(name);

            return namedField && typeof namedField.value === "string"
                ? namedField.value.trim()
                : "";
        }

        form.addEventListener("submit", async function (event) {

            event.preventDefault();
// Prevents the form from being submitted more than once at a time.
            if (isSubmitting) return;

            // ----------------------------------
            // Get selected package
            // ----------------------------------

            const selectedPackage = planInputs.find(function (input) {
                return input.checked;
            });

            if (!selectedPackage) {
                showStatus("Please select a promotion package.", true);
                return;
            }

            // ----------------------------------
            // Get form information
            // ----------------------------------

            const resourceName = getFieldValue(
                "resourceName",
                "resourceName"
            );

            const resourceUrl = getFieldValue(
                "resourceUrl",
                "resourceUrl"
            );

            const resourceType = getFieldValue(
                "resourceType",
                "resourceType"
            );

            const topic = getFieldValue(
                "topic",
                "topic"
            );

            const accessType = getFieldValue(
                "accessType",
                "accessType"
            );

            const description = getFieldValue(
                "description",
                "description"
            );

            const confirmCheckbox = document.getElementById(
                "confirmRequirements"
            );

            const confirmRequirements = confirmCheckbox
                ? confirmCheckbox.checked
                : false;

            // ----------------------------------
            // Validate custom Browse level
            // ----------------------------------

            let customLevel = null;

            if (selectedPackage.value === "browse-custom") {

                const customLevelInput = document.getElementById(
                    "customBrowseLevel"
                );

                customLevel = customLevelInput
                    ? Number(customLevelInput.value)
                    : NaN;

                if (
                    !Number.isInteger(customLevel) ||
                    customLevel < 4 ||
                    customLevel > 24
                ) {
                    showStatus(
                        "Please enter a Browse Page level between 4 and 24.",
                        true
                    );

                    if (customLevelInput) {
                        customLevelInput.focus();
                    }

                    return;
                }
            }

            // ----------------------------------
            // Check required information
            // ----------------------------------

            if (
                !resourceName ||
                !resourceUrl ||
                !resourceType ||
                !topic ||
                !accessType
            ) {
                showStatus(
                    "Please complete all required resource information.",
                    true
                );
                return;
            }

            if (!confirmRequirements) {
                showStatus(
                    "Please confirm the promotion requirements.",
                    true
                );
                return;
            }

            // ----------------------------------
            // Prepare information for backend
            // ----------------------------------

            const requestData = {
                resourceName: resourceName,
                resourceUrl: resourceUrl,
                resourceType: resourceType,
                topic: topic,
                accessType: accessType,
                description: description,
                promotionOption: selectedPackage.value,
                customLevel: customLevel,
                confirmRequirements: confirmRequirements
            };

            // ----------------------------------
            // Send request to PHP API
            // ----------------------------------

            isSubmitting = true;

            if (submitButton) {
                submitButton.disabled = true;
                submitButton.textContent = "Submitting...";
            }

            showStatus("Submitting your promotion request...", false);

try {
    // Get the existing session CSRF token.
    const tokenResponse = await fetch("/api/promoter/profile", {
        method: "GET",
        headers: {
            "Accept": "application/json"
        },
        credentials: "same-origin"
    });
// Reads the session token needed to protect the promotion request.
    const tokenResult = await tokenResponse.json();

    if (!tokenResponse.ok || !tokenResult.csrf_token) {
        throw new Error(
            tokenResult.message || "Could not verify your session. Please try again."
        );
    }

    // Submit the promotion request.
    const response = await fetch("/api/promoter/promotions", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Accept": "application/json",
            "X-CSRF-Token": tokenResult.csrf_token
        },
        credentials: "same-origin",
        body: JSON.stringify(requestData)
    });

    const result = await response.json();

    if (!response.ok) {
        throw new Error(
            result.message || "Your promotion request could not be submitted."
        );
    }

    let successMessage =
        result.message || "Your promotion request was submitted successfully.";

    if (result.promotionRequestId) {
        successMessage += " Request ID: " + result.promotionRequestId;
    }

    showStatus(successMessage, false);

} catch (error) {
    console.error("Promotion submission error:", error);

    showStatus(
        error.message || "Something went wrong. Please try again.",
        true
    );

} finally {
    isSubmitting = false;

    if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = "Submit Proposal";
    }
}
        });
    }

})();
