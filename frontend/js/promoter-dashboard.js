(function () {
    const menuToggle = document.getElementById("menuToggle");
    const menuClose = document.getElementById("menuClose");
    const menuBackdrop = document.getElementById("menuBackdrop");
    const siteMenu = document.getElementById("siteMenu");
    const profileMenuToggle = document.getElementById("profileMenuToggle");
    const profileOptions = document.getElementById("profileOptions");
    const dashboardDate = document.getElementById("dashboardDate");
    const dashboardGreeting = document.getElementById("dashboardGreeting");
    const filterButtons = Array.from(document.querySelectorAll("[data-filter]"));
    const promotionCards = Array.from(document.querySelectorAll(".promotion-card[data-status]"));
    const emptyFilterState = document.getElementById("emptyFilterState");
    const notificationStatus = document.getElementById("notificationStatus");

    if (dashboardDate) {
        dashboardDate.textContent = new Intl.DateTimeFormat("en", {
            weekday: "long",
            month: "long",
            day: "numeric",
            year: "numeric"
        }).format(new Date());
    }

    if (dashboardGreeting) {
        const hour = new Date().getHours();
        const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
        dashboardGreeting.textContent = greeting + ", promoter";
    }

    function setProfileOptionsOpen(isOpen) {
        profileOptions.hidden = !isOpen;
        profileMenuToggle.setAttribute("aria-expanded", String(isOpen));
        profileMenuToggle.setAttribute("aria-label", isOpen ? "Close profile options" : "Open profile options");
    }

    profileMenuToggle.addEventListener("click", function () {
        setProfileOptionsOpen(profileMenuToggle.getAttribute("aria-expanded") !== "true");
    });

    profileOptions.querySelectorAll("a").forEach(function (link) {
        link.addEventListener("click", function () {
            setProfileOptionsOpen(false);
        });
    });

    document.addEventListener("click", function (event) {
        if (profileMenuToggle.getAttribute("aria-expanded") !== "true") return;
        if (!profileOptions.contains(event.target) && !profileMenuToggle.contains(event.target)) {
            setProfileOptionsOpen(false);
        }
    });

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
            setProfileOptionsOpen(false);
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
            if (event.key !== "Escape") return;

            if (profileMenuToggle.getAttribute("aria-expanded") === "true") {
                setProfileOptionsOpen(false);
                profileMenuToggle.focus();
            } else if (menuToggle.getAttribute("aria-expanded") === "true") {
                setMenuOpen(false);
            }
        });
    }
// Shows only the promotion cards that match the selected filter.
    function applyFilter(filter) {
        let visibleCount = 0;

        promotionCards.forEach(function (card) {
            const showCard = filter === "all" || card.dataset.status === filter;
            card.hidden = !showCard;
            if (showCard) visibleCount += 1;
        });

        filterButtons.forEach(function (button) {
            const isSelected = button.dataset.filter === filter;
            button.classList.toggle("is-selected", isSelected);
            button.setAttribute("aria-pressed", String(isSelected));
        });

        emptyFilterState.hidden = visibleCount > 0;
    }

    filterButtons.forEach(function (button) {
        button.addEventListener("click", function () {
            applyFilter(button.dataset.filter);
        });
    });

    document.querySelectorAll("[data-dismiss-notification]").forEach(function (button) {
        button.addEventListener("click", function () {
            const notification = button.closest(".notification-item");
            if (notification) notification.remove();
            notificationStatus.textContent = "Notification dismissed. Any required payment action remains on your dashboard.";
        });
    });
})();

/* =========================================
   MOBILE HAMBURGER MENU
========================================= */

(() => {
    "use strict";

    const menuToggle = document.getElementById("menuToggle");
    const menuClose = document.getElementById("menuClose");
    const menuBackdrop = document.getElementById("menuBackdrop");
    const siteMenu = document.getElementById("siteMenu");

    if (!menuToggle || !menuClose || !menuBackdrop || !siteMenu) {
        return;
    }

    function openMenu() {
        siteMenu.classList.add("is-open");
        menuBackdrop.classList.add("is-visible");

        menuToggle.setAttribute("aria-expanded", "true");
        menuToggle.setAttribute("aria-label", "Close menu");
        siteMenu.setAttribute("aria-hidden", "false");

        document.body.style.overflow = "hidden";

        menuClose.focus();
    }

    function closeMenu() {
        siteMenu.classList.remove("is-open");
        menuBackdrop.classList.remove("is-visible");

        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.setAttribute("aria-label", "Open menu");
        siteMenu.setAttribute("aria-hidden", "true");

        document.body.style.overflow = "";

        menuToggle.focus();
    }

    menuToggle.addEventListener("click", () => {
        const isOpen =
            menuToggle.getAttribute("aria-expanded") === "true";

        if (isOpen) {
            closeMenu();
        } else {
            openMenu();
        }
    });

    menuClose.addEventListener("click", closeMenu);

    menuBackdrop.addEventListener("click", closeMenu);

    siteMenu.querySelectorAll(".drawer-link").forEach(link => {
        link.addEventListener("click", () => {
            siteMenu.classList.remove("is-open");
            menuBackdrop.classList.remove("is-visible");

            menuToggle.setAttribute("aria-expanded", "false");
            menuToggle.setAttribute("aria-label", "Open menu");
            siteMenu.setAttribute("aria-hidden", "true");

            document.body.style.overflow = "";
        });
    });

    document.addEventListener("keydown", event => {
        if (
            event.key === "Escape" &&
            menuToggle.getAttribute("aria-expanded") === "true"
        ) {
            closeMenu();
        }
    });

})();