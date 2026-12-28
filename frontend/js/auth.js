(function (window) {
    "use strict";

    let sessionPromise = null;
    let cachedSession = null;

    async function getSession(forceRefresh = false) {
        if (!forceRefresh && cachedSession) {
            return cachedSession;
        }

        if (!forceRefresh && sessionPromise) {
            return sessionPromise;
        }

        sessionPromise = (async function () {
            try {
                const response = await fetch("/api/auth/session", {
                    method: "GET",
                    headers: {
                        "Accept": "application/json"
                    },
                    credentials: "same-origin"
                });

                if (!response.ok) {
                    throw new Error("Unable to check your login session.");
                }

                const session = await response.json();

                if (!session || session.success !== true) {
                    throw new Error("The session response is invalid.");
                }

                cachedSession = session;
                return session;

            } catch (error) {
                cachedSession = null;
                throw error;

            } finally {
                sessionPromise = null;
            }
        })();

        return sessionPromise;
    }

    async function isAuthenticated() {
        const session = await getSession();
        return session.authenticated === true;
    }

    async function getCurrentUser() {
        const session = await getSession();

        return session.authenticated === true
            ? session.user
            : null;
    }

    async function requireAuth() {
        const session = await getSession();

        if (session.authenticated !== true) {
            return false;
        }

        return true;
    }

    function clearSessionCache() {
        cachedSession = null;
        sessionPromise = null;
    }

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