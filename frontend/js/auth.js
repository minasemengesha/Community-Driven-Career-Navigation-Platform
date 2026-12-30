// This file contains shared functions for checking user login sessions.
(function (window) {
    "use strict";
// These variables help store the current session and avoid repeated requests.
    let sessionPromise = null;
    let cachedSession = null;
// Gets the current login session from the backend.
    async function getSession(forceRefresh = false) {
       // Uses the saved session when it is already available.
        if (!forceRefresh && cachedSession) {
            return cachedSession;
        }
// Reuses an ongoing session request instead of sending another one.
        if (!forceRefresh && sessionPromise) {
            return sessionPromise;
        }

        sessionPromise = (async function () {
            try {
                // Sends a request to the backend to check the user's session.
                const response = await fetch("/api/auth/session", {
                    method: "GET",
                    headers: {
                        "Accept": "application/json"
                    },
                    credentials: "same-origin"
                });
// Checks whether the server returned a successful response.
                if (!response.ok) {
                    throw new Error("Unable to check your login session.");
                }
// Converts the server response into JavaScript data.
                const session = await response.json();

                if (!session || session.success !== true) {
                    throw new Error("The session response is invalid.");
                }
// Saves the session information for later use.
                cachedSession = session;
                return session;
// Clears the saved session if something goes wrong.
            } catch (error) {
                cachedSession = null;
                throw error;
// Resets the request variable after the session check finishes.
            } finally {
                sessionPromise = null;
            }
        })();

        return sessionPromise;
    }
// Checks whether the current visitor is logged in.
    async function isAuthenticated() {
        const session = await getSession();
        return session.authenticated === true;
    }
// Returns the current user's information if they are logged in.
    async function getCurrentUser() {
        const session = await getSession();

        return session.authenticated === true
            ? session.user
            : null;
    }
// Checks whether the user has an active login session.
    async function requireAuth() {
        const session = await getSession();

        if (session.authenticated !== true) {
            return false;
        }

        return true;
    }
// Clears saved session information so it can be checked again.
    function clearSessionCache() {
        cachedSession = null;
        sessionPromise = null;
    }
// Makes these authentication functions available to other JavaScript files.
    window.RightGuideAuth = Object.assign(
        window.RightGuideAuth || {},
        {
            getSession,
            isAuthenticated,
            getCurrentUser,
            requireAuth,
            clearSessionCache
        }
    );

})(window);