
(function () {
    "use strict";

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
    const customLevelInput = document.getElementById("customBrowseLevel");

    // Mobile menu
    function setMenuOpen(isOpen) {
        if (!siteMenu || !menuBackdrop || !menuToggle || !menuClose) return;

        siteMenu.classList.toggle("is-open", isOpen);
        menuBackdrop.classList.toggle("is-open", isOpen);
        siteMenu.setAttribute("aria-hidden", String(!isOpen));
        menuToggle.setAttribute("aria-expanded", String(isOpen));
        menuToggle.setAttribute(
            "aria-label",
            isOpen ? "Close menu" : "Open menu"
        );
        document.body.classList.toggle("menu-open", isOpen);

        if (isOpen) menuClose.focus();
        else menuToggle.focus();
    }

    if (menuToggle && menuClose && menuBackdrop && siteMenu) {
        menuToggle.addEventListener("click", function () {
            setMenuOpen(menuToggle.getAttribute("aria-expanded") !== "true");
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

    // Update selected package summary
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
            selectedPlanName.textContent =
                input.dataset.name || input.value;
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
            if (input.checked) updateSelectedPlan(input);
        });
    });

    const initialPlan = planInputs.find(function (input) {
        return input.checked;
    });

    if (initialPlan) updateSelectedPlan(initialPlan);

    // Display backend messages
    function showStatus(message, isError) {
        const color = isError ? "#dc2626" : "#15803d";

        [formStatus, modalStatus].forEach(function (element) {
            if (!element) return;

            element.textContent = message;
            element.style.color = color;
            element.setAttribute("role", "status");
            element.setAttribute("aria-live", "polite");
        });
    }

    // Submit a real promotion request
    if (form) {
        form.addEventListener("submit", async function (event) {
            event.preventDefault();

            const selectedPlan = document.querySelector(
                'input[name="promotionOption"]:checked'
            );

            if (!selectedPlan) {
                showStatus("Please select a promotion package.", true);
                return;
            }

            if (selectedPlan.value === "browse-custom") {
                const level = Number(customLevelInput?.value);

                if (
                    !Number.isInteger(level) ||
                    level < 4 ||
                    level > 24
                ) {
                    showStatus(
                        "Please enter a Browse Page level between 4 and 24.",
                        true
                    );
                    customLevelInput?.focus();
                    return;
                }
            }

            const formData = new FormData(form);

            const requestData = {
                resourceName: formData.get("resourceName"),
                resourceUrl: formData.get("resourceUrl"),
                resourceType: formData.get("resourceType"),
                topic: formData.get("topic"),
                accessType: formData.get("accessType"),
                description: formData.get("description") || "",
                confirmRequirements:
                    formData.get("confirmRequirements") === "on",
                promotionOption: selectedPlan.value,
                customBrowseLevel: customLevelInput
                    ? customLevelInput.value
                    : ""
            };

            const originalButtonText = submitButton
                ? submitButton.textContent
                : "";

            if (submitButton) {
                submitButton.disabled = true;
                submitButton.textContent = "Submitting...";
            }

            showStatus("Submitting your promotion request...", false);

            try {
                const response = await fetch("/api/promotions", {
                    method: "POST",
                    credentials: "same-origin",
                    headers: {
                        "Content-Type": "application/json",
                        "Accept": "application/json"
                    },
                    body: JSON.stringify(requestData)
                });

                let result;

                try {
                    result = await response.json();
                } catch (error) {
                    throw new Error(
                        "The server returned an invalid response."
                    );
                }

                if (!response.ok || !result.success) {
                    throw new Error(
                        result.message ||
                        "Your promotion request could not be submitted."
                    );
                }

                showStatus(
                    result.message ||
                    "Your promotion request was submitted successfully.",
                    false
                );

                if (submitButton) {
                    submitButton.textContent = "Request submitted";
                }

            } catch (error) {
                showStatus(
                    error.message ||
                    "Unable to connect to the server. Please try again.",
                    true
                );

                if (submitButton) {
                    submitButton.disabled = false;
                    submitButton.textContent = originalButtonText;
                }
            }
        });
    }
})();
