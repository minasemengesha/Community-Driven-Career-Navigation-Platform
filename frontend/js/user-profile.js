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
    const memberAvatar = document.getElementById("memberAvatar");
    const photoInitials = document.getElementById("photoInitials");
    const photoStatus = document.getElementById("photoStatus");
    const removePhotoButton = document.getElementById("removePhotoButton");
    let photoObjectUrl = null;
if (!isPromoterPage) {

    function getProfileInitials(name) {
        return String(name || "")
            .trim()
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map(part => part.charAt(0).toUpperCase())
            .join("") || "U";
    }

function displaySavedProfilePhoto(photoPath, profileName) {
    const initials = getProfileInitials(profileName);

    // Keep the initials updated in both avatar locations.
    photoInitials.textContent = initials;

    if (!photoPath) {
        clearPhotoPreview();
        memberAvatar.textContent = initials;
        return;
    }

    const savedPhotoPath = String(photoPath)
        .replace(/^\/+/, "")
        .replace(/^public\//, "");

    const imageUrl = "/public/" + savedPhotoPath;

    // Display the saved image in the edit modal.
    photoPreview.src = imageUrl;
    photoPreview.hidden = false;
    photoInitials.hidden = true;
    removePhotoButton.hidden = false;
    uploadPhotoButton.hidden = true;

    // Display the same image in the main profile card.
    const avatarImage = document.createElement("img");
    avatarImage.src = imageUrl;
    avatarImage.alt = "Profile photo";

    memberAvatar.replaceChildren(avatarImage);
}

    async function loadUserProfile() {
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
                throw new Error(
                    result.message || "Could not load your profile."
                );
            }

            const profile = result.data || {};
            const stats = result.stats || {};
            displaySavedProfilePhoto(profile.profilePhoto, profile.name);

            // Store the CSRF token for profile updates and photo uploads.
            window.profileCsrfToken = result.csrf_token || "";

            // Load notifications after the profile security token is available.
            loadNotifications();

            // Update the profile summary.
            document.getElementById("memberName").textContent =
                profile.name || "User";

const initials = getProfileInitials(profile.name);
photoInitials.textContent = initials;

// Update the main avatar only when no photo is displayed.
if (!memberAvatar.querySelector("img")) {
    memberAvatar.textContent = initials;
}

            document.getElementById("memberUsername").textContent =
                profile.username ? "@" + profile.username : "";

            document.getElementById("memberBio").textContent =
                profile.bio || "No introduction added yet.";

            document.getElementById("memberLocation").textContent =
                profile.location || "Location not added";

            // Format the registration date.
            const memberSince = document.getElementById("memberSince");

            if (profile.createdAt) {
                const date = new Date(
                    String(profile.createdAt).replace(" ", "T")
                );

                memberSince.textContent = Number.isNaN(date.getTime())
                    ? "Unknown"
                    : date.toLocaleDateString(undefined, {
                        year: "numeric",
                        month: "short"
                    });
            } else {
                memberSince.textContent = "Unknown";
            }

            // Populate the profile-edit form.
            document.getElementById("fullName").value =
                profile.name || "";

            document.getElementById("username").value =
                profile.username || "";

            document.getElementById("emailAddress").value =
                profile.email || "";

            document.getElementById("location").value =
                profile.location || "";

            document.getElementById("bio").value =
                profile.bio || "";

            // Populate contribution statistics.
            document.getElementById("memberPoints").textContent =
                Number(stats.points || 0).toLocaleString();

            document.getElementById("memberVotes").textContent =
                Number(stats.votes || 0).toLocaleString();

            document.getElementById("memberRecommendations").textContent =
                Number(stats.recommendations || 0).toLocaleString();

        } catch (error) {
            console.error("Profile loading error:", error);

            document.getElementById("memberName").textContent =
                "Unable to load profile";

            if (profileFormStatus) {
                profileFormStatus.textContent = error.message;
            }
        }
    }

    if (!isPromoterPage) {
        (async function initializeUserProfile() {
            try {
                const session = await window.RightGuideAuth.getSession();

                if (session.authenticated !== true) {
                    window.location.replace("../auth/login.html");
                    return;
                }

                await loadUserProfile();

            } catch (error) {
                console.error("User profile session check failed:", error);

                if (profileFormStatus) {
                    profileFormStatus.textContent =
                        "Unable to verify your login session. Please refresh and try again.";
                }
            }
        })();
    }
    // ==========================================
    // USER NOTIFICATIONS
    // ==========================================

    async function loadNotifications() {
        const notificationList =
            document.getElementById("notificationsList");

        const notificationCount =
            document.getElementById("notificationCount");

        if (!notificationList || !notificationCount) {
            return;
        }

        notificationList.setAttribute("aria-busy", "true");

        try {
            // Gets the notifications belonging to the logged-in user.
            const response = await fetch("/api/notifications", {
                method: "GET",
                credentials: "include",
                headers: {
                    "Accept": "application/json"
                }
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message || "Could not load notifications."
                );
            }

            const notifications = Array.isArray(result.notifications)
                ? result.notifications
                : [];

            const unreadCount = Number(result.unreadCount || 0);

            notificationCount.textContent = unreadCount + " new";

            notificationList.replaceChildren();

            if (notifications.length === 0) {
                const emptyMessage = document.createElement("p");

                emptyMessage.className = "notification-empty";
                emptyMessage.textContent =
                    "You're all caught up. New updates will appear here.";

                notificationList.appendChild(emptyMessage);
                return;
            }

            notifications.forEach(notification => {
                const isRead = Number(notification.isRead) === 1;

                const article = document.createElement("article");
                article.className = "notification-item";

                if (isRead) {
                    article.classList.add("is-read");
                }

                const dot = document.createElement("span");
                dot.className = "notification-dot";
                dot.setAttribute("aria-hidden", "true");

                if (isRead) {
                    dot.hidden = true;
                }

                const content = document.createElement("div");

                const title = document.createElement("h3");
                title.textContent = notification.title || "Notification";

                const message = document.createElement("p");
                message.textContent = notification.message || "";

                const time = document.createElement("time");

                if (notification.createdAt) {
                    const date = new Date(
                        String(notification.createdAt).replace(" ", "T")
                    );

                    if (!Number.isNaN(date.getTime())) {
                        time.dateTime = date.toISOString();
                        time.textContent = date.toLocaleString();
                    } else {
                        time.textContent = notification.createdAt;
                    }
                }

                content.append(title, message, time);

                article.append(dot, content);

                if (!isRead) {
                    const readButton = document.createElement("button");

                    readButton.type = "button";
                    readButton.className = "member-edit-link";
                    readButton.textContent = "Mark as read";

                    readButton.addEventListener("click", async () => {
                        await markNotificationAsRead(
                            notification.notificationId,
                            readButton
                        );
                    });

                    article.appendChild(readButton);
                }

                notificationList.appendChild(article);
            });

        } catch (error) {
            console.error("Notification loading error:", error);

            notificationList.replaceChildren();

            const errorMessage = document.createElement("p");
            errorMessage.className = "notification-error";
            errorMessage.textContent = error.message;

            notificationList.appendChild(errorMessage);

        } finally {
            notificationList.setAttribute("aria-busy", "false");
        }
    }

    async function markNotificationAsRead(notificationId, button) {
        if (!window.profileCsrfToken) {
            alert("Your security session is unavailable. Reload the page.");
            return;
        }

        button.disabled = true;
        button.textContent = "Updating...";

        try {
            const response = await fetch(
                "/api/notifications/" +
                    encodeURIComponent(notificationId) +
                    "/read",
                {
                    method: "PUT",
                    credentials: "include",
                    headers: {
                        "Accept": "application/json",
                        "X-CSRF-Token": window.profileCsrfToken
                    }
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message || "Could not update notification."
                );
            }

            await loadNotifications();

        } catch (error) {
            console.error("Notification update error:", error);
            alert(error.message);

            button.disabled = false;
            button.textContent = "Mark as read";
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
        if (!window.profileCsrfToken) {
            throw new Error("Your security session is unavailable. Reload the page and try again.");
        }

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

const profile = result.data;

// Update the profile summary.
document.getElementById("memberName").textContent =
    profile.name || "User";

const initials = getProfileInitials(profile.name);
photoInitials.textContent = initials;

// Update the main avatar only when no photo is displayed.
if (!memberAvatar.querySelector("img")) {
    memberAvatar.textContent = initials;
}

document.getElementById("memberUsername").textContent =
    profile.username ? "@" + profile.username : "";

        document.getElementById("memberLocation").textContent =
            profile.location || "Location not added";

        document.getElementById("memberBio").textContent =
            profile.bio || "No introduction added yet.";

        profileFormStatus.textContent =
            "Profile updated successfully!";

    } catch (error) {
        profileFormStatus.textContent = error.message;
        console.error("Profile update error:", error);
    }
});



    function validatePasswordConfirmation() {
        if (
            confirmPassword.value &&
            confirmPassword.value !== newPassword.value
        ) {
            confirmPassword.setCustomValidity(
                "The new passwords do not match."
            );
        } else {
            confirmPassword.setCustomValidity("");
        }
    }

    confirmPassword.addEventListener(
        "input",
        validatePasswordConfirmation
    );

    newPassword.addEventListener(
        "input",
        validatePasswordConfirmation
    );

    passwordForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        validatePasswordConfirmation();

        if (!passwordForm.reportValidity()) {
            return;
        }

        passwordFormStatus.textContent = "Updating your password...";

        try {
            if (!window.profileCsrfToken) {
                throw new Error(
                    "Your security session is unavailable. Reload the page and try again."
                );
            }

            const response = await fetch(
                API_URL + "/change-password",
                {
                    method: "PUT",
                    credentials: "include",
                    headers: {
                        "Content-Type": "application/json",
                        "Accept": "application/json",
                        "X-CSRF-Token": window.profileCsrfToken
                    },
                    body: JSON.stringify({
                        currentPassword: currentPassword.value,
                        newPassword: newPassword.value,
                        confirmPassword: confirmPassword.value
                    })
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.message || "Could not update your password."
                );
            }

            passwordForm.reset();

            passwordFormStatus.textContent =
                result.message || "Password changed successfully!";

        } catch (error) {
            passwordFormStatus.textContent = error.message;
            console.error("Password update error:", error);
        }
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
// Prepares the selected profile photo to be sent to the server.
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
photoInput.value = "";
uploadPhotoButton.hidden = true;
const avatarImage = document.createElement("img");
avatarImage.src = photoPreview.src;
avatarImage.alt = "Profile photo";

memberAvatar.replaceChildren(avatarImage);

photoStatus.textContent = "Profile photo uploaded successfully!";

    } catch (error) {
        photoStatus.textContent = error.message;
        console.error("Photo upload error:", error);

    } finally {
        uploadPhotoButton.disabled = false;
        uploadPhotoButton.textContent = "Upload Photo";
    }
});

removePhotoButton.addEventListener("click", async function () {

    // If a new image is selected but not uploaded,
    // simply cancel its local preview.
    if (photoInput.files && photoInput.files.length > 0) {
        clearPhotoPreview();
        photoInput.value = "";

        photoStatus.textContent = "Image preview removed.";
        photoStatus.classList.remove("is-error");
        return;
    }

    if (!window.profileCsrfToken) {
        photoStatus.textContent =
            "Your security session is unavailable. Reload the page.";
        return;
    }

    if (!confirm("Are you sure you want to remove your profile photo?")) {
        return;
    }

    removePhotoButton.disabled = true;
    photoStatus.textContent = "Removing your profile photo...";

    try {
        const response = await fetch(API_URL, {
            method: "DELETE",
            credentials: "include",
            headers: {
                "Accept": "application/json",
                "X-CSRF-Token": window.profileCsrfToken
            }
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.message || "Could not remove your profile photo."
            );
        }

        clearPhotoPreview();
photoInput.value = "";

const initials = getProfileInitials(
    document.getElementById("memberName").textContent
);

memberAvatar.textContent = initials;
photoInitials.textContent = initials;

        photoStatus.textContent =
            result.message || "Profile photo removed successfully.";

        photoStatus.classList.remove("is-error");

    } catch (error) {
        photoStatus.textContent = error.message;
        photoStatus.classList.add("is-error");

        console.error("Photo removal error:", error);

    } finally {
        removePhotoButton.disabled = false;
    }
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
        "Skip to your profile":"ወደ መገለጫዎ ይሂዱ",
        "Explore":"ያስሱ",
        "Recommend":"ይመክሩ",
        "Add Language":"ቋንቋ ያክሉ",
        "Promotion Center":"የማስተዋወቂያ ማዕከል",
        "Log in":"ግባ",
        "Sign up":"ይመዝገቡ",
        "Discover":"ያግኙ",
        "Explore resources":"መርጃዎችን ያስሱ",
        "Add a recommendation":"ምክረ ሀሳብ ያክሉ",
        "Add a programming language":"የፕሮግራም ቋንቋ ያክሉ",
        "Promoted channels":"የተደገፉ ቻናሎች",
        "Your account":"የእርስዎ መለያ",
        "My profile":"የእኔ መገለጫ",
        "Information & support":"መረጃ እና ድጋፍ",
        "About us":"ስለ እኛ",
        "Help Center":"የእገዛ ማዕከል",
        "Contact":"ያግኙን",
        "Privacy":"ግላዊነት",
        "Terms & Conditions":"ውሎች እና ሁኔታዎች",
        "Your profile":"የእርስዎ መገለጫ",
        "Community member":"የማህበረሰብ አባል",
        "Keep your learning profile up to date and see the difference you are making in the RightGuide community.":"የትምህርት መገለጫዎን ያዘምኑ እና በRightGuide ማህበረሰብ ውስጥ የሚያደርጉትን አስተዋፅኦ ይመልከቱ።",
        "Preview only:":"ለቅድመ እይታ ብቻ፦",
        "Profile and password changes are not saved or sent to a server. Connect account services to enable updates.":"የመገለጫ እና የይለፍ ቃል ለውጦች አልተቀመጡም። ለውጦችን ለማስቻል የመለያ አገልግሎቶችን ያገናኙ።",
        "Learner profile":"የተማሪ መገለጫ",
        "Edit profile":"መገለጫን ያርትዑ",
        "Contribution overview":"የአስተዋፅኦ አጠቃላይ እይታ",
        "Your community impact":"ለማህበረሰቡ ያደረጉት አስተዋፅኦ",
        "Your activity helps other learners find useful, trusted resources.":"እንቅስቃሴዎ ሌሎች ተማሪዎች ጠቃሚ እና ታማኝ መርጃዎችን እንዲያገኙ ይረዳል።",
        "Points earned":"ያገኙት ነጥብ",
        "Keep sharing knowledge":"እውቀትዎን ማጋራትዎን ይቀጥሉ",
        "Resources voted":"ድምጽ የሰጡባቸው መርጃዎች",
        "Your voice helps surface quality":"ድምጽዎ ጥራት ያላቸውን መርጃዎች ለማግኘት ይረዳል",
        "Recommendations":"ምክረ ሀሳቦች",
        "Resources shared with learners":"ለተማሪዎች ያጋሯቸው መርጃዎች",
        "Notifications":"ማሳወቂያዎች",
        "Stay in the loop":"ከዜናዎች ጋር ይቆዩ",
        "Updates about your profile and community activity.":"ስለ መገለጫዎ እና የማህበረሰብ እንቅስቃሴ ዝማኔዎች።",
        "Welcome to RightGuide":"ወደ RightGuide እንኳን በደህና መጡ",
        "Thanks for helping learners find their next learning resource. Complete your profile to get started.":"ተማሪዎች ቀጣዩን የትምህርት መርጃ እንዲያገኙ ስለረዱ እናመሰግናለን። ለመጀመር መገለጫዎን ያጠናቅቁ።",
        "Recently":"በቅርቡ",
        "Welcome":"እንኳን ደህና መጡ",
        "Account preferences":"የመለያ ምርጫዎች",
        "Account settings":"የመለያ ቅንብሮች",
        "Manage your account security and password preferences.":"የመለያዎን ደህንነት እና የይለፍ ቃል ምርጫዎች ያስተዳድሩ።",
        "Change password":"የይለፍ ቃል ይቀይሩ",
        "Account security":"የመለያ ደህንነት",
        "Choose a strong password that you do not use on other websites.":"በሌሎች ድረ-ገጾች ላይ ያልተጠቀሙበትን ጠንካራ የይለፍ ቃል ይምረጡ።",
        "Current password":"የአሁኑ የይለፍ ቃል",
        "New password":"አዲስ የይለፍ ቃል",
        "Use at least 8 characters.":"ቢያንስ 8 ቁምፊዎችን ይጠቀሙ።",
        "Confirm new password":"አዲሱን የይለፍ ቃል ያረጋግጡ",
        "Update password":"የይለፍ ቃልን ያዘምኑ",
        "Preview only: this form is not connected to the password-update backend yet.":"ለቅድመ እይታ ብቻ፦ ይህ ቅጽ ከይለፍ ቃል ማዘመኛ ሰርቨር ጋር አልተገናኘም።",
        "Personal information":"የግል መረጃ",
        "Profile details":"የመገለጫ ዝርዝሮች",
        "Share a little about yourself and choose how the community can identify your profile.":"ስለራስዎ ትንሽ ያጋሩ እና ማህበረሰቡ መገለጫዎን እንዴት እንዲያውቅ እንደሚፈልጉ ይምረጡ።",
        "Profile photo":"የመገለጫ ፎቶ",
        "Choose an image to preview it on this device. It will not be uploaded.":"በዚህ መሳሪያ ላይ ለማየት ምስል ይምረጡ። ወደ ሰርቨር አይላክም።",
        "Choose image":"ምስል ይምረጡ",
        "Remove image":"ምስሉን ያስወግዱ",
        "Image files only, up to 5 MB.":"እስከ 5 MB የሚደርሱ የምስል ፋይሎች ብቻ።",
        "Full name":"ሙሉ ስም",
        "Username":"የተጠቃሚ ስም",
        "Email address":"የኢሜይል አድራሻ",
        "Location":"አካባቢ",
        "optional":"አማራጭ",
        "About you":"ስለ እርስዎ",
        "A short introduction helps other learners connect with your interests.":"አጭር መግቢያ ሌሎች ተማሪዎች ከፍላጎቶችዎ ጋር እንዲገናኙ ይረዳል።",
        "Save profile":"መገለጫን ያስቀምጡ",
        "Preferences":"ምርጫዎች",
        "Settings":"ቅንብሮች",
        "Appearance":"ገጽታ",
        "Choose how RightGuide looks on this device.":"RightGuide በዚህ መሳሪያ ላይ እንዴት እንደሚታይ ይምረጡ።",
        "Dark mode":"የሌሊት ገጽታ",
        "Switch between day and night appearance.":"በቀን እና በሌሊት ገጽታ መካከል ይቀያይሩ።",
        "Display":"ማሳያ",
        "Reduce motion":"እንቅስቃሴን ይቀንሱ",
        "Reduce decorative transitions and animations.":"የማስዋቢያ እንቅስቃሴዎችን እና አኒሜሽኖችን ይቀንሱ።",
        "Settings are saved on this device.":"ቅንብሮች በዚህ መሳሪያ ላይ ይቀመጣሉ።",
        "Done":"ጨርስ",
        "About":"ስለ እኛ",
        "Help":"እገዛ",
        "Promoter Support":"ለአስተዋዋቂዎች ድጋፍ",
        "Learn together, grow together.":"አብረን እንማር፣ አብረን እናድግ።"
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

            const text = original.trim();
            const key = text.replace(/\s+/g, " ");

            if (!key) continue;

            const translated = am ? dictionary[key] : null;

            node.nodeValue = translated
                ? original.replace(text, translated)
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

