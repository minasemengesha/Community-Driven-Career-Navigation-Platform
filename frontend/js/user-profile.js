(function () {
    const API_URL = "/api/profile";
        const isPromoterPage =
        document.querySelector("[data-pp-i18n]") !== null;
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
    if (!isPromoterPage) {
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

        if (!result.photo) {
    throw new Error("Photo uploaded, but the server did not return its path.");
}

// Release the temporary preview URL.
if (photoObjectUrl) {
    URL.revokeObjectURL(photoObjectUrl);
    photoObjectUrl = null;
}

// Display the permanently stored image.
const savedPhotoPath = String(result.photo).replace(/^\/+/, "");
photoPreview.src = "/public/" + savedPhotoPath.replace(/^public\//, "");

photoPreview.hidden = false;
photoInitials.hidden = true;
removePhotoButton.hidden = false;

photoStatus.textContent = "Profile photo uploaded successfully!";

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
        }
    (() => {
    "use strict";

    const $ = id => document.getElementById(id);
        const isPromoterPage =
        document.querySelector("[data-pp-i18n]") !== null;

    const trigger = $("languageSwitcherTrigger");
    const menu = $("languageSwitcherMenu");
    const code = $("selectedLanguageCode");
    if (!isPromoterPage) {
    /* One translation dictionary controls the entire page. */

    const dictionary = {
        "Skip to your profile":"á‹ˆá‹° áˆ˜áŒˆáˆˆáŒ«á‹Ž á‹­áˆ‚á‹±",
        "Explore":"á‹«áˆµáˆ±",
        "Recommend":"á‹­áˆ˜áŠ­áˆ©",
        "Add Language":"á‰‹áŠ•á‰‹ á‹«áŠ­áˆ‰",
        "Promotion Center":"á‹¨áˆ›áˆµá‰°á‹‹á‹ˆá‰‚á‹« áˆ›á‹•áŠ¨áˆ",
        "Log in":"áŒá‰£",
        "Sign up":"á‹­áˆ˜á‹áŒˆá‰¡",
        "Discover":"á‹«áŒáŠ™",
        "Explore resources":"áˆ˜áˆ­áŒƒá‹Žá‰½áŠ• á‹«áˆµáˆ±",
        "Add a recommendation":"áˆáŠ­áˆ¨ áˆ€áˆ³á‰¥ á‹«áŠ­áˆ‰",
        "Add a programming language":"á‹¨á•áˆ®áŒáˆ«áˆ á‰‹áŠ•á‰‹ á‹«áŠ­áˆ‰",
        "Promoted channels":"á‹¨á‰°á‹°áŒˆá‰ á‰»áŠ“áˆŽá‰½",
        "Your account":"á‹¨áŠ¥áˆ­áˆµá‹Ž áˆ˜áˆˆá‹«",
        "My profile":"á‹¨áŠ¥áŠ” áˆ˜áŒˆáˆˆáŒ«",
        "Information & support":"áˆ˜áˆ¨áŒƒ áŠ¥áŠ“ á‹µáŒ‹á",
        "About us":"áˆµáˆˆ áŠ¥áŠ›",
        "Help Center":"á‹¨áŠ¥áŒˆá‹› áˆ›á‹•áŠ¨áˆ",
        "Contact":"á‹«áŒáŠ™áŠ•",
        "Privacy":"áŒáˆ‹á‹ŠáŠá‰µ",
        "Terms & Conditions":"á‹áˆŽá‰½ áŠ¥áŠ“ áˆáŠ”á‰³á‹Žá‰½",
        "Your profile":"á‹¨áŠ¥áˆ­áˆµá‹Ž áˆ˜áŒˆáˆˆáŒ«",
        "Community member":"á‹¨áˆ›áˆ…á‰ áˆ¨áˆ°á‰¥ áŠ á‰£áˆ",
        "Keep your learning profile up to date and see the difference you are making in the RightGuide community.":"á‹¨á‰µáˆáˆ…áˆ­á‰µ áˆ˜áŒˆáˆˆáŒ«á‹ŽáŠ• á‹«á‹˜áˆáŠ‘ áŠ¥áŠ“ á‰ RightGuide áˆ›áˆ…á‰ áˆ¨áˆ°á‰¥ á‹áˆµáŒ¥ á‹¨áˆšá‹«á‹°áˆ­áŒ‰á‰µáŠ• áŠ áˆµá‰°á‹‹á…áŠ¦ á‹­áˆ˜áˆáŠ¨á‰±á¢",
        "Preview only:":"áˆˆá‰…á‹µáˆ˜ áŠ¥á‹­á‰³ á‰¥á‰»á¦",
        "Profile and password changes are not saved or sent to a server. Connect account services to enable updates.":"á‹¨áˆ˜áŒˆáˆˆáŒ« áŠ¥áŠ“ á‹¨á‹­áˆˆá á‰ƒáˆ áˆˆá‹áŒ¦á‰½ áŠ áˆá‰°á‰€áˆ˜áŒ¡áˆá¢ áˆˆá‹áŒ¦á‰½áŠ• áˆˆáˆ›áˆµá‰»áˆ á‹¨áˆ˜áˆˆá‹« áŠ áŒˆáˆáŒáˆŽá‰¶á‰½áŠ• á‹«áŒˆáŠ“áŠ™á¢",
        "Learner profile":"á‹¨á‰°áˆ›áˆª áˆ˜áŒˆáˆˆáŒ«",
        "Edit profile":"áˆ˜áŒˆáˆˆáŒ«áŠ• á‹«áˆ­á‰µá‹‘",
        "Contribution overview":"á‹¨áŠ áˆµá‰°á‹‹á…áŠ¦ áŠ áŒ á‰ƒáˆ‹á‹­ áŠ¥á‹­á‰³",
        "Your community impact":"áˆˆáˆ›áˆ…á‰ áˆ¨áˆ°á‰¡ á‹«á‹°áˆ¨áŒ‰á‰µ áŠ áˆµá‰°á‹‹á…áŠ¦",
        "Your activity helps other learners find useful, trusted resources.":"áŠ¥áŠ•á‰…áˆµá‰ƒáˆ´á‹Ž áˆŒáˆŽá‰½ á‰°áˆ›áˆªá‹Žá‰½ áŒ á‰ƒáˆš áŠ¥áŠ“ á‰³áˆ›áŠ áˆ˜áˆ­áŒƒá‹Žá‰½áŠ• áŠ¥áŠ•á‹²á‹«áŒˆáŠ™ á‹­áˆ¨á‹³áˆá¢",
        "Points earned":"á‹«áŒˆáŠ™á‰µ áŠáŒ¥á‰¥",
        "Keep sharing knowledge":"áŠ¥á‹á‰€á‰µá‹ŽáŠ• áˆ›áŒ‹áˆ«á‰µá‹ŽáŠ• á‹­á‰€áŒ¥áˆ‰",
        "Resources voted":"á‹µáˆáŒ½ á‹¨áˆ°áŒ¡á‰£á‰¸á‹ áˆ˜áˆ­áŒƒá‹Žá‰½",
        "Your voice helps surface quality":"á‹µáˆáŒ½á‹Ž áŒ¥áˆ«á‰µ á‹«áˆ‹á‰¸á‹áŠ• áˆ˜áˆ­áŒƒá‹Žá‰½ áˆˆáˆ›áŒáŠ˜á‰µ á‹­áˆ¨á‹³áˆ",
        "Recommendations":"áˆáŠ­áˆ¨ áˆ€áˆ³á‰¦á‰½",
        "Resources shared with learners":"áˆˆá‰°áˆ›áˆªá‹Žá‰½ á‹«áŒ‹áˆ¯á‰¸á‹ áˆ˜áˆ­áŒƒá‹Žá‰½",
        "Notifications":"áˆ›áˆ³á‹ˆá‰‚á‹«á‹Žá‰½",
        "Stay in the loop":"áŠ¨á‹œáŠ“á‹Žá‰½ áŒ‹áˆ­ á‹­á‰†á‹©",
        "Updates about your profile and community activity.":"áˆµáˆˆ áˆ˜áŒˆáˆˆáŒ«á‹Ž áŠ¥áŠ“ á‹¨áˆ›áˆ…á‰ áˆ¨áˆ°á‰¥ áŠ¥áŠ•á‰…áˆµá‰ƒáˆ´ á‹áˆ›áŠ”á‹Žá‰½á¢",
        "Welcome to RightGuide":"á‹ˆá‹° RightGuide áŠ¥áŠ•áŠ³áŠ• á‰ á‹°áˆ…áŠ“ áˆ˜áŒ¡",
        "Thanks for helping learners find their next learning resource. Complete your profile to get started.":"á‰°áˆ›áˆªá‹Žá‰½ á‰€áŒ£á‹©áŠ• á‹¨á‰µáˆáˆ…áˆ­á‰µ áˆ˜áˆ­áŒƒ áŠ¥áŠ•á‹²á‹«áŒˆáŠ™ áˆµáˆˆáˆ¨á‹± áŠ¥áŠ“áˆ˜áˆ°áŒáŠ“áˆˆáŠ•á¢ áˆˆáˆ˜áŒ€áˆ˜áˆ­ áˆ˜áŒˆáˆˆáŒ«á‹ŽáŠ• á‹«áŒ áŠ“á‰…á‰á¢",
        "Recently":"á‰ á‰…áˆ­á‰¡",
        "Welcome":"áŠ¥áŠ•áŠ³áŠ• á‹°áˆ…áŠ“ áˆ˜áŒ¡",
        "Account preferences":"á‹¨áˆ˜áˆˆá‹« áˆáˆ­áŒ«á‹Žá‰½",
        "Account settings":"á‹¨áˆ˜áˆˆá‹« á‰…áŠ•á‰¥áˆ®á‰½",
        "Manage your account security and password preferences.":"á‹¨áˆ˜áˆˆá‹«á‹ŽáŠ• á‹°áˆ…áŠ•áŠá‰µ áŠ¥áŠ“ á‹¨á‹­áˆˆá á‰ƒáˆ áˆáˆ­áŒ«á‹Žá‰½ á‹«áˆµá‰°á‹³á‹µáˆ©á¢",
        "Change password":"á‹¨á‹­áˆˆá á‰ƒáˆ á‹­á‰€á‹­áˆ©",
        "Account security":"á‹¨áˆ˜áˆˆá‹« á‹°áˆ…áŠ•áŠá‰µ",
        "Choose a strong password that you do not use on other websites.":"á‰ áˆŒáˆŽá‰½ á‹µáˆ¨-áŒˆáŒ¾á‰½ áˆ‹á‹­ á‹«áˆá‰°áŒ á‰€áˆ™á‰ á‰µáŠ• áŒ áŠ•áŠ«áˆ« á‹¨á‹­áˆˆá á‰ƒáˆ á‹­áˆáˆ¨áŒ¡á¢",
        "Current password":"á‹¨áŠ áˆáŠ‘ á‹¨á‹­áˆˆá á‰ƒáˆ",
        "New password":"áŠ á‹²áˆµ á‹¨á‹­áˆˆá á‰ƒáˆ",
        "Use at least 8 characters.":"á‰¢á‹«áŠ•áˆµ 8 á‰áˆáŠá‹Žá‰½áŠ• á‹­áŒ á‰€áˆ™á¢",
        "Confirm new password":"áŠ á‹²áˆ±áŠ• á‹¨á‹­áˆˆá á‰ƒáˆ á‹«áˆ¨áŒ‹áŒáŒ¡",
        "Update password":"á‹¨á‹­áˆˆá á‰ƒáˆáŠ• á‹«á‹˜áˆáŠ‘",
        "Preview only: this form is not connected to the password-update backend yet.":"áˆˆá‰…á‹µáˆ˜ áŠ¥á‹­á‰³ á‰¥á‰»á¦ á‹­áˆ… á‰…áŒ½ áŠ¨á‹­áˆˆá á‰ƒáˆ áˆ›á‹˜áˆ˜áŠ› áˆ°áˆ­á‰¨áˆ­ áŒ‹áˆ­ áŠ áˆá‰°áŒˆáŠ“áŠ˜áˆá¢",
        "Personal information":"á‹¨áŒáˆ áˆ˜áˆ¨áŒƒ",
        "Profile details":"á‹¨áˆ˜áŒˆáˆˆáŒ« á‹áˆ­á‹áˆ®á‰½",
        "Share a little about yourself and choose how the community can identify your profile.":"áˆµáˆˆáˆ«áˆµá‹Ž á‰µáŠ•áˆ½ á‹«áŒ‹áˆ© áŠ¥áŠ“ áˆ›áˆ…á‰ áˆ¨áˆ°á‰¡ áˆ˜áŒˆáˆˆáŒ«á‹ŽáŠ• áŠ¥áŠ•á‹´á‰µ áŠ¥áŠ•á‹²á‹«á‹á‰… áŠ¥áŠ•á‹°áˆšáˆáˆáŒ‰ á‹­áˆáˆ¨áŒ¡á¢",
        "Profile photo":"á‹¨áˆ˜áŒˆáˆˆáŒ« áŽá‰¶",
        "Choose an image to preview it on this device. It will not be uploaded.":"á‰ á‹šáˆ… áˆ˜áˆ³áˆªá‹« áˆ‹á‹­ áˆˆáˆ›á‹¨á‰µ áˆáˆµáˆ á‹­áˆáˆ¨áŒ¡á¢ á‹ˆá‹° áˆ°áˆ­á‰¨áˆ­ áŠ á‹­áˆ‹áŠ­áˆá¢",
        "Choose image":"áˆáˆµáˆ á‹­áˆáˆ¨áŒ¡",
        "Remove image":"áˆáˆµáˆ‰áŠ• á‹«áˆµá‹ˆáŒá‹±",
        "Image files only, up to 5 MB.":"áŠ¥áˆµáŠ¨ 5 MB á‹¨áˆšá‹°áˆ­áˆ± á‹¨áˆáˆµáˆ á‹á‹­áˆŽá‰½ á‰¥á‰»á¢",
        "Full name":"áˆ™áˆ‰ áˆµáˆ",
        "Username":"á‹¨á‰°áŒ á‰ƒáˆš áˆµáˆ",
        "Email address":"á‹¨áŠ¢áˆœá‹­áˆ áŠ á‹µáˆ«áˆ»",
        "Location":"áŠ áŠ«á‰£á‰¢",
        "optional":"áŠ áˆ›áˆ«áŒ­",
        "About you":"áˆµáˆˆ áŠ¥áˆ­áˆµá‹Ž",
        "A short introduction helps other learners connect with your interests.":"áŠ áŒ­áˆ­ áˆ˜áŒá‰¢á‹« áˆŒáˆŽá‰½ á‰°áˆ›áˆªá‹Žá‰½ áŠ¨ááˆ‹áŒŽá‰¶á‰½á‹Ž áŒ‹áˆ­ áŠ¥áŠ•á‹²áŒˆáŠ“áŠ™ á‹­áˆ¨á‹³áˆá¢",
        "Save profile":"áˆ˜áŒˆáˆˆáŒ«áŠ• á‹«áˆµá‰€áˆáŒ¡",
        "Preferences":"áˆáˆ­áŒ«á‹Žá‰½",
        "Settings":"á‰…áŠ•á‰¥áˆ®á‰½",
        "Appearance":"áŒˆáŒ½á‰³",
        "Choose how RightGuide looks on this device.":"RightGuide á‰ á‹šáˆ… áˆ˜áˆ³áˆªá‹« áˆ‹á‹­ áŠ¥áŠ•á‹´á‰µ áŠ¥áŠ•á‹°áˆšá‰³á‹­ á‹­áˆáˆ¨áŒ¡á¢",
        "Dark mode":"á‹¨áˆŒáˆŠá‰µ áŒˆáŒ½á‰³",
        "Switch between day and night appearance.":"á‰ á‰€áŠ• áŠ¥áŠ“ á‰ áˆŒáˆŠá‰µ áŒˆáŒ½á‰³ áˆ˜áŠ«áŠ¨áˆ á‹­á‰€á‹«á‹­áˆ©á¢",
        "Display":"áˆ›áˆ³á‹«",
        "Reduce motion":"áŠ¥áŠ•á‰…áˆµá‰ƒáˆ´áŠ• á‹­á‰€áŠ•áˆ±",
        "Reduce decorative transitions and animations.":"á‹¨áˆ›áˆµá‹‹á‰¢á‹« áŠ¥áŠ•á‰…áˆµá‰ƒáˆ´á‹Žá‰½áŠ• áŠ¥áŠ“ áŠ áŠ’áˆœáˆ½áŠ–á‰½áŠ• á‹­á‰€áŠ•áˆ±á¢",
        "Settings are saved on this device.":"á‰…áŠ•á‰¥áˆ®á‰½ á‰ á‹šáˆ… áˆ˜áˆ³áˆªá‹« áˆ‹á‹­ á‹­á‰€áˆ˜áŒ£áˆ‰á¢",
        "Done":"áŒ¨áˆ­áˆµ",
        "About":"áˆµáˆˆ áŠ¥áŠ›",
        "Help":"áŠ¥áŒˆá‹›",
        "Promoter Support":"áˆˆáŠ áˆµá‰°á‹‹á‹‹á‰‚á‹Žá‰½ á‹µáŒ‹á",
        "Learn together, grow together.":"áŠ á‰¥áˆ¨áŠ• áŠ¥áŠ•áˆ›áˆ­á£ áŠ á‰¥áˆ¨áŠ• áŠ¥áŠ“á‹µáŒá¢"
    };

    /* Preserve original text nodes for language switching. */

    const originalNodes = new Map();

    const walker = document.createTreeWalker(
        document.body,
        NodeFilter.SHOW_TEXT
    );

    let textNode;

    while ((textNode = walker.nextNode())) {
        originalNodes.set(textNode, textNode.nodeValue);
    }

    const originalAttributes = new Map();

    document.querySelectorAll("[aria-label],[placeholder],[title]").forEach(el => {

        ["aria-label", "placeholder", "title"].forEach(attr => {

            if (el.hasAttribute(attr)) {
                originalAttributes.set(el, {
                    ...(originalAttributes.get(el) || {}),
                    [attr]: el.getAttribute(attr)
                });
            }

        });

    });

    function applyLanguage(language) {

        const am = language === "am";

        document.documentElement.lang = am ? "am" : "en";

        for (const [node, original] of originalNodes) {

            const key = original.trim();

            if (!key) continue;

            const translated = am ? dictionary[key] : null;

            node.nodeValue = translated
                ? original.replace(key, translated)
                : original;

        }

        for (const [el, attrs] of originalAttributes) {

            for (const [attr, original] of Object.entries(attrs)) {

                el.setAttribute(
                    attr,
                    am ? (dictionary[original] || original) : original
                );

            }

        }

        document.querySelectorAll(".rg-language-option").forEach(button => {

            const active = button.dataset.language === language;

            button.classList.toggle("is-selected", active);

            button.setAttribute("aria-pressed", String(active));

        });

        if (code) {
            code.textContent = am ? "AM" : "EN";
        }

        try {
            localStorage.setItem("rightguide-language", language);
        } catch (e) {}

    }

    function closeLanguageMenu() {

        if (!menu) return;

        menu.hidden = true;

        trigger?.setAttribute("aria-expanded", "false");

    }

    trigger?.addEventListener("click", () => {

        if (!menu) return;

        menu.hidden = !menu.hidden;

        trigger.setAttribute(
            "aria-expanded",
            String(!menu.hidden)
        );

    });

    menu?.querySelectorAll("[data-language]").forEach(button => {

        button.addEventListener("click", () => {

            applyLanguage(button.dataset.language);

            closeLanguageMenu();

        });

    });

    document.addEventListener("click", e => {

        if (!e.target.closest("#profileLanguageSwitcher")) {
            closeLanguageMenu();
        }

    });

    document.addEventListener("keydown", e => {

        if (e.key === "Escape") {
            closeLanguageMenu();
        }

    });

    let initialLanguage = "en";

    try {
        initialLanguage = localStorage.getItem("rightguide-language") || "en";
    } catch (e) {}

    applyLanguage(initialLanguage);
    }
    /* Shared modal management */

    let lastFocus = null;

    function openModal(id) {

        const modal = $(id);

        if (!modal) return;

        lastFocus = document.activeElement;

        modal.hidden = false;

        document.body.classList.add("rg-modal-open");

        modal.querySelector("input,button,textarea,select")?.focus();

    }

    function closeModal(id) {

        const modal = $(id);

        if (!modal) return;

        modal.hidden = true;

        if (!document.querySelector(
            ".rg-modal-backdrop:not([hidden])"
        )) {
            document.body.classList.remove("rg-modal-open");
        }

        lastFocus?.focus?.();

    }

    /* Profile details modal */

    $("dashboard")?.addEventListener("click", e => {

        if (!e.target.closest("a,button")) {
            openModal("profileDetailsModal");
        }

    });

    $("dashboard")?.addEventListener("keydown", e => {

        if (e.key === "Enter" || e.key === " ") {

            e.preventDefault();

            openModal("profileDetailsModal");

        }

    });

    $("openProfileDetails")?.addEventListener("click", e => {

        e.stopPropagation();

        openModal("profileDetailsModal");

    });

    /* General settings modal */

    $("openGeneralSettings")?.addEventListener("click", () => {

        openModal("generalSettingsModal");

    });

    document.querySelectorAll("[data-close-modal]").forEach(button => {

        button.addEventListener("click", () => {

            closeModal(button.dataset.closeModal);

        });

    });

    document.querySelectorAll(".rg-modal-backdrop").forEach(backdrop => {

        backdrop.addEventListener("click", e => {

            if (e.target === backdrop) {
                closeModal(backdrop.id);
            }

        });

    });

    /* Password modal - shared modal system */

    const passwordModal = $("passwordModal");

    function openPassword() {

        openModal("passwordModal");

    }

    function closePassword() {

        closeModal("passwordModal");

    }

    $("openPasswordModal")?.addEventListener("click", openPassword);

    $("closePasswordModal")?.addEventListener("click", closePassword);

    passwordModal?.addEventListener("click", e => {

        if (e.target === passwordModal) {
            closePassword();
        }

    });

       /* Password validation */

    if (!isPromoterPage) {

        $("passwordForm")?.addEventListener("submit", e => {

            e.preventDefault();

            const current = $("currentPassword").value;
            const next = $("newPassword").value;
            const confirm = $("confirmPassword").value;

            const status = $("passwordFormStatus");

            if (!current || !next || !confirm) {

                status.textContent = "Please complete all password fields.";

            } else if (next.length < 8) {

                status.textContent =
                    "Your new password must contain at least 8 characters.";

            } else if (next !== confirm) {

                status.textContent = "The new passwords do not match.";

            } else {

                status.textContent =
                    "The form is ready, but password updates are not connected to the server yet.";

            }

        });

    }

    /* Persistent appearance preferences */

    const darkToggle = $("darkModeToggle");
    const motionToggle = $("reduceMotionToggle");

    function setDark(enabled) {

        document.body.classList.toggle("rg-dark-mode", enabled);

        if (darkToggle) {
            darkToggle.checked = enabled;
        }

        try {
            localStorage.setItem(
                "rightguide-dark-mode",
                enabled ? "1" : "0"
            );
        } catch (e) {}

    }

    function setMotion(enabled) {

        document.body.classList.toggle("rg-reduce-motion", enabled);

        if (motionToggle) {
            motionToggle.checked = enabled;
        }

        try {
            localStorage.setItem(
                "rightguide-reduce-motion",
                enabled ? "1" : "0"
            );
        } catch (e) {}

    }

    let dark = false;
    let motion = false;

    try {

        dark = localStorage.getItem("rightguide-dark-mode") === "1";

        motion = localStorage.getItem("rightguide-reduce-motion") === "1";

    } catch (e) {}

    setDark(dark);
    setMotion(motion);

    darkToggle?.addEventListener("change", () => {

        setDark(darkToggle.checked);

    });

    motionToggle?.addEventListener("change", () => {

        setMotion(motionToggle.checked);

    });

    /* Escape key closes active dialogs */

    document.addEventListener("keydown", e => {

        if (e.key === "Escape") {

            document.querySelectorAll(
                ".rg-modal-backdrop:not([hidden])"
            ).forEach(modal => closeModal(modal.id));

        }

    });

})();
})();

