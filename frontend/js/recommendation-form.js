(function () {
    const kindInputs = Array.from(document.querySelectorAll('input[name="submission-kind"]'));
    const continueButton = document.getElementById("continueRecommendation");
    const choiceStatus = document.getElementById("choiceStatus");
    const descriptionStep = document.getElementById("descriptionStep");
    const descriptionForm = document.getElementById("descriptionForm");
    const descriptionHeading = document.getElementById("descriptionHeading");
    const descriptionIntro = document.getElementById("descriptionIntro");
    const resourceNameLabel = document.getElementById("resourceNameLabel");
    const resourceUrlLabel = document.getElementById("resourceUrlLabel");
    const resourceName = document.getElementById("newResourceName");
    const resourceUrl = document.getElementById("newResourceUrl");
    const selectedResourceKind = document.getElementById("selectedResourceKind");
    const descriptionStatus = document.getElementById("descriptionStatus");
    const preferenceKey = "rightguide-recommendation-kind";
    const resources = window.RightGuideResources;

    function selectedKind() {
        const selected = kindInputs.find(function (input) { return input.checked; });
        return selected ? selected.value : null;
    }

    function setStatus(element, message, className) {
        element.textContent = message;
        element.className = "form-status description-status" + (className ? " " + className : "");
    }

    function saveChoice(kind) {
        const errors = [];
        try {
            sessionStorage.setItem(preferenceKey, kind);
        } catch (error) {
            errors.push("this session");
        }
        try {
            localStorage.setItem("rightguide-preferred-resource-kind", kind);
        } catch (error) {
            errors.push("future visits");
        }
        if (errors.length) {
            setStatus(choiceStatus, "Choice selected, but the browser could not save it for " + errors.join(" or ") + ".", "is-error");
        } else {
            setStatus(choiceStatus, "Your " + (kind === "youtube" ? "YouTube channel" : "website") + " choice is saved.", "is-success");
        }
    }

    function updateDescriptionForm(kind) {
        const isChannel = kind === "youtube";
        selectedResourceKind.value = kind;
        descriptionHeading.textContent = isChannel ? "Describe your YouTube channel" : "Describe your website";
        descriptionIntro.textContent = isChannel
            ? "Share what learners can expect from this channel and its videos."
            : "Share what learners can expect from this website and its learning materials.";
        resourceNameLabel.textContent = isChannel ? "Channel name" : "Website name";
        resourceUrlLabel.textContent = isChannel ? "YouTube channel link" : "Website link";
        resourceName.placeholder = isChannel ? "e.g. Corey Schafer" : "e.g. MDN Web Docs";
        resourceUrl.placeholder = isChannel ? "https://www.youtube.com/@..." : "https://...";
    }

    function normalizeUrl(value) {
        const url = new URL(value);
        if (url.protocol !== "http:" && url.protocol !== "https:") {
            throw new Error("Use a website address that begins with http:// or https://.");
        }
        const hostname = url.hostname.toLowerCase().replace(/^www\./, "");
        const pathname = url.pathname.replace(/\/+$/, "") || "/";
        return hostname + (url.port ? ":" + url.port : "") + pathname + url.search;
    }

    function isYouTubeUrl(url) {
        // Removes unnecessary parts of the URL to make comparison easier.
        const hostname = url.hostname.toLowerCase().replace(/^www\./, "");
        return hostname === "youtube.com" || hostname.endsWith(".youtube.com");
    }

    function findDuplicate(normalizedUrl) {
        if (!Array.isArray(resources)) return null;
        return resources.find(function (resource) {
            try {
                return normalizeUrl(resource.url) === normalizedUrl;
            } catch (error) {
                return false;
            }
        });
    }

    kindInputs.forEach(function (input) {
        input.addEventListener("change", function () {
            saveChoice(input.value);
            if (!descriptionStep.hidden) {
                updateDescriptionForm(input.value);
                descriptionStatus.textContent = "";
                descriptionStatus.className = "form-status";
            }
        });
    });

    continueButton.addEventListener("click", function () {
        const kind = selectedKind();
        if (!kind) {
            setStatus(choiceStatus, "Choose Website or YouTube channel before continuing.", "is-error");
            return;
        }
        saveChoice(kind);
        updateDescriptionForm(kind);
        descriptionStep.hidden = false;
        resourceName.focus();
    });

    descriptionForm.addEventListener("submit", function (event) {
        event.preventDefault();
        descriptionStatus.className = "form-status description-status";

        if (!Array.isArray(resources)) {
            setStatus(descriptionStatus, "Recommendation data could not be loaded. Please reload this page and try again.", "is-error");
            return;
        }

        let url;
        let normalizedUrl;
        try {
            url = new URL(resourceUrl.value.trim());
            normalizedUrl = normalizeUrl(url.href);
        } catch (error) {
            setStatus(descriptionStatus, "Enter a valid http:// or https:// resource link.", "is-error");
            return;
        }

        const isChannel = selectedResourceKind.value === "youtube";
        if (isChannel && !isYouTubeUrl(url)) {
            setStatus(descriptionStatus, "Enter a YouTube channel link for this recommendation.", "is-error");
            return;
        }
        if (!isChannel && isYouTubeUrl(url)) {
            setStatus(descriptionStatus, "This is a YouTube link. Go back and choose YouTube channel.", "is-error");
            return;
        }
// Checks whether this resource has already been recommended.
        const duplicate = findDuplicate(normalizedUrl);
        if (duplicate) {
            setStatus(descriptionStatus, "This resource is already recommended. Return to the recommendations page to find it and vote.", "is-success");
            return;
        }

        setStatus(
            descriptionStatus,
            "Your " + (isChannel ? "YouTube channel" : "website") + " description is ready for review, but this preview is not connected to a submission server, so it has not been sent.",
            "is-preview"
        );
    });

    descriptionForm.addEventListener("input", function () {
        if (descriptionStatus.textContent) setStatus(descriptionStatus, "", "");
    });

    let savedKind = null;
    try {
        savedKind = sessionStorage.getItem(preferenceKey);
    } catch (error) {
        setStatus(choiceStatus, "Browser session storage is unavailable; your choice will only be used on this page.", "is-error");
    }
    if (savedKind !== "youtube" && savedKind !== "website") {
        try {
            savedKind = localStorage.getItem("rightguide-preferred-resource-kind");
        } catch (error) {
            if (!choiceStatus.textContent) {
                setStatus(choiceStatus, "Your saved resource choice could not be loaded. Please choose a type to continue.", "is-error");
            }
        }
    }
    if (savedKind === "youtube" || savedKind === "website") {
        kindInputs.forEach(function (input) {
            input.checked = input.value === savedKind;
        });
        updateDescriptionForm(savedKind);
        setStatus(
            choiceStatus,
            "Your saved " + (savedKind === "youtube" ? "YouTube channel" : "website") + " choice is selected. Continue to add details.",
            "is-success"
        );
    }
}());
