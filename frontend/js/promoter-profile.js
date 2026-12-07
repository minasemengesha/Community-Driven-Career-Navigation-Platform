(function () {
    const menuToggle = document.getElementById("menuToggle");
    const menuClose = document.getElementById("menuClose");
    const menuBackdrop = document.getElementById("menuBackdrop");
    const siteMenu = document.getElementById("siteMenu");
    const profileForm = document.getElementById("profileDetailsForm");
    const profileFormStatus = document.getElementById("profileFormStatus");
    const passwordForm = document.getElementById("passwordForm");
    const passwordFormStatus = document.getElementById("passwordFormStatus");
    const currentPassword = document.getElementById("currentPassword");
    const newPassword = document.getElementById("newPassword");
    const confirmPassword = document.getElementById("confirmPassword");
    const photoInput = document.getElementById("profilePhotoInput");
    const photoPreview = document.getElementById("photoPreview");
    const photoInitials = document.getElementById("photoInitials");
    const photoStatus = document.getElementById("photoStatus");
    const removePhotoButton = document.getElementById("removePhotoButton");
    let photoObjectUrl = null;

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

    profileForm.addEventListener("submit", function (event) {
        event.preventDefault();
        profileFormStatus.textContent = "Preview only: your profile was not saved. Connect account services to save profile changes.";
    });

    function validatePasswordConfirmation() {
        if (confirmPassword.value && confirmPassword.value !== newPassword.value) {
            confirmPassword.setCustomValidity("The new passwords do not match.");
        } else {
            confirmPassword.setCustomValidity("");
        }
    }

    confirmPassword.addEventListener("input", validatePasswordConfirmation);
    newPassword.addEventListener("input", validatePasswordConfirmation);

    passwordForm.addEventListener("submit", function (event) {
        event.preventDefault();
        validatePasswordConfirmation();

        if (!passwordForm.reportValidity()) return;

        currentPassword.value = "";
        newPassword.value = "";
        confirmPassword.value = "";
        passwordFormStatus.textContent = "Preview only: no password was changed or sent to a server.";
    });

    function clearPhotoPreview() {
        if (photoObjectUrl) {
            URL.revokeObjectURL(photoObjectUrl);
            photoObjectUrl = null;
        }

        photoPreview.removeAttribute("src");
        photoPreview.hidden = true;
        photoInitials.hidden = false;
        removePhotoButton.hidden = true;
    }

    photoPreview.addEventListener("error", function () {
        if (!photoPreview.getAttribute("src")) return;

        clearPhotoPreview();
        photoInput.value = "";
        photoStatus.textContent = "This image could not be previewed. Choose a different image file.";
        photoStatus.classList.add("is-error");
    });

    photoInput.addEventListener("change", function () {
        const file = photoInput.files && photoInput.files[0];
        photoStatus.classList.remove("is-error");

        if (!file) return;

        if (!file.type.startsWith("image/")) {
            photoInput.value = "";
            photoStatus.textContent = "Choose a valid image file.";
            photoStatus.classList.add("is-error");
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            photoInput.value = "";
            photoStatus.textContent = "The selected image is larger than 5 MB. Choose a smaller file.";
            photoStatus.classList.add("is-error");
            return;
        }

        clearPhotoPreview();
        photoObjectUrl = URL.createObjectURL(file);
        photoPreview.src = photoObjectUrl;
        photoPreview.hidden = false;
        photoInitials.hidden = true;
        removePhotoButton.hidden = false;
        photoStatus.textContent = "Image preview loaded on this device only; it has not been uploaded.";
    });

    removePhotoButton.addEventListener("click", function () {
        clearPhotoPreview();
        photoInput.value = "";
        photoStatus.textContent = "Image preview removed.";
        photoStatus.classList.remove("is-error");
    });

    window.addEventListener("pagehide", function () {
        if (photoObjectUrl) URL.revokeObjectURL(photoObjectUrl);
    });
})();