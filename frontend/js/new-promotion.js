(function () {
    const menuToggle = document.getElementById("menuToggle");
    const menuClose = document.getElementById("menuClose");
    const menuBackdrop = document.getElementById("menuBackdrop");
    const siteMenu = document.getElementById("siteMenu");
    const form = document.getElementById("newPromotionForm");
    const planInputs = Array.from(document.querySelectorAll('input[name="promotionOption"]'));
    const selectedPlanName = document.getElementById("selectedPlanName");
    const selectedPlanPrice = document.getElementById("selectedPlanPrice");
    const selectedPlanDuration = document.getElementById("selectedPlanDuration");
    const formStatus = document.getElementById("promotionFormStatus");

    function setMenuOpen(isOpen) {
        siteMenu.classList.toggle("is-open", isOpen);
        menuBackdrop.classList.toggle("is-open", isOpen);
        siteMenu.setAttribute("aria-hidden", String(!isOpen));
        menuToggle.setAttribute("aria-expanded", String(isOpen));
        menuToggle.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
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
            if (event.key === "Escape" && menuToggle.getAttribute("aria-expanded") === "true") {
                setMenuOpen(false);
            }
        });
    }

    function updateSelectedPlan(input) {
        planInputs.forEach(function (planInput) {
            planInput.closest(".plan-card").classList.toggle("is-selected", planInput === input);
        });

        selectedPlanName.textContent = input.dataset.name;
        selectedPlanPrice.textContent = input.dataset.price + " ETB";
        selectedPlanDuration.textContent = input.dataset.duration;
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

    form.addEventListener("submit", function (event) {
        event.preventDefault();
        formStatus.textContent = "Preview only: this request was not sent. Promotion request submission must be connected to the account and review system.";
    });
})();
