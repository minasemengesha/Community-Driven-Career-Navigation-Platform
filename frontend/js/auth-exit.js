(function () {
    "use strict";

    document.addEventListener("click", async function (event) {
        const exitLink = event.target.closest("[data-auth-exit]");

        if (!exitLink) {
            return;
        }

        event.preventDefault();

        if (exitLink.dataset.loggingOut === "true") {
            return;
        }

        exitLink.dataset.loggingOut = "true";

        try {
            const response = await fetch("/api/auth/logout", {
                method: "POST",
                credentials: "include",
                headers: {
                    "Accept": "application/json"
                }
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || "Logout failed.");
            }

            window.location.replace(exitLink.href);
        } catch (error) {
            exitLink.dataset.loggingOut = "false";
            alert(error.message || "Unable to log out. Please try again.");
        }
    });
})();
