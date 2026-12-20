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
    const uploadPhotoButton = document.getElementById("uploadPhotoButton");
    const photoPreview = document.getElementById("photoPreview");
    const photoInitials = document.getElementById("photoInitials");
    const photoStatus = document.getElementById("photoStatus");
    const removePhotoButton = document.getElementById("removePhotoButton");
    let photoObjectUrl = null;
   const API_URL = "http://127.0.0.1:8000/api/profile";

async function loadProfile() {
    try {
        const response = await fetch(API_URL, {
            method: "GET",
            credentials: "include",
            headers: {
                "Accept": "application/json"
            }
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Could not load profile.");
        }

        const profile = result.data;
        // Display saved photo in the main profile
const mainProfilePhoto = document.getElementById("mainProfilePhoto");
const mainPhotoInitials = document.getElementById("mainPhotoInitials");

if (profile.profilePhoto) {
    mainProfilePhoto.src = "http://127.0.0.1:8000/" + profile.profilePhoto;
    mainProfilePhoto.hidden = false;
    mainPhotoInitials.hidden = true;
} else {
    mainProfilePhoto.hidden = true;
    mainPhotoInitials.hidden = false;
}
        // Display the saved profile photo
         if (profile.profilePhoto) {
            photoPreview.src = "http://127.0.0.1:8000/" + profile.profilePhoto;
            photoPreview.hidden = false;
            photoInitials.hidden = true;
            removePhotoButton.hidden = false;
            uploadPhotoButton.hidden = true;
           }

        // Fill the profile form
        document.getElementById("fullName").value = profile.name || "";
        document.getElementById("username").value = profile.username || "";
        document.getElementById("emailAddress").value = profile.email || "";
        document.getElementById("location").value = profile.location || "";
        document.getElementById("bio").value = profile.bio || "";

        // Display the user's information
        document.getElementById("memberName").textContent = profile.name || "";

        document.querySelector(".member-handle").firstChild.textContent =
            profile.username ? "@" + profile.username + " " : "";

       document.getElementById("memberLocation").textContent =
    profile.location || "Location not added";
        // Show initials
        const initials = (profile.name || "User")
            .split(" ")
            .map(part => part[0])
            .join("")
            .substring(0, 2)
            .toUpperCase();

        mainPhotoInitials.textContent = initials;
        document.getElementById("photoInitials").textContent = initials;

        // Keep the security token for the update request
        window.profileCsrfToken = result.csrf_token;

    } catch (error) {
        profileFormStatus.textContent = error.message;
        console.error("Profile loading error:", error);
    }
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

   profileForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    profileFormStatus.textContent = "Saving your profile...";

    const profileData = {
        name: document.getElementById("fullName").value.trim(),
        username: document.getElementById("username").value.trim(),
        location: document.getElementById("location").value.trim(),
        bio: document.getElementById("bio").value.trim()
    };

    try {
        const response = await fetch(API_URL, {
            method: "PUT",
            credentials: "include",
            headers: {
                "Content-Type": "application/json",
                "Accept": "application/json",
                "X-CSRF-Token": window.profileCsrfToken
            },
            body: JSON.stringify(profileData)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Could not update profile.");
        }

       document.getElementById("memberName").textContent =
    result.data.name || "";

document.querySelector(".member-handle").firstChild.textContent =
    result.data.username ? "@" + result.data.username + " " : "";

document.getElementById("memberLocation").textContent =
    result.data.location || "Location not added";

document.querySelector(".member-bio").textContent =
    result.data.bio || "No introduction added yet.";

        profileFormStatus.textContent = "Profile updated successfully!";

    } catch (error) {
        profileFormStatus.textContent = error.message;
        console.error("Profile update error:", error);
    }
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
        uploadPhotoButton.hidden = true;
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
        uploadPhotoButton.hidden = false;
    });

    uploadPhotoButton.addEventListener("click", async function () {
    const file = photoInput.files[0];

    if (!file) {
        photoStatus.textContent = "Please choose a photo first.";
        return;
    }

    const formData = new FormData();
    formData.append("profilePhoto", file);

    uploadPhotoButton.disabled = true;
    uploadPhotoButton.textContent = "Uploading...";

    try {
        const response = await fetch(API_URL, {
            method: "POST",
            credentials: "include",
            headers: {
                "Accept": "application/json",
                "X-CSRF-Token": window.profileCsrfToken
            },
            body: formData
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Photo upload failed.");
        }

        photoStatus.textContent = "Profile photo uploaded successfully!";
        await loadProfile();

    } catch (error) {
        photoStatus.textContent = error.message;
        console.error("Photo upload error:", error);

    } finally {
        uploadPhotoButton.disabled = false;
        uploadPhotoButton.textContent = "Upload Photo";
    }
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
    loadProfile();
})();
