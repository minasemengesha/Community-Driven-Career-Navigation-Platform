(function () {
    const menuToggle = document.getElementById("menuToggle");
    const menuClose = document.getElementById("menuClose");
    const menuBackdrop = document.getElementById("menuBackdrop");
    const siteMenu = document.getElementById("siteMenu");
    const setupForm = document.getElementById("promotionSetupForm");
    const setupFormStatus = document.getElementById("setupFormStatus");
    const accountNumber = document.getElementById("accountNumber");
    const confirmAccountNumber = document.getElementById("confirmAccountNumber");
    const proofInput = document.getElementById("proofFileInput");
    const proofStatus = document.getElementById("proofStatus");
    const proofPreview = document.getElementById("proofPreview");
    const proofImage = document.getElementById("proofImage");
    const proofFileName = document.getElementById("proofFileName");
    const proofFileSize = document.getElementById("proofFileSize");
    const removeProofButton = document.getElementById("removeProofButton");
    const maxFileSize = 5 * 1024 * 1024;
    const acceptedFileTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
    let proofObjectUrl = null;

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

    function normalizeAccountNumber(value) {
        return value.replace(/[\s-]/g, "");
    }

    function validateAccountNumber() {
        if (confirmAccountNumber.value && normalizeAccountNumber(confirmAccountNumber.value) !== normalizeAccountNumber(accountNumber.value)) {
            confirmAccountNumber.setCustomValidity("The account numbers do not match.");
        } else {
            confirmAccountNumber.setCustomValidity("");
        }
    }

    accountNumber.addEventListener("input", validateAccountNumber);
    confirmAccountNumber.addEventListener("input", validateAccountNumber);

    function formatFileSize(bytes) {
        if (bytes < 1024) return bytes + " B";
        if (bytes < 1024 * 1024) return Math.round(bytes / 1024) + " KB";
        return (bytes / (1024 * 1024)).toFixed(1) + " MB";
    }

    function clearProofPreview() {
        if (proofObjectUrl) {
            URL.revokeObjectURL(proofObjectUrl);
            proofObjectUrl = null;
        }

        proofImage.removeAttribute("src");
        proofPreview.hidden = true;
        proofFileName.textContent = "";
        proofFileSize.textContent = "";
        removeProofButton.hidden = true;
    }

    function showProofError(message) {
        proofInput.value = "";
        proofStatus.textContent = message;
        proofStatus.classList.add("is-error");
        clearProofPreview();
    }

    proofImage.addEventListener("error", function () {
        if (!proofObjectUrl || proofImage.getAttribute("src") !== proofObjectUrl) return;
        showProofError("This image could not be previewed. Choose a different screenshot.");
    });

    proofInput.addEventListener("change", function () {
        const file = proofInput.files && proofInput.files[0];
        proofStatus.classList.remove("is-error");
        if (!file) return;

        if (!acceptedFileTypes.has(file.type)) {
            showProofError("Choose a PNG, JPG, or WebP image file.");
            return;
        }

        if (file.size === 0) {
            showProofError("The selected file is empty. Choose a different screenshot.");
            return;
        }

        if (file.size > maxFileSize) {
            showProofError("The screenshot is larger than 5 MB. Choose a smaller image.");
            return;
        }

        clearProofPreview();
        proofObjectUrl = URL.createObjectURL(file);
        proofImage.src = proofObjectUrl;
        proofFileName.textContent = file.name;
        proofFileSize.textContent = formatFileSize(file.size);
        proofPreview.hidden = false;
        removeProofButton.hidden = false;
        proofStatus.textContent = "Local preview only. This screenshot has not been uploaded.";
    });

    removeProofButton.addEventListener("click", function () {
        proofInput.value = "";
        clearProofPreview();
        proofStatus.textContent = "Screenshot removed.";
        proofStatus.classList.remove("is-error");
    });

    setupForm.addEventListener("submit", function (event) {
        event.preventDefault();
        validateAccountNumber();

        if (!setupForm.reportValidity()) return;

        if (!proofInput.files || proofInput.files.length === 0) {
            proofStatus.textContent = "Choose a bank transfer receipt before submitting.";
            proofStatus.classList.add("is-error");
            proofInput.focus();
            return;
        }

        setupFormStatus.textContent = "Preview only: nothing was sent or saved. Payment verification must be connected to a secure service before real details can be submitted.";
        setupForm.reset();
        clearProofPreview();
        proofStatus.textContent = "";
        proofStatus.classList.remove("is-error");
    });

    window.addEventListener("pagehide", function () {
        if (proofObjectUrl) URL.revokeObjectURL(proofObjectUrl);
    });
})();
