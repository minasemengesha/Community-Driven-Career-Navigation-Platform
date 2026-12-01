(function () {
    const menuToggle = document.getElementById("menuToggle");
    const menuClose = document.getElementById("menuClose");
    const menuBackdrop = document.getElementById("menuBackdrop");
    const siteMenu = document.getElementById("siteMenu");
    const resourceGrid = document.getElementById("recommendationGrid");
    const languageFilter = document.getElementById("languageFilter");
    const resourceSearch = document.getElementById("resourceSearch");
    const emptyState = document.getElementById("emptyState");
    const demoNote = document.getElementById("demoNote");
    const resourceTypeInputs = Array.from(document.querySelectorAll('input[name="resource-kind"]'));
    const recommendationForm = document.getElementById("recommendationForm");
    const recommendationStatus = document.getElementById("recommendationStatus");
    const recommendHeading = document.getElementById("recommendHeading");
    const recommendSubmit = document.getElementById("recommendSubmit");
    const recommendationAuthDialog = document.getElementById("recommendationAuthDialog");
    const recommendationAuthClose = document.getElementById("recommendationAuthClose");
    const pendingRecommendationSummary = document.getElementById("pendingRecommendationSummary");
    const continueRecommendationAsGuest = document.getElementById("continueRecommendationAsGuest");
    const languageTitleForm = document.getElementById("languageTitleForm");
    const languageTitleStatus = document.getElementById("languageTitleStatus");
    const languageSuggestionList = document.getElementById("languageSuggestionList");
    const voteDialog = document.getElementById("voteDialog");
    const voteDialogClose = document.getElementById("voteDialogClose");
    const pendingVoteResource = document.getElementById("pendingVoteResource");
    const voteStatus = document.getElementById("voteStatus");
    const continueAsGuest = document.getElementById("continueAsGuest");
    const languageNames = {
        javascript: "JavaScript",
        python: "Python",
        java: "Java",
        html: "HTML & CSS",
        php: "PHP",
        sql: "SQL"
    };

    const resources = [
        {
            id: "javascript-mdn-guide",
            language: "javascript",
            kind: "website",
            title: "MDN JavaScript Guide",
            url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide",
            description: "A detailed guide to JavaScript values, control flow, functions, objects, classes, and modules.",
            content: "Use it as a dependable reference while building browser or server-side projects.",
            cost: "Free",
            certificate: "No certificate",
            votes: 1284
        },
        {
            id: "javascript-freecodecamp",
            language: "javascript",
            kind: "website",
            title: "freeCodeCamp: JavaScript Algorithms and Data Structures",
            url: "https://www.freecodecamp.org/learn/javascript-algorithms-and-data-structures-v8/",
            description: "Interactive lessons and projects covering JavaScript fundamentals, data structures, and algorithms.",
            content: "Self-paced practice culminates in certification projects.",
            cost: "Free",
            certificate: "Certificate available",
            votes: 914
        },
        {
            id: "javascript-net-ninja",
            language: "javascript",
            kind: "youtube",
            title: "The Net Ninja — JavaScript",
            url: "https://www.youtube.com/@NetNinja",
            description: "A tutorial channel with focused JavaScript series for learners building their web development basics.",
            content: "Video lessons cover core syntax, DOM interactions, and practical frontend projects.",
            cost: "Free to watch",
            certificate: "No certificate",
            votes: 584
        },
        {
            id: "python-docs-tutorial",
            language: "python",
            kind: "website",
            title: "The Python Tutorial",
            url: "https://docs.python.org/3/tutorial/",
            description: "The official Python tutorial introduces the language through examples and concise explanations.",
            content: "Covers core syntax, data structures, modules, errors, classes, and the standard library.",
            cost: "Free",
            certificate: "No certificate",
            votes: 1106
        },
        {
            id: "python-freecodecamp",
            language: "python",
            kind: "website",
            title: "freeCodeCamp: Scientific Computing with Python",
            url: "https://www.freecodecamp.org/learn/scientific-computing-with-python/",
            description: "Hands-on Python lessons for programming fundamentals, scripting, and scientific computing.",
            content: "Includes practice projects and a completion certification path.",
            cost: "Free",
            certificate: "Certificate available",
            votes: 832
        },
        {
            id: "python-corey-schafer",
            language: "python",
            kind: "youtube",
            title: "Corey Schafer",
            url: "https://www.youtube.com/@coreyms",
            description: "Carefully paced Python tutorials that explain core language features and common tools.",
            content: "Video series include Python fundamentals, object-oriented programming, and practical libraries.",
            cost: "Free to watch",
            certificate: "No certificate",
            votes: 492
        },
        {
            id: "java-dev-guide",
            language: "java",
            kind: "website",
            title: "dev.java: Learn Java",
            url: "https://dev.java/learn/",
            description: "The official Java learning hub provides guided introductions to the language and its platform.",
            content: "Explore language basics, object-oriented programming, and modern Java features.",
            cost: "Free",
            certificate: "No certificate",
            votes: 842
        },
        {
            id: "java-coursera",
            language: "java",
            kind: "website",
            title: "Coursera: Java Programming and Software Engineering Fundamentals",
            url: "https://www.coursera.org/specializations/java-programming",
            description: "A structured Java specialization from Duke University, designed around programming exercises.",
            content: "Audit availability and certificate options depend on the provider's current enrollment terms.",
            cost: "Free audit; paid certificate",
            certificate: "Available with paid enrollment",
            votes: 625
        },
        {
            id: "java-amigoscode",
            language: "java",
            kind: "youtube",
            title: "Amigoscode",
            url: "https://www.youtube.com/@amigoscode",
            description: "Java and Spring tutorials aimed at learners who want to build practical backend applications.",
            content: "Follow project walkthroughs covering Java, APIs, databases, and server-side development.",
            cost: "Free to watch",
            certificate: "No certificate",
            votes: 381
        },
        {
            id: "html-mdn-learn",
            language: "html",
            kind: "website",
            title: "MDN: Learn web development",
            url: "https://developer.mozilla.org/en-US/docs/Learn_web_development",
            description: "A guided path for learning HTML structure, CSS styling, and essential browser skills.",
            content: "Includes practical articles, examples, and exercises for building accessible web pages.",
            cost: "Free",
            certificate: "No certificate",
            votes: 729
        },
        {
            id: "html-freecodecamp",
            language: "html",
            kind: "website",
            title: "freeCodeCamp: Responsive Web Design",
            url: "https://www.freecodecamp.org/learn/2022/responsive-web-design/",
            description: "Project-based lessons in semantic HTML, CSS, responsive layouts, and accessibility basics.",
            content: "Complete the required projects to earn the free certification.",
            cost: "Free",
            certificate: "Certificate available",
            votes: 648
        },
        {
            id: "html-kevin-powell",
            language: "html",
            kind: "youtube",
            title: "Kevin Powell",
            url: "https://www.youtube.com/@KevinPowell",
            description: "A CSS-focused channel that helps learners understand responsive layouts and modern styling techniques.",
            content: "Short lessons and project builds cover practical CSS patterns and accessible interfaces.",
            cost: "Free to watch",
            certificate: "No certificate",
            votes: 712
        },
        {
            id: "php-manual",
            language: "php",
            kind: "website",
            title: "PHP Manual",
            url: "https://www.php.net/manual/en/",
            description: "The official PHP manual documents the language, built-in functions, and runtime features.",
            content: "Useful as a reference for syntax, types, security considerations, and standard libraries.",
            cost: "Free",
            certificate: "No certificate",
            votes: 516
        },
        {
            id: "php-w3schools",
            language: "php",
            kind: "website",
            title: "W3Schools: PHP Tutorial",
            url: "https://www.w3schools.com/php/",
            description: "A beginner-oriented PHP tutorial with short explanations and browser-based examples.",
            content: "Covers variables, forms, arrays, database basics, and practical server-side patterns.",
            cost: "Free lessons; paid exam option",
            certificate: "Available through paid exam",
            votes: 407
        },
        {
            id: "php-codecourse",
            language: "php",
            kind: "youtube",
            title: "Codecourse",
            url: "https://www.youtube.com/@codecourse",
            description: "A developer channel with PHP lessons focused on building web applications and backend features.",
            content: "Browse tutorials on PHP fundamentals, application patterns, and common web development tools.",
            cost: "Free videos; some paid courses",
            certificate: "No certificate",
            votes: 294
        },
        {
            id: "sql-sqlbolt",
            language: "sql",
            kind: "website",
            title: "SQLBolt",
            url: "https://sqlbolt.com/",
            description: "Short interactive lessons introduce SQL through queries you can run as you learn.",
            content: "Practice selecting, filtering, joining, and modifying relational data.",
            cost: "Free",
            certificate: "No certificate",
            votes: 463
        },
        {
            id: "sql-freecodecamp",
            language: "sql",
            kind: "website",
            title: "freeCodeCamp: Relational Database",
            url: "https://www.freecodecamp.org/learn/relational-database/",
            description: "A practical curriculum focused on PostgreSQL, the command line, and relational data concepts.",
            content: "Build database projects and complete the certification requirements at your own pace.",
            cost: "Free",
            certificate: "Certificate available",
            votes: 352
        },
        {
            id: "sql-alex-analyst",
            language: "sql",
            kind: "youtube",
            title: "Alex The Analyst",
            url: "https://www.youtube.com/@AlexTheAnalyst",
            description: "A data analytics channel that introduces SQL as a practical tool for working with datasets.",
            content: "Lessons include SQL queries, portfolio projects, and other data analyst skills.",
            cost: "Free to watch",
            certificate: "No certificate",
            votes: 326
        }
    ];

    window.RightGuideResources = resources;
    const languageSuggestions = [
        { id: "language-rust", title: "Rust", votes: 34 },
        { id: "language-go", title: "Go", votes: 28 },
        { id: "language-typescript", title: "TypeScript", votes: 19 }
    ];
    let languageSuggestionVoteState = { counts: {}, voted: [] };
    let languageSuggestionStorageAvailable = true;
    let storageAvailable = true;
    let pendingResourceId = null;
    let pendingRecommendation = null;
    let guestToken = null;
    let voteState = { counts: {}, voters: {} };

    function normalizeLanguageTitle(value) {
        return value.trim().replace(/\s+/g, " ").toLowerCase();
    }

    function readLanguageSuggestionVoteState() {
        try {
            const raw = localStorage.getItem("rightguide-language-suggestion-votes");
            if (!raw) return { counts: {}, voted: [] };
            const parsed = JSON.parse(raw);
            if (!parsed || typeof parsed !== "object" || !parsed.counts ||
                typeof parsed.counts !== "object" || !Array.isArray(parsed.voted)) {
                throw new Error("Saved language votes have an invalid format.");
            }
            return parsed;
        } catch (error) {
            languageSuggestionStorageAvailable = false;
            languageTitleStatus.textContent = "Saved language votes could not be read. Voting is disabled in this browser.";
            languageTitleStatus.className = "form-status is-error";
            return { counts: {}, voted: [] };
        }
    }

    function createLanguageSuggestionCard(suggestion) {
        const card = document.createElement("article");
        card.className = "recommendation-card";
        card.dataset.languageSuggestionId = suggestion.id;

        const header = document.createElement("div");
        header.className = "resource-card-top";
        header.appendChild(createTextElement("h3", "", suggestion.title));
        header.appendChild(createTextElement("span", "resource-kind-badge", "Unpublished"));
        card.appendChild(header);
        card.appendChild(createTextElement("p", "resource-language", "Community suggestion · awaiting review"));

        const footer = document.createElement("div");
        footer.className = "resource-card-footer";
        const count = document.createElement("span");
        count.className = "vote-count";
        const countValue = document.createElement("strong");
        const storedVotes = Number(languageSuggestionVoteState.counts[suggestion.id]);
        const addedVotes = Number.isFinite(storedVotes) && storedVotes > 0 ? storedVotes : 0;
        countValue.textContent = (suggestion.votes + addedVotes).toLocaleString();
        count.appendChild(countValue);
        count.appendChild(document.createTextNode(" votes"));
        footer.appendChild(count);

        const voted = languageSuggestionVoteState.voted.indexOf(suggestion.id) !== -1;
        const voteButton = document.createElement("button");
        voteButton.className = "vote-button";
        voteButton.type = "button";
        voteButton.dataset.languageVote = suggestion.id;
        voteButton.disabled = voted || !languageSuggestionStorageAvailable;
        voteButton.setAttribute("aria-pressed", String(voted));
        voteButton.textContent = voted ? "✓ Voted" : languageSuggestionStorageAvailable ? "↑ Vote" : "Unavailable";
        footer.appendChild(voteButton);
        card.appendChild(footer);
        return card;
    }

    function renderLanguageSuggestions() {
        if (!languageSuggestionList) return;
        languageSuggestionList.replaceChildren();
        languageSuggestions.forEach(function (suggestion) {
            languageSuggestionList.appendChild(createLanguageSuggestionCard(suggestion));
        });
    }

    function showStorageError(message) {
        storageAvailable = false;
        demoNote.textContent = message;
        voteStatus.textContent = message;
        voteStatus.classList.add("is-error");
    }

    function readVoteState() {
        try {
            const raw = localStorage.getItem("rightguide-resource-vote-state");
            if (!raw) return { counts: {}, voters: {} };
            const parsed = JSON.parse(raw);
            if (!parsed || typeof parsed !== "object" || !parsed.counts || !parsed.voters ||
                typeof parsed.counts !== "object" || typeof parsed.voters !== "object") {
                throw new Error("Saved vote state has an invalid format.");
            }
            return parsed;
        } catch (error) {
            showStorageError("Saved demo voting data could not be read. Voting is disabled in this browser.");
            return { counts: {}, voters: {} };
        }
    }

    function readGuestToken() {
        try {
            const storedToken = localStorage.getItem("rightguide-guest-token");
            return storedToken && storedToken.length <= 128 ? storedToken : null;
        } catch (error) {
            showStorageError("This browser cannot store a guest ID, so voting is disabled.");
            return null;
        }
    }

    function createGuestToken() {
        try {
            if (guestToken) return guestToken;
            const existing = readGuestToken();
            if (existing) {
                guestToken = existing;
                return guestToken;
            }
            if (!window.crypto || typeof window.crypto.getRandomValues !== "function") {
                showStorageError("A secure guest ID cannot be created in this browser, so voting is disabled.");
                return null;
            }
            const bytes = new Uint8Array(16);
            window.crypto.getRandomValues(bytes);
            guestToken = Array.from(bytes, function (byte) {
                return byte.toString(16).padStart(2, "0");
            }).join("");
            localStorage.setItem("rightguide-guest-token", guestToken);
            return guestToken;
        } catch (error) {
            showStorageError("This browser could not save a guest ID, so voting is disabled.");
            return null;
        }
    }

    function selectedResourceKind() {
        const selected = resourceTypeInputs.find(function (input) { return input.checked; });
        return selected ? selected.value : "youtube";
    }

    function currentVoterKey() {
        const token = guestToken || readGuestToken();
        return token ? "guest:" + token : null;
    }

    function hasVoted(resourceId, voterKey) {
        return Boolean(voterKey && Array.isArray(voteState.voters[voterKey]) &&
            voteState.voters[voterKey].indexOf(resourceId) !== -1);
    }

    function getVoteCount(resource) {
        const extraVotes = Number(voteState.counts[resource.id]);
        return resource.votes + (Number.isFinite(extraVotes) && extraVotes > 0 ? extraVotes : 0);
    }

    function createTextElement(tagName, className, text) {
        const element = document.createElement(tagName);
        element.className = className;
        element.textContent = text;
        return element;
    }

    function createResourceCard(resource, voterKey) {
        const card = document.createElement("article");
        card.className = "recommendation-card";
        card.dataset.resourceId = resource.id;
        card.tabIndex = -1;

        const header = document.createElement("div");
        header.className = "resource-card-top";
        header.appendChild(createTextElement("h3", "", resource.title));
        header.appendChild(createTextElement(
            "span",
            "resource-kind-badge",
            resource.kind === "youtube" ? "YouTube channel" : "Website"
        ));
        card.appendChild(header);
        card.appendChild(createTextElement("p", "resource-language", languageNames[resource.language]));
        const details = document.createElement("div");
        details.className = "resource-card-details";
        details.hidden = true;
        details.appendChild(createTextElement("p", "resource-card-description", resource.description));
        details.appendChild(createTextElement("p", "resource-card-content", resource.content));
        card.appendChild(details);
        const detailsButton = document.createElement("button");
        detailsButton.className = "resource-details-button";
        detailsButton.type = "button";
        detailsButton.setAttribute("aria-expanded", "false");
        detailsButton.textContent = "Details";
        detailsButton.addEventListener("click", function () {
            const isExpanded = detailsButton.getAttribute("aria-expanded") === "true";
            detailsButton.setAttribute("aria-expanded", String(!isExpanded));
            detailsButton.textContent = isExpanded ? "Details" : "Hide Details";
            details.hidden = isExpanded;
        });
        card.appendChild(detailsButton);

        const facts = document.createElement("div");
        facts.className = "resource-facts";
        [
            {
                label: "Cost: " + resource.cost,
                className: resource.cost.toLowerCase().indexOf("paid") === -1
                    ? "resource-fact resource-fact--free"
                    : "resource-fact resource-fact--paid"
            },
            {
                label: resource.certificate,
                className: "resource-fact resource-fact--certificate"
            }
        ].forEach(function (fact) {
            facts.appendChild(createTextElement("span", fact.className, fact.label));
        });
        card.appendChild(facts);

        const visitLink = document.createElement("a");
        visitLink.className = "resource-visit";
        visitLink.href = resource.url;
        visitLink.target = "_blank";
        visitLink.rel = "noopener noreferrer";
        visitLink.textContent = "Visit resource →";
        card.appendChild(visitLink);

        const footer = document.createElement("div");
        footer.className = "resource-card-footer";
        const count = document.createElement("span");
        count.className = "vote-count";
        const countValue = document.createElement("strong");
        countValue.textContent = getVoteCount(resource).toLocaleString();
        count.appendChild(countValue);
        count.appendChild(document.createTextNode(" votes"));
        footer.appendChild(count);

        const voted = hasVoted(resource.id, voterKey);
        const voteButton = document.createElement("button");
        voteButton.className = "vote-button";
        voteButton.type = "button";
        voteButton.dataset.voteResource = resource.id;
        voteButton.disabled = voted || !storageAvailable;
        voteButton.setAttribute("aria-pressed", String(voted));
        voteButton.textContent = voted ? "✓ Voted" : storageAvailable ? "↑ Vote" : "Unavailable";
        footer.appendChild(voteButton);
        card.appendChild(footer);
        return card;
    }

    function renderRecommendations() {
        const kind = selectedResourceKind();
        const language = languageFilter.value;
        const query = resourceSearch.value.trim().toLowerCase();
        const voterKey = currentVoterKey();
        const visibleResources = resources
            .filter(function (resource) {
                const matchesKind = resource.kind === kind;
                const matchesLanguage = language === "all" || resource.language === language;
                const searchText = (resource.title + " " + resource.description + " " +
                    resource.content + " " + languageNames[resource.language]).toLowerCase();
                return matchesKind && matchesLanguage && searchText.indexOf(query) !== -1;
            })
            .sort(function (first, second) {
                return getVoteCount(second) - getVoteCount(first);
            });

        resourceGrid.replaceChildren();
        visibleResources.forEach(function (resource) {
            resourceGrid.appendChild(createResourceCard(resource, voterKey));
        });
        emptyState.hidden = visibleResources.length > 0;
    }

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
        menuClose.addEventListener("click", function () { setMenuOpen(false); });
        menuBackdrop.addEventListener("click", function () { setMenuOpen(false); });
        siteMenu.querySelectorAll("a").forEach(function (link) {
            link.addEventListener("click", function () { setMenuOpen(false); });
        });
        document.addEventListener("keydown", function (event) {
            if (event.key === "Escape" && menuToggle.getAttribute("aria-expanded") === "true") {
                setMenuOpen(false);
            }
        });
    }

    resourceTypeInputs.forEach(function (input) {
        input.addEventListener("change", function () {
            saveResourceKind(input.value);
            if (resourceGrid) renderRecommendations();
            if (recommendationForm) updateRecommendationFormLabels();
        });
    });
    if (languageFilter) languageFilter.addEventListener("change", renderRecommendations);
    if (resourceSearch) resourceSearch.addEventListener("input", renderRecommendations);

    function updateRecommendationFormLabels() {
        if (!recommendHeading || !recommendSubmit) return;
        const isChannel = selectedResourceKind() === "youtube";
        recommendHeading.textContent = isChannel ? "Recommend a New Channel" : "Recommend a New Website";
        recommendSubmit.textContent = isChannel
            ? "Check and recommend channel"
            : "Check and recommend website";
        const resourceName = document.getElementById("resourceName");
        if (resourceName) {
            resourceName.placeholder = isChannel ? "e.g. Corey Schafer" : "e.g. MDN Web Docs";
        }
    }

    function saveResourceKind(kind) {
        try {
            localStorage.setItem("rightguide-preferred-resource-kind", kind);
        } catch (error) {
            if (demoNote) {
                demoNote.textContent = "Your choice is active for this visit, but this browser could not save it.";
            }
        }
    }

    function restoreResourceKind() {
        if (!resourceGrid) return;
        try {
            const savedKind = localStorage.getItem("rightguide-preferred-resource-kind");
            if (savedKind === "youtube" || savedKind === "website") {
                resourceTypeInputs.forEach(function (input) {
                    input.checked = input.value === savedKind;
                });
            }
        } catch (error) {
            if (demoNote) {
                demoNote.textContent = "Your browsing preference could not be loaded; choose a resource type to continue.";
            }
        }
    }

    function normalizeUrl(value) {
        const url = new URL(value);
        if (url.protocol !== "http:" && url.protocol !== "https:") {
            throw new Error("Enter a valid website address that begins with http:// or https://.");
        }
        const hostname = url.hostname.toLowerCase().replace(/^www\./, "");
        const pathname = url.pathname.replace(/\/+$/, "") || "/";
        return hostname + (url.port ? ":" + url.port : "") + pathname + url.search;
    }

    function findDuplicate(url) {
        return resources.find(function (resource) {
            try {
                return normalizeUrl(resource.url) === url;
            } catch (error) {
                return false;
            }
        });
    }

    function setFormStatus(message, className) {
        recommendationStatus.textContent = message;
        recommendationStatus.className = "form-status" + (className ? " " + className : "");
    }

    function showDuplicate(resource) {
        resourceTypeInputs.forEach(function (input) {
            input.checked = input.value === resource.kind;
        });
        updateRecommendationFormLabels();
        languageFilter.value = resource.language;
        resourceSearch.value = "";
        renderRecommendations();
        const card = resourceGrid.querySelector('[data-resource-id="' + resource.id + '"]');
        if (card) {
            card.classList.add("is-match");
            card.scrollIntoView({ behavior: "smooth", block: "center" });
            card.focus({ preventScroll: true });
        }
        setFormStatus(
            "This resource is already listed. We’ve brought it into the recommendations so you can vote for it.",
            "is-success"
        );
    }

    if (recommendationForm) recommendationForm.addEventListener("submit", function (event) {
        event.preventDefault();
        recommendationStatus.className = "form-status";

        let normalizedUrl;
        try {
            normalizedUrl = normalizeUrl(document.getElementById("resourceUrl").value.trim());
        } catch (error) {
            setFormStatus("Enter a valid http:// or https:// link.", "is-error");
            return;
        }

        const duplicate = findDuplicate(normalizedUrl);
        if (duplicate) {
            showDuplicate(duplicate);
            return;
        }

        const url = new URL(document.getElementById("resourceUrl").value.trim());
        const isYouTube = url.hostname.toLowerCase().replace(/^www\./, "") === "youtube.com" ||
            url.hostname.toLowerCase().endsWith(".youtube.com");
        if (selectedResourceKind() === "youtube" && !isYouTube) {
            setFormStatus("That link is not a YouTube channel. Choose Website or enter a YouTube channel URL.", "is-error");
            return;
        }
        if (selectedResourceKind() === "website" && isYouTube) {
            setFormStatus("That is a YouTube link. Choose YouTube channel to recommend it.", "is-error");
            return;
        }

        if (!recommendationAuthDialog) {
            setFormStatus("This preview cannot submit recommendations because the sign-in options are unavailable.", "is-error");
            return;
        }

        pendingRecommendation = {
            title: document.getElementById("resourceName").value.trim(),
            kind: selectedResourceKind(),
            language: languageNames[document.getElementById("recommendLanguage").value]
        };
        pendingRecommendationSummary.textContent =
            pendingRecommendation.title + " · " + pendingRecommendation.language;
        recommendationAuthDialog.showModal();
    });

    if (continueRecommendationAsGuest) continueRecommendationAsGuest.addEventListener("click", function () {
        if (!pendingRecommendation) return;
        const title = pendingRecommendation.title;
        pendingRecommendation = null;
        recommendationAuthDialog.close();
        setFormStatus(
            title + " is ready, but this preview is not connected to a submission service, so it was not sent.",
            "is-preview"
        );
    });

    if (recommendationAuthClose && recommendationAuthDialog) {
        recommendationAuthClose.addEventListener("click", function () {
            recommendationAuthDialog.close();
        });
        recommendationAuthDialog.addEventListener("click", function (event) {
            if (event.target === recommendationAuthDialog) recommendationAuthDialog.close();
        });
        recommendationAuthDialog.addEventListener("close", function () {
            pendingRecommendation = null;
        });
    }

    if (resourceGrid) resourceGrid.addEventListener("click", function (event) {
        const target = event.target;
        if (!(target instanceof Element)) return;
        const button = target.closest("[data-vote-resource]");
        if (!button || button.disabled) return;

        const resource = resources.find(function (item) {
            return item.id === button.dataset.voteResource;
        });
        if (!resource) return;
        const voterKey = currentVoterKey();
        if (hasVoted(resource.id, voterKey)) {
            renderRecommendations();
            return;
        }

        pendingResourceId = resource.id;
        pendingVoteResource.textContent = resource.title + " · " + languageNames[resource.language];
        voteStatus.textContent = "";
        voteStatus.className = "form-status";
        voteDialog.showModal();
    });

    if (continueAsGuest) continueAsGuest.addEventListener("click", function () {
        if (!pendingResourceId) return;
        if (!storageAvailable) {
            voteStatus.textContent = "Browser storage is unavailable, so we can’t safely record this demo vote.";
            voteStatus.className = "form-status is-error";
            return;
        }

        const token = createGuestToken();
        if (!token || !storageAvailable) return;
        const voterKey = "guest:" + token;
        const priorVotes = Array.isArray(voteState.voters[voterKey])
            ? voteState.voters[voterKey]
            : [];
        if (priorVotes.indexOf(pendingResourceId) !== -1) {
            voteStatus.textContent = "This browser has already voted for this resource.";
            voteStatus.className = "form-status is-error";
            renderRecommendations();
            return;
        }

        const nextState = {
            counts: Object.assign({}, voteState.counts),
            voters: Object.assign({}, voteState.voters)
        };
        nextState.counts[pendingResourceId] = (Number(nextState.counts[pendingResourceId]) || 0) + 1;
        nextState.voters[voterKey] = priorVotes.concat(pendingResourceId);
        try {
            localStorage.setItem("rightguide-resource-vote-state", JSON.stringify(nextState));
        } catch (error) {
            showStorageError("This browser could not save the vote. No vote was recorded.");
            renderRecommendations();
            return;
        }

        voteState = nextState;
        pendingResourceId = null;
        voteDialog.close();
        renderRecommendations();
        demoNote.textContent = "Your demo vote was saved in this browser. Production voting must be verified by the server.";
    });

    if (voteDialogClose && voteDialog) voteDialogClose.addEventListener("click", function () {
        pendingResourceId = null;
        voteDialog.close();
    });
    if (voteDialog) voteDialog.addEventListener("click", function (event) {
        if (event.target === voteDialog) {
            pendingResourceId = null;
            voteDialog.close();
        }
    });
    if (voteDialog) voteDialog.addEventListener("close", function () {
        pendingResourceId = null;
    });

    if (recommendationForm) recommendationForm.addEventListener("input", function () {
        if (recommendationStatus.textContent) {
            setFormStatus("", "");
        }
    });

    if (languageTitleForm) languageTitleForm.addEventListener("submit", function (event) {
        event.preventDefault();
        const titleInput = document.getElementById("languageTitle");
        const title = titleInput.value.trim().replace(/\s+/g, " ");
        const normalizedTitle = normalizeLanguageTitle(title);
        languageTitleStatus.className = "form-status";

        if (!normalizedTitle) {
            languageTitleStatus.textContent = "Enter a programming language title.";
            languageTitleStatus.classList.add("is-error");
            return;
        }

        const publishedTitle = Object.keys(languageNames)
            .map(function (language) { return languageNames[language]; })
            .find(function (language) {
                return normalizeLanguageTitle(language) === normalizedTitle;
            });
        if (publishedTitle) {
            languageTitleStatus.textContent = publishedTitle + " is already published. It cannot be added again.";
            languageTitleStatus.classList.add("is-error");
            return;
        }

        const existingSuggestion = languageSuggestions.find(function (suggestion) {
            return normalizeLanguageTitle(suggestion.title) === normalizedTitle;
        });
        if (existingSuggestion) {
            languageTitleStatus.textContent = title + " is already suggested. Vote for the existing unpublished title below.";
            languageTitleStatus.classList.add("is-preview");
            const existingCard = Array.from(languageSuggestionList.children).find(function (card) {
                return card.dataset.languageSuggestionId === existingSuggestion.id;
            });
            if (existingCard) {
                existingCard.scrollIntoView({ behavior: "smooth", block: "center" });
                const voteButton = existingCard.querySelector("[data-language-vote]");
                if (voteButton && !voteButton.disabled) voteButton.focus({ preventScroll: true });
            }
            return;
        }

        const suggestion = {
            id: "language-suggestion-" + Date.now().toString(36),
            title: title,
            votes: 0
        };
        languageSuggestions.push(suggestion);
        renderLanguageSuggestions();
        titleInput.value = "";
        languageTitleStatus.textContent = title + " was added to this preview's unpublished suggestions. It has not been saved or published.";
        languageTitleStatus.className = "form-status is-preview";
    });

    if (languageSuggestionList) languageSuggestionList.addEventListener("click", function (event) {
        const target = event.target;
        if (!(target instanceof Element)) return;
        const button = target.closest("[data-language-vote]");
        if (!button || button.disabled) return;

        const suggestionId = button.dataset.languageVote;
        if (languageSuggestionVoteState.voted.indexOf(suggestionId) !== -1) {
            renderLanguageSuggestions();
            return;
        }

        const nextState = {
            counts: Object.assign({}, languageSuggestionVoteState.counts),
            voted: languageSuggestionVoteState.voted.concat(suggestionId)
        };
        nextState.counts[suggestionId] = (Number(nextState.counts[suggestionId]) || 0) + 1;
        try {
            localStorage.setItem("rightguide-language-suggestion-votes", JSON.stringify(nextState));
        } catch (error) {
            languageSuggestionStorageAvailable = false;
            languageTitleStatus.textContent = "This browser could not save your vote. No vote was recorded.";
            languageTitleStatus.className = "form-status is-error";
            renderLanguageSuggestions();
            return;
        }

        languageSuggestionVoteState = nextState;
        renderLanguageSuggestions();
        const suggestion = languageSuggestions.find(function (item) { return item.id === suggestionId; });
        languageTitleStatus.textContent = suggestion
            ? "Your vote for " + suggestion.title + " was saved in this browser preview."
            : "Your vote was saved in this browser preview.";
        languageTitleStatus.className = "form-status is-preview";
    });

    document.querySelectorAll(".spotlight-details").forEach(function (button) {
        button.addEventListener("click", function () {
            const card = button.closest(".spotlight-card");
            const description = card ? card.querySelector(".spotlight-description") : null;
            if (!description) return;
            const isExpanded = button.getAttribute("aria-expanded") === "true";
            button.setAttribute("aria-expanded", String(!isExpanded));
            button.textContent = isExpanded ? "Details" : "Hide Details";
            description.hidden = isExpanded;
        });
    });

    if (resourceGrid) {
        restoreResourceKind();
        voteState = readVoteState();
        renderRecommendations();
    }
    if (languageSuggestionList) {
        languageSuggestionVoteState = readLanguageSuggestionVoteState();
        renderLanguageSuggestions();
    }
    if (recommendationForm) updateRecommendationFormLabels();
}());
