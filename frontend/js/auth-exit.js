// This file handles the logout process for users.
(function () {
    "use strict";
// Listens for clicks on logout links across the page.
    document.addEventListener("click", async function (event) {
        // Finds the logout link that was clicked.
        const exitLink = event.target.closest("[data-auth-exit]");
// Stops here if the clicked element is not a logout link.
        if (!exitLink) {
            return;
        }
// Prevents the browser from following the logout link immediately.
        event.preventDefault();
// Prevents the logout request from being sent more than once.
        if (exitLink.dataset.loggingOut === "true") {
            return;
        }
// Marks the logout process as started.
        exitLink.dataset.loggingOut = "true";

        try {
            // Sends a request to the backend to end the user's session.
            const response = await fetch("/api/auth/logout", {
                method: "POST",
                credentials: "include",
                headers: {
                    "Accept": "application/json"
                }
            });
// Reads the result returned by the backend.
            const result = await response.json();
// Checks whether the logout request was successful.
if (!response.ok || !result.success) {
    throw new Error(result.message || "Logout failed.");
}
// Clears the saved session information from the browser.
window.RightGuideAuth?.clearSessionCache?.();
// Redirects the user after logging out successfully.
window.location.replace(exitLink.href);
// Shows an error message if the logout process fails.
        } catch (error) {
            exitLink.dataset.loggingOut = "false";
            alert(error.message || "Unable to log out. Please try again.");
        }
    });
})();
