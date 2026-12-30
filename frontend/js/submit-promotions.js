(function () {
    const menuToggle = document.getElementById("menuToggle");
    const menuClose = document.getElementById("menuClose");
    const menuBackdrop = document.getElementById("menuBackdrop");
    const siteMenu = document.getElementById("siteMenu");
    const setupForm = document.getElementById("promotionSetupForm");
    const setupFormStatus = document.getElementById("setupFormStatus");
    const promotionRequestSelect = document.getElementById("promotionRequestId");
    const verificationCodeInput = document.getElementById("verificationCode");
    const accountNumber = document.getElementById("accountNumber");
    const confirmAccountNumber = document.getElementById("confirmAccountNumber");
    const proofInput = document.getElementById("proofFileInput");
    const proofStatus = document.getElementById("proofStatus");
    const verificationConsent = document.getElementById("verificationConsent");
    const proofPreview = document.getElementById("proofPreview");
    const proofImage = document.getElementById("proofImage");
    const proofFileName = document.getElementById("proofFileName");
    const proofFileSize = document.getElementById("proofFileSize");
    const removeProofButton = document.getElementById("removeProofButton");
    const maxFileSize = 5 * 1024 * 1024;
    const acceptedFileTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
    let proofObjectUrl = null;
    let requestListLoaded = false;
    let loadingRequests = false;
    let submitting = false;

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

    function localizedText(english, amharic) {
        return document.documentElement.lang === "am" ? amharic : english;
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

    async function loadEligibleRequests() {
        if (loadingRequests || requestListLoaded) return requestListLoaded;
        loadingRequests = true;
        promotionRequestSelect.disabled = true;
        promotionRequestSelect.replaceChildren(
            new Option(
                localizedText(
                    "Loading approved promotion requests...",
                    "የተፈቀዱ ጥያቄዎች በመጫን ላይ..."
                ),
                ""
            )
        );

        try {
            const response = await fetch("/api/promoter/history", {
                headers: { Accept: "application/json" },
                credentials: "same-origin"
            });
            const payload = await response.json().catch(function () {
                return {};
            });

            if (!response.ok) {
                setupFormStatus.textContent = payload.message || "Log in with an active promoter account to load approved requests.";
                setupFormStatus.classList.add("is-error");
                promotionRequestSelect.replaceChildren(
                    new Option(
                        localizedText(
                            "Approved requests are unavailable.",
                            "የተፈቀዱ ጥያቄዎች አይገኙም።"
                        ),
                        ""
                    )
                );
                return false;
            }
// Keeps only promotion requests that are eligible for payment evidence.
            const eligibleRequests = (Array.isArray(payload.history) ? payload.history : [])
                .filter(function (request) {
                    const requestId = String(request.promotionRequestId || "");
                    const verificationStatus = String(request.verificationStatus || "").toLowerCase();
                    return /^[1-9]\d*$/.test(requestId)
                        && String(request.promotionType).toLowerCase() === "paid"
                        && String(request.promotionStatus).toLowerCase() === "approved"
                        && (verificationStatus === "" || verificationStatus === "rejected");
                });

            promotionRequestSelect.replaceChildren(
                new Option(
                    localizedText(
                        "Choose an approved promotion request",
                        "የተፈቀደ የማስታወቂያ ጥያቄ ይምረጡ"
                    ),
                    ""
                )
            );
            eligibleRequests.forEach(function (request) {
                const option = new Option();
                const fee = request.feeAmount === null || request.feeAmount === undefined
                    ? ""
                    : " · " + String(request.feeAmount) + " ETB";
                option.value = String(request.promotionRequestId);
                option.textContent = "#" + option.value
                    + " · "
                    + String(request.resourceTitle || "Promotion")
                    + fee;
                promotionRequestSelect.add(option);
            });

            requestListLoaded = true;
            promotionRequestSelect.disabled = eligibleRequests.length === 0;
            setupFormStatus.classList.remove("is-error");

            if (eligibleRequests.length === 0) {
                setupFormStatus.textContent = "No approved paid promotion requests are ready for a receipt.";
            }

            return true;
        } catch (error) {
            setupFormStatus.textContent = "Could not load approved requests. Please try again.";
            setupFormStatus.classList.add("is-error");
            promotionRequestSelect.replaceChildren(
                new Option(
                    localizedText(
                        "Approved requests could not be loaded.",
                        "የተፈቀዱ ጥያቄዎች መጫን አልተቻለም።"
                    ),
                    ""
                )
            );
            return false;
        } finally {
            loadingRequests = false;
        }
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
        proofStatus.textContent = "Receipt preview ready. Submit to upload it for verification.";
    });

    removeProofButton.addEventListener("click", function () {
        proofInput.value = "";
        clearProofPreview();
        proofStatus.textContent = "Screenshot removed.";
        proofStatus.classList.remove("is-error");
    });

    setupForm.addEventListener("submit", function (event) {
        event.preventDefault();
                const verificationCode = verificationCodeInput.value.trim();

        if (!/^\d{12}$/.test(verificationCode)) {
            showProofError("Enter the valid 12-digit payment verification ID.");
            verificationCodeInput.focus();
            return;
        }
        validateAccountNumber();

        if (!setupForm.reportValidity()) return;

        if (!requestListLoaded) {
            loadEligibleRequests().then(function (loaded) {
                if (loaded) {
                    setupFormStatus.textContent = "Select an approved promotion request before uploading its receipt.";
                    setupFormStatus.classList.remove("is-error");
                }
            });
            return;
        }

        if (!promotionRequestSelect.value) {
            setupFormStatus.textContent = promotionRequestSelect.disabled
                ? "No approved paid promotion requests are ready for a receipt."
                : "Select an approved promotion request before uploading its receipt.";
            setupFormStatus.classList.add("is-error");
            promotionRequestSelect.focus();
            return;
        }

        if (!proofInput.files || proofInput.files.length === 0) {
            proofStatus.textContent = "Choose a bank transfer receipt before submitting.";
            proofStatus.classList.add("is-error");
            proofInput.focus();
            return;
        }

        const file = proofInput.files[0];
        if (
            !acceptedFileTypes.has(file.type)
            || file.size === 0
            || file.size > maxFileSize
        ) {
            showProofError("Choose a valid PNG, JPG, or WebP receipt no larger than 5 MB.");
            return;
        }

        if (submitting) return;
        submitting = true;

        const submitButton = setupForm.querySelector('button[type="submit"]');
        if (submitButton) submitButton.disabled = true;
        setupFormStatus.classList.remove("is-error");
        setupFormStatus.textContent = "Uploading receipt...";

const formData = new FormData();
formData.append("promotionRequestId", promotionRequestSelect.value);
formData.append("verificationCode", verificationCode);
formData.append("receipt", file);
formData.append("verificationConsent", verificationConsent.checked ? "true" : "false");

fetch("/api/promoter/profile", {
    method: "GET",
    headers: { Accept: "application/json" },
    credentials: "same-origin"
})
.then(async function (tokenResponse) {
    // Reads the session token before uploading the payment evidence.
    const tokenPayload = await tokenResponse.json().catch(() => ({}));

    if (!tokenResponse.ok || !tokenPayload.csrf_token) {
        throw new Error(
            tokenPayload.message || "Could not verify your session. Please log in again."
        );
    }

    return fetch("/api/promoter/payment-evidence", {
        method: "POST",
        headers: {
            Accept: "application/json",
            "X-CSRF-Token": tokenPayload.csrf_token
        },
        credentials: "same-origin",
        body: formData
    });
})
            .then(async function (response) {
                const payload = await response.json().catch(function () {
                    return {};
                });

                if (!response.ok) {
                    throw new Error(payload.message || "The receipt could not be uploaded.");
                }

                proofInput.value = "";
                clearProofPreview();
                proofStatus.textContent = payload.message || "Receipt uploaded and awaiting verification.";
                proofStatus.classList.remove("is-error");
                promotionRequestSelect.value = "";
                requestListLoaded = false;
                setupFormStatus.textContent = "";
                setupFormStatus.classList.remove("is-error");
                await loadEligibleRequests();
            })
            .catch(function (error) {
                const errorMessage = error.message || "The receipt could not be uploaded. Please try again.";
                setupFormStatus.textContent = errorMessage;
                setupFormStatus.classList.add("is-error");
                proofStatus.textContent = errorMessage;
                proofStatus.classList.add("is-error");
            })
            .finally(function () {
                submitting = false;
                if (submitButton) submitButton.disabled = false;
            });
    });

    loadEligibleRequests();

    window.addEventListener("pagehide", function () {
        if (proofObjectUrl) URL.revokeObjectURL(proofObjectUrl);
    });
})();
