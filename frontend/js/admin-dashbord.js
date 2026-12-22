        const root = document.documentElement;
        const $ = id => document.getElementById(id);

        /* Page Settings (Dark mode, Text size, Reduce animations) */
        const settingsToggle = $('settingsToggle');
        const settingsPanel = $('settingsPanel');

        settingsToggle?.addEventListener('click', () => {
            const open = settingsPanel.hidden;
            settingsPanel.hidden = !open;
            settingsToggle.setAttribute('aria-expanded', String(open));
        });
        document.addEventListener('click', event => {
            if (settingsPanel && !event.target.closest('.settings-wrap')) {
                settingsPanel.hidden = true;
                settingsToggle?.setAttribute('aria-expanded', 'false');
            }
        });

        try {
            const theme = localStorage.getItem('rightguide-theme') || 'light';
            const font = localStorage.getItem('rightguide-font-size') || 'normal';
            const motion = localStorage.getItem('rightguide-reduce-motion') === 'true';
            root.dataset.theme = theme;
            root.dataset.fontSize = font;
            root.dataset.reduceMotion = String(motion);
            if ($('themeToggle')) $('themeToggle').checked = theme === 'dark';
            if ($('fontSizeSetting')) $('fontSizeSetting').value = font;
            if ($('motionSetting')) $('motionSetting').checked = motion;
        } catch (error) {
            root.dataset.theme = 'light';
            root.dataset.fontSize = 'normal';
            root.dataset.reduceMotion = 'false';
        }

        $('themeToggle')?.addEventListener('change', event => {
            const value = event.target.checked ? 'dark' : 'light';
            root.dataset.theme = value;
            try { localStorage.setItem('rightguide-theme', value); } catch (error) {}
        });
        $('fontSizeSetting')?.addEventListener('change', event => {
            root.dataset.fontSize = event.target.value;
            try { localStorage.setItem('rightguide-font-size', event.target.value); } catch (error) {}
        });
        $('motionSetting')?.addEventListener('change', event => {
            root.dataset.reduceMotion = String(event.target.checked);
            try { localStorage.setItem('rightguide-reduce-motion', String(event.target.checked)); } catch (error) {}
        });

        /* Admin Profile Popup Controls */
        const profileModal = $('adminProfileModal');
        const headerProfileBtn = $('headerProfileBtn');
        const drawerProfileLink = $('drawerProfileLink');
        const closeProfileBtn = $('closeProfileModalBtn');
        const profileViews = Array.from(document.querySelectorAll('.owner-profile-view'));

        function showProfileView(viewId) {
            profileViews.forEach(view => {
                view.hidden = view.id !== viewId;
            });
        }

        function openProfileModal() {
            if (!profileModal) return;
            showProfileView('profileMenuView');
            profileModal.hidden = false;
            document.body.classList.add('modal-open');
            profileModal.querySelector('.owner-profile-menu-btn')?.focus();
        }

        function closeProfileModal() {
            if (!profileModal) return;
            profileModal.hidden = true;
            document.body.classList.remove('modal-open');
        }

        headerProfileBtn?.addEventListener('click', event => {
            event.preventDefault();
            openProfileModal();
        });

        drawerProfileLink?.addEventListener('click', event => {
            event.preventDefault();
            $('menuClose')?.click();
            openProfileModal();
        });

        closeProfileBtn?.addEventListener('click', closeProfileModal);
        profileModal?.addEventListener('click', event => {
            if (event.target === profileModal) closeProfileModal();
        });

        document.querySelectorAll('[data-profile-target]').forEach(btn => {
            btn.addEventListener('click', () => {
                showProfileView(btn.getAttribute('data-profile-target'));
            });
        });

        document.querySelectorAll('[data-profile-back]').forEach(btn => {
            btn.addEventListener('click', () => {
                showProfileView('profileMenuView');
            });
        });

        document.addEventListener('keydown', event => {
            if (event.key === 'Escape' && profileModal && !profileModal.hidden) {
                closeProfileModal();
            }
        });

        /* Profile preview update & password validation */
        $('profile-form')?.addEventListener('submit', event => {
            event.preventDefault();
            const name = ($('admin-full-name')?.value || '').trim() || 'Administrator';
            const username = ($('admin-username')?.value || '').trim().replace(/^@+/, '') || 'admin.rightguide';
            if ($('profile-display-name')) $('profile-display-name').textContent = name;
            if ($('profile-display-username')) $('profile-display-username').textContent = '@' + username;
            const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0].toUpperCase()).join('') || 'AD';
            if ($('profile-initials')) $('profile-initials').textContent = initials;
            const msg = $('profile-form-message');
            if (msg) {
                msg.textContent = root.lang === 'am'
                    ? 'የመገለጫ ቅድመ-እይታ ተዘምኗል።'
                    : 'Profile preview updated.';
            }
        });

        $('password-form')?.addEventListener('submit', event => {
            event.preventDefault();
            const newPw = $('new-password')?.value || '';
            const confirmPw = $('confirm-password')?.value || '';
            const msg = $('password-form-message');
            if (!msg) return;
            if (newPw !== confirmPw) {
                msg.textContent = root.lang === 'am'
                    ? 'አዲሱ የይለፍ ቃል እና ማረጋገጫው አይመሳሰሉም።'
                    : 'New password and confirmation do not match.';
                return;
            }
            msg.textContent = root.lang === 'am'
                ? 'የይለፍ ቃል ቅርጸት ትክክል ነው (ከአስተዳዳሪ API ጋር ሲገናኝ ይቀየራል)።'
                : 'Password change validated (prototype mode until connected to the Admin API).';
            $('password-form').reset();
        });

        /* Profile image upload preview */
        (() => {
            const input = $('profile-image-input');
            const image = $('profile-image');
            const initialsEl = $('profile-initials');
            if (!input || !image || !initialsEl) return;

            let currentObjectUrl = null;
            input.addEventListener('change', () => {
                const file = input.files && input.files[0];
                if (!file) return;

                const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
                if (!allowedTypes.includes(file.type)) {
                    alert(root.lang === 'am' ? 'እባክዎ PNG፣ JPG ወይም WebP ምስል ይምረጡ።' : 'Please choose a PNG, JPG, or WebP image.');
                    input.value = '';
                    return;
                }
                if (file.size > 5 * 1024 * 1024) {
                    alert(root.lang === 'am' ? 'የመገለጫ ምስሉ 5 ሜባ ወይም ከዚያ በታች መሆን አለበት።' : 'The profile image must be 5 MB or smaller.');
                    input.value = '';
                    return;
                }

                if (currentObjectUrl) URL.revokeObjectURL(currentObjectUrl);
                currentObjectUrl = URL.createObjectURL(file);
                image.onload = () => {
                    image.hidden = false;
                    initialsEl.hidden = true;
                };
                image.onerror = () => {
                    image.hidden = true;
                    initialsEl.hidden = false;
                    alert(root.lang === 'am' ? 'የተመረጠው ምስል ሊታይ አልቻለም። እባክዎ ሌላ ፋይል ይምረጡ።' : 'The selected image could not be displayed. Please choose another file.');
                };
                image.src = currentObjectUrl;
            });
        })();

        /* Full-page English <-> Amharic translations */
        const amharicTranslations = {
            "Admin": "አስተዳዳሪ",
            "RightGuide home": "RightGuide መነሻ",
            "Main navigation": "ዋና አሰሳ",
            "Select language": "ቋንቋ ይምረጡ",
            "Page settings": "የገጽ ቅንብሮች",
            "Dark mode": "ጨለማ ሁነታ",
            "Text size": "የጽሑፍ መጠን",
            "Default": "መደበኛ",
            "Small": "ትንሽ",
            "Large": "ትልቅ",
            "Reduce animations": "እንቅስቃሴዎችን ቀንስ",
            "Exit": "ውጣ",
            "Open menu": "ምናሌ ክፈት",
            "Close menu": "ምናሌ ዝጋ",
            "Site menu": "የጣቢያ ምናሌ",
            "Dashboard": "ዳሽቦርድ",
            "Overview": "አጠቃላይ እይታ",
            "Recommendations": "ምክረ ሐሳቦች",
            "Recommend": "ምክረ",
            "Browse Boxes": "የBrowse ሳጥኖች",
            "Browse": "ማሰስ",
            "Channels": "ቻናሎች",
            "Incidents": "ችግሮች",
            "New Titles": "አዲስ ርዕሶች",
            "Titles": "ርዕሶች",
            "Languages": "ቋንቋዎች",
            "Promotions": "ማስታወቂያዎች",
            "Announcements": "ማስታወቂያዎች",
            "Announce": "ማስታወቂያዎች",
            "Static Pages": "ቋሚ ገጾች",
            "Pages": "ገጾች",
            "Audit Log": "የኦዲት መዝገብ",
            "Log": "መዝገብ",
            "Verify recommendations": "ምክረ ሐሳቦችን ያረጋግጡ",
            "Prepare browse boxes": "የBrowse ሳጥኖችን ያዘጋጁ",
            "Free promotion requests": "ነጻ የማስተዋወቂያ ጥያቄዎች",
            "Approved promotions (Step 2)": "የጸደቁ ማስተዋወቂያዎች (ደረጃ 2)",
            "Manage new titles": "አዲስ ርዕሶችን ያስተዳድሩ",
            "Manage announcements": "ማስታወቂያዎችን ያስተዳድሩ",
            "Update static pages": "ቋሚ ገጾችን ያዘምኑ",
            "Activity / audit log": "የእንቅስቃሴ / ኦዲት መዝገብ",
            "Explore": "ያስሱ",
            "Recommend": "ይምከሩ",
            "Add language": "ቋንቋ ያክሉ",
            "Promoted channels": "የተስተዋወቁ ቻናሎች",
            "Accounts": "መለያዎች",
            "Your profile": "መገለጫዎ",
            "Promotion Center": "የማስተዋወቂያ ማዕከል",
            "New promotion details": "አዲስ የማስተዋወቂያ ዝርዝሮች",
            "Submit promotion proof": "የማስተዋወቂያ ማረጋገጫ ያስገቡ",
            "Information & support": "መረጃ እና ድጋፍ",
            "Contact": "ያግኙን",
            "Privacy": "ግላዊነት",
            "About Us": "ስለ እኛ",
            "Help Center": "የእርዳታ ማዕከል",
            "Promoter Support": "የአስተዋዋቂ ድጋፍ",
            "Terms & Conditions": "ውሎች እና ሁኔታዎች",
            "Learn together. Share the resources that helped you get there.": "በጋራ ይማሩ። እዚያ ለመድረስ የረዱዎትን ምንጮች ያጋሩ።",
            "Administrator": "አስተዳዳሪ",
            "Administration dashboard": "የአስተዳደር ዳሽቦርድ",
            "Welcome, administrator": "እንኳን ደህና መጡ፣ አስተዳዳሪ",
            "Verify recommended courses, prepare Browse boxes, manage published channels, review free and approved promotions, publish new titles and announcements, resolve incidents, and update static pages.": "የተመከሩ ኮርሶችን ያረጋግጡ፣ የBrowse ሳጥኖችን ያዘጋጁ፣ የታተሙ ቻናሎችን ያስተዳድሩ፣ ነጻ እና የጸደቁ ማስተዋወቂያዎችን ይገምግሙ፣ አዲስ ርዕሶችን እና ማስታወቂያዎችን ያትሙ፣ ችግሮችን ይፍቱ እና ቋሚ ገጾችን ያዘምኑ።",
            "Demo data": "የሙከራ መረጃ",
            "Activity overview": "የእንቅስቃሴ አጠቃላይ እይታ",
            "Pending review": "ግምገማ የሚጠብቁ",
            "Channel recommendations": "የቻናል ምክረ ሐሳቦች",
            "Open incidents": "ክፍት ችግሮች",
            "Need follow-up": "ክትትል የሚያስፈልጋቸው",
            "Promotions ready": "ዝግጁ ማስታወቂያዎች",
            "Approved by support": "በድጋፍ ቡድኑ የጸደቁ",
            "Available languages": "ያሉ ቋንቋዎች",
            "In the channel directory": "በቻናል ማውጫው ውስጥ",
            "Verify recommendations & award points": "ምክረ ሐሳቦችን ያረጋግጡ እና ነጥብ ይስጡ",
            "Open the submitted link to confirm the channel or website exists and teaches the exact claimed language/course. Awarding points notifies the user.": "ቻናሉ ወይም ድር ጣቢያው መኖሩን እና የተጠቀሰውን ቋንቋ/ኮርስ በትክክል ማስተማሩን ለማረጋገጥ አገናኙን ይክፈቱ። ነጥብ መስጠት ለተጠቃሚው ያሳውቃል።",
            "pending": "በመጠባበቅ ላይ",
            "Search channels or users": "ቻናሎችን ወይም ተጠቃሚዎችን ይፈልጉ",
            "Search recommendations": "ምክረ ሐሳቦችን ይፈልጉ",
            "Filter by status": "በሁኔታ ያጣሩ",
            "All statuses": "ሁሉም ሁኔታዎች",
            "Pending": "በመጠባበቅ ላይ",
            "Approved": "ጸድቋል",
            "Rejected": "ውድቅ ተደርጓል",
            "Channel / Course Link": "ቻናል / የኮርስ አገናኝ",
            "Recommended by": "ያቀረበው",
            "Claimed language": "የተጠቀሰ ቋንቋ",
            "Submitted": "የቀረበበት ቀን",
            "Status": "ሁኔታ",
            "Verification": "ማረጋገጫ",
            "Today": "ዛሬ",
            "Yesterday": "ትላንት",
            "May 12, 2026": "ግንቦት 4፣ 2018",
            "Verify & Award +25 pts": "አረጋግጥ እና +25 ነጥብ ስጥ",
            "Deny": "ከልክል",
            "Prepare Browse Box": "የBrowse ሳጥን አዘጋጅ",
            "No recommendations match your search.": "ከፍለጋዎ ጋር የሚዛመድ ምክረ ሐሳብ የለም።",
            "Analyze resources & prepare Browse boxes": "ምንጮችን ይተንትኑ እና የBrowse ሳጥኖችን ያዘጋጁ",
            "Prepare the Browse card for any approved recommended or promoted channel/website (details, Free/Paid label, certificate availability, and language placement).": "ለጸደቁ የተመከሩ ወይም የተስተዋወቁ ቻናሎች/ድር ጣቢያዎች የBrowse ካርድ ያዘጋጁ (ዝርዝሮች፣ ነጻ/የሚከፈልበት፣ የምስክር ወረቀት እና የቋንቋ ቦታ)።",
            "Browse Directory Builder": "የBrowse ማውጫ ገንቢ",
            "Channel / website name": "የቻናል / ድር ጣቢያ ስም",
            "Resource URL": "የምንጭ URL",
            "Source origin": "የምንጭ መነሻ",
            "Recommended": "የተመከረ",
            "Promoted": "የተስተዋወቀ",
            "Resource format": "የምንጭ ዓይነት",
            "Website": "ድር ጣቢያ",
            "YouTube Channel": "የYouTube ቻናል",
            "Programming language": "የፕሮግራሚንግ ቋንቋ",
            "Access cost": "የክፍያ ሁኔታ",
            "Free": "ነጻ",
            "Paid": "የሚከፈልበት",
            "Certificate status": "የምስክር ወረቀት ሁኔታ",
            "Certificate Available": "ምስክር ወረቀት አለው",
            "No Certificate": "ምስክር ወረቀት የለውም",
            "Display rank": "የማሳያ ደረጃ",
            "Browse box description": "የBrowse ሳጥን መግለጫ",
            "Clear form": "ቅጹን አጽዳ",
            "Publish Browse Box": "የBrowse ሳጥን አትም",
            "Update Browse Box": "የBrowse ሳጥን አዘምን",
            "Published channels": "የታተሙ ቻናሎች",
            "Edit Browse box details, re-rank, pause/unpublish, or delete existing channels in the directory.": "በማውጫው ውስጥ ያሉ ቻናሎችን ዝርዝር ያስተካክሉ፣ ደረጃ ይቀይሩ፣ ያቁሙ/ያትሙ ወይም ይሰርዙ።",
            "Directory active": "ማውጫው ንቁ ነው",
            "Rank": "ደረጃ",
            "Channel": "ቻናል",
            "Format & Labels": "ዓይነት እና መለያዎች",
            "Language": "ቋንቋ",
            "Manage": "አስተዳድር",
            "Edit": "አስተካክል",
            "Delete": "ሰርዝ",
            "Published": "ታትሟል",
            "Pause channel": "ቻናሉን አቁም",
            "Paused": "ታግዷል",
            "Publish channel": "ቻናሉን አትም",
            "Free promotion requests (points-based)": "ነጻ የማስተዋወቂያ ጥያቄዎች (በነጥብ)",
            "Manually check recommendation points and accept or deny free promotion requests.": "የምክረ ሐሳብ ነጥቦችን በእጅ ይፈትሹ እና ነጻ የማስተዋወቂያ ጥያቄዎችን ይቀበሉ ወይም ይከልክሉ።",
            "Manual points check": "በእጅ የነጥብ ፍተሻ",
            "Pending review": "ግምገማ በመጠበቅ ላይ",
            "Accept (Redeem 20 pts)": "ተቀበል (20 ነጥብ ተጠቀም)",
            "Accept": "ተቀበል",
            "Accepted": "ተቀባይነት አግኝቷል",
            "Denied": "ተከልክሏል",
            "Approved promotions & Step 2 activation": "የጸደቁ ማስተዋወቂያዎች እና የደረጃ 2 ማንቃት",
            "View promotions approved by the Customer Support Agent, assign placement location and dates, and activate them on the platform.": "በደንበኛ ድጋፍ ሰራተኛ የጸደቁ ማስተዋወቂያዎችን ይመልከቱ፣ የማስቀመጫ ቦታ እና ቀናት ይመድቡ እና በመድረኩ ላይ ያንቁ።",
            "View promotions": "ማስታወቂያዎችን ይመልከቱ",
            "Homepage Feature": "የመነሻ ገጽ ማሳያ",
            "Featured Placement": "ተለይቶ የቀረበ ቦታ",
            "Language Directory": "የቋንቋ ማውጫ",
            "Activate & Place": "አንቃ እና አስቀምጥ",
            "Requires Step 1 support approval": "የደረጃ 1 የድጋፍ ፈቃድ ያስፈልጋል",
            "Offer approved by support": "ቅናሹ በድጋፍ ቡድኑ ጸድቋል",
            "Ready for Step 2 placement": "ለደረጃ 2 ማስቀመጫ ዝግጁ",
            "Awaiting support approval": "የድጋፍ ቡድኑን ፈቃድ በመጠበቅ ላይ",
            "Promotion active": "ማስታወቂያው ንቁ ነው",
            "Active": "ንቁ",
            "Manage new titles & directory languages": "አዲስ ርዕሶችን እና የማውጫ ቋንቋዎችን ያስተዳድሩ",
            "Review user-submitted title requests, prepare them, and publish them into Browse so users can vote on resources.": "በተጠቃሚዎች የቀረቡ አዲስ የርዕስ ጥያቄዎችን ይገምግሙ፣ ያዘጋጁ እና ተጠቃሚዎች ድምፅ እንዲሰጡ ወደ Browse ያትሙ።",
            "User-submitted title requests": "በተጠቃሚ የቀረቡ የርዕስ ጥያቄዎች",
            "Requested Title": "የተጠየቀ ርዕስ",
            "Requested By": "የጠየቀው",
            "Action": "እርምጃ",
            "Publish to Browse": "ወደ Browse አትም",
            "Published to Browse": "ወደ Browse ታትሟል",
            "Reject": "ውድቅ አድርግ",
            "Active directory languages": "ንቁ የማውጫ ቋንቋዎች",
            "Add a language or category": "ቋንቋ ወይም ምድብ ያክሉ",
            "e.g., Rust": "ለምሳሌ Rust",
            "Add": "አክል",
            "Remove": "አስወግድ",
            "Manage announcements & scheduling": "ማስታወቂያዎችን እና መርሐግብርን ያስተዳድሩ",
            "Create, edit, publish, archive, and schedule site-wide announcements/popups based on paid promotions or free-point duration.": "በሚከፈልባቸው ማስተዋወቂያዎች ወይም በነጻ-ነጥብ ቆይታ ላይ በመመሥረት የመድረኩን ማስታወቂያዎች/ብቅ ባዮች ይፍጠሩ፣ ያስተካክሉ፣ ያትሙ፣ ያስቀምጡ እና ያቅዱ።",
            "Site-wide popups": "የመድረክ ብቅ ባዮች",
            "Create / schedule announcement": "ማስታወቂያ ይፍጠሩ / ያቅዱ",
            "Announcement title": "የማስታወቂያ ርዕስ",
            "Linked promotion / source": "የተያያዘ ማስተዋወቂያ / ምንጭ",
            "Initial status": "የመጀመሪያ ሁኔታ",
            "Scheduled": "ታቅዷል",
            "Draft": "ረቂቅ",
            "Start date": "መጀመሪያ ቀን",
            "End date": "መጨረሻ ቀን",
            "Announcement message": "የማስታወቂያ መልዕክት",
            "Save announcement": "ማስታወቂያውን አስቀምጥ",
            "Publish now": "አሁን አትም",
            "Archive": "አስቀምጥ",
            "Archived": "ተቀምጧል",
            "System incidents": "የስርዓት ችግሮች",
            "Follow up on reported errors and mark resolved issues as complete.": "ሪፖርት የተደረጉ ስህተቶችን ይከታተሉ እና የተፈቱትን እንደተጠናቀቁ ምልክት ያድርጉ።",
            "Needs attention": "ትኩረት ያስፈልጋል",
            "Recommendation submission error": "ምክረ ሐሳብ ሲያቀርቡ የተፈጠረ ስህተት",
            "Some users see an error message after submitting a channel.": "አንዳንድ ተጠቃሚዎች ቻናል ካቀረቡ በኋላ የስህተት መልዕክት ያያሉ።",
            "Open": "ክፍት",
            "View help": "የእገዛ መረጃ",
            "Mark resolved": "እንደተፈታ ምልክት አድርግ",
            "Resolved": "ተፈትቷል",
            "Channel link unavailable": "የቻናሉ አገናኝ አይገኝም",
            "A YouTube link returns a page-not-found error during verification.": "በማረጋገጫ ጊዜ የYouTube አገናኝ ገጹ አልተገኘም የሚል ስህተት ያሳያል።",
            "Contact support": "ድጋፍን ያግኙ",
            "Manage content on non-promotion static pages (About, Help/FAQ, Contact, Privacy, and Terms).": "ከማስተዋወቂያ ውጭ ባሉ ቋሚ ገጾች (ስለ እኛ፣ እርዳታ/FAQ፣ ያግኙን፣ ግላዊነት እና ውሎች) ላይ ይዘትን ያስተዳድሩ።",
            "Excludes promotion pages": "የማስተዋወቂያ ገጾችን አያካትትም",
            "Select static page": "ቋሚ ገጽ ይምረጡ",
            "Help / FAQ": "እርዳታ / FAQ",
            "Privacy Policy": "የግላዊነት ፖሊሲ",
            "Page heading": "የገጽ ርዕስ",
            "Page content": "የገጽ ይዘት",
            "Preview mode": "የቅድመ-እይታ ሁነታ",
            "Saved (preview mode)": "ተቀምጧል (የቅድመ-እይታ ሁነታ)",
            "Save static page": "ቋሚ ገጹን አስቀምጥ",
            "Activity & audit log": "የእንቅስቃሴ እና ኦዲት መዝገብ",
            "Track moderation, point-award, Browse box, placement, announcement, and static-page actions performed.": "የማሻሻያ፣ የነጥብ ስጦታ፣ የBrowse ሳጥን፣ የማስቀመጫ፣ የማስታወቂያ እና የቋሚ ገጽ እርምጃዎችን ይከታተሉ።",
            "Audit trail": "የኦዲት መዝገብ",
            "Timestamp": "ጊዜ",
            "Target": "ዒላማ",
            "Details": "ዝርዝሮች",
            "Browse Box Published": "የBrowse ሳጥን ታትሟል",
            "Announcement Published": "ማስታወቂያ ታትሟል",
            "Admin profile": "የአስተዳዳሪ መገለጫ",
            "Go to admin profile": "ወደ አስተዳዳሪ መገለጫ ይሂዱ",
            "Close admin profile dialog": "የአስተዳዳሪ መገለጫ መስኮቱን ዝጋ",
            "Admin profile options": "የአስተዳዳሪ መገለጫ አማራጮች",
            "Manage your account information and profile image.": "የመለያ መረጃዎን እና የመገለጫ ምስልዎን ያስተዳድሩ።",
            "Current profile": "የአሁኑ መገለጫ",
            "View your account information and profile image": "የመለያ መረጃዎን እና የመገለጫ ምስልዎን ይመልከቱ",
            "Profile update": "መገለጫ አዘምን",
            "Edit your full name and username": "ሙሉ ስምዎን እና የተጠቃሚ ስምዎን ያስተካክሉ",
            "Password change": "የይለፍ ቃል ቀይር",
            "Use your current password and choose a new one": "የአሁኑን የይለፍ ቃልዎን ይጠቀሙ እና አዲስ ይምረጡ",
            "← Back to options": "← ወደ አማራጮች ተመለስ",
            "Choose profile image": "የመገለጫ ምስል ይምረጡ",
            "PNG, JPG, or WebP · maximum 5 MB": "PNG፣ JPG ወይም WebP · ከፍተኛው 5 ሜባ",
            "Image is a local preview until profile storage is connected.": "የመገለጫ ማከማቻ እስኪገናኝ ድረስ ምስሉ የአካባቢ ቅድመ-እይታ ነው።",
            "Full name": "ሙሉ ስም",
            "Username": "የተጠቃሚ ስም",
            "Update profile preview": "የመገለጫ ቅድመ-እይታ አዘምን",
            "Change password": "የይለፍ ቃል ይቀይሩ",
            "Use your current password and choose a new one.": "የአሁኑን የይለፍ ቃልዎን ይጠቀሙ እና አዲስ ይምረጡ።",
            "Current password": "የአሁኑ የይለፍ ቃል",
            "New password": "አዲስ የይለፍ ቃል",
            "Confirm new password": "አዲሱን የይለፍ ቃል ያረጋግጡ",
            "Validate password change": "የይለፍ ቃል ለውጥን ያረጋግጡ",
            "Password changes are validated locally until the Admin API is connected.": "የአስተዳዳሪ API እስኪገናኝ ድረስ የይለፍ ቃል ለውጦች በአካባቢው ይረጋገጣሉ።",
            "© 2026 RightGuide · Learn together, grow together.": "© 2026 RightGuide · በጋራ ይማሩ፣ በጋራ ያድጉ።",
            "Footer navigation": "የግርጌ አሰሳ",
            "About": "ስለ እኛ",
            "Help": "እርዳታ"
        };

        const normalizedAm = Object.fromEntries(
            Object.entries(amharicTranslations).map(([k, v]) => [k.replace(/\s+/g, ' ').trim(), v])
        );
        const normalizedEn = Object.fromEntries(
            Object.entries(normalizedAm).map(([english, amharic]) => [amharic, english])
        );

        function translate(value, language) {
            const clean = value.replace(/\s+/g, ' ').trim();
            const pointMessage = clean.match(/^Recommendation verified\. User receives (\d+) points and notification\.$/);
            if (pointMessage && language === "am") {
                return `ምክረ ሐሳቡ ተረጋግጧል። ተጠቃሚው ${pointMessage[1]} ነጥብ እና ማሳወቂያ ያገኛል።`;
            }
            if (language === "am") return normalizedAm[clean] || value;
            return normalizedEn[clean] || value;
        }

        function setLanguage(language) {
            const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
                acceptNode(node) {
                    const parentTag = node.parentElement?.tagName;
                    if (parentTag === 'SCRIPT' || parentTag === 'STYLE') return NodeFilter.FILTER_REJECT;
                    return NodeFilter.FILTER_ACCEPT;
                }
            });
            let textNode;
            while ((textNode = walker.nextNode())) {
                const original = textNode.nodeValue.replace(/\s+/g, ' ').trim();
                if (!original) continue;
                const leading = textNode.nodeValue.match(/^\s*/)[0];
                const trailing = textNode.nodeValue.match(/\s*$/)[0];
                const translated = translate(original, language);
                if (translated !== original) {
                    textNode.nodeValue = `${leading}${translated}${trailing}`;
                }
            }

            document.querySelectorAll("[aria-label], [placeholder], [title]").forEach((element) => {
                ["aria-label", "placeholder", "title"].forEach((attribute) => {
                    if (element.hasAttribute(attribute)) {
                        const current = element.getAttribute(attribute);
                        const next = translate(current, language);
                        if (next !== current) element.setAttribute(attribute, next);
                    }
                });
            });

            document.querySelectorAll("[data-language-name]").forEach((button) => {
                button.setAttribute(
                    "aria-label",
                    `${translate("Remove", language)} ${button.dataset.languageName}`
                );
            });

            document.documentElement.lang = language;
            document.title = language === "am" ? "የአስተዳደር ዳሽቦርድ | RightGuide" : "Admin dashboard | RightGuide";
            const metaDesc = document.querySelector('meta[name="description"]');
            if (metaDesc) {
                metaDesc.content = language === "am" ? "የRightGuide አስተዳደር ዳሽቦርድ።" : "RightGuide administration dashboard.";
            }
            const currentDateEl = document.getElementById("current-date");
            if (currentDateEl) {
                currentDateEl.textContent = new Intl.DateTimeFormat(
                    language === "am" ? "am-ET" : "en-US",
                    { dateStyle: "long" }
                ).format(new Date());
            }
            const selector = document.getElementById("languageSelector");
            if (selector) selector.value = language;
            updateRecommendationCounts();
            updatePromotionCount();
            if (toast && !toast.hidden && toast.dataset.message) {
                toast.textContent = translate(toast.dataset.message, language);
            }
        }

        const toast = document.getElementById("admin-toast");
        let toastTimer;

        function showToast(message) {
            toast.dataset.message = message;
            toast.textContent = translate(message, document.documentElement.lang);
            toast.hidden = false;
            window.clearTimeout(toastTimer);
            toastTimer = window.setTimeout(() => {
                toast.hidden = true;
            }, 4200);
        }

        function addAuditLog(action, badgeClass, target, details) {
            const tbody = document.getElementById("audit-log-body");
            if (!tbody) return;
            const now = new Date();
            const stamp = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td>Today · ${stamp}</td>
                <td>${document.getElementById("profile-display-name")?.textContent || "Administrator"}</td>
                <td><span class="rg-badge ${badgeClass}"></span></td>
                <td></td>
                <td></td>
            `;
            tr.querySelector(".rg-badge").textContent = action;
            tr.children[3].textContent = target;
            tr.children[4].textContent = details;
            tbody.prepend(tr);
        }

        function updateRecommendationCounts() {
            const pending = document.querySelectorAll('#recommendation-rows tr[data-status="pending"]').length;
            document.getElementById("pending-count").textContent = pending;
            document.getElementById("recommendation-status").textContent =
                `${pending} ${translate("pending", document.documentElement.lang)}`;
        }

        function updateIncidentCount() {
            const open = document.querySelectorAll('#incident-list [data-incident="open"]').length;
            document.getElementById("incident-count").textContent = open;
        }

        function updatePromotionCount() {
            const ready = document.querySelectorAll('#promotion-list [data-promotion="ready"]').length;
            document.getElementById("promotion-count").textContent = ready;
        }

        function addLanguageToSystem(name) {
            const existing = [...document.querySelectorAll("#language-list li")]
                .some((item) => item.firstChild.textContent.trim().toLowerCase() === name.toLowerCase());
            if (existing) return false;

            const item = document.createElement("li");
            const removeButton = document.createElement("button");
            removeButton.type = "button";
            removeButton.dataset.action = "remove-language";
            removeButton.dataset.languageName = name;
            removeButton.setAttribute("aria-label", `${translate("Remove", document.documentElement.lang)} ${name}`);
            removeButton.textContent = "×";
            item.append(document.createTextNode(`${name} `), removeButton);
            document.getElementById("language-list").append(item);

            const browseLangSelect = document.getElementById("browse-language");
            if (browseLangSelect && ![...browseLangSelect.options].some(opt => opt.value.toLowerCase() === name.toLowerCase())) {
                const option = document.createElement("option");
                option.value = name;
                option.textContent = name;
                browseLangSelect.append(option);
            }

            document.getElementById("language-count").textContent =
                document.querySelectorAll("#language-list li").length;
            return true;
        }

        function renumberChannelRanks() {
            const rows = [...document.querySelectorAll("#channel-rows tr")];
            rows.forEach((row, index) => {
                const rank = index + 1;
                row.dataset.rank = String(rank);
                const cell = row.querySelector('[data-role="rank"]');
                if (cell) cell.textContent = `#${rank}`;
            });
        }

        async function loadBrowseResources() {
    const tbody = document.getElementById("channel-rows");

    if (!tbody) return;

    tbody.innerHTML = `
        <tr>
            <td colspan="6">Loading Browse resources...</td>
        </tr>
    `;

    try {
        const response = await fetch("/api/admin/resources", {
            method: "GET",
            headers: {
                "Accept": "application/json"
            },
            credentials: "same-origin"
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Could not load resources.");
        }

        tbody.replaceChildren();

        if (!result.data || result.data.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="6">No Browse resources found.</td>
                </tr>
            `;
            return;
        }

        result.data.forEach((resource, index) => {
            const row = document.createElement("tr");

            const type = resource.resourceType === "youtube_channel"
                ? "YouTube Channel"
                : "Website";

            const source = resource.sourceOrigin === "promoted"
                ? "Promoted"
                : "Recommended";

            const access = resource.accessType === "paid"
                ? "Paid"
                : "Free";

            const certificate = resource.certificateStatus === "available"
                ? "Certificate Available"
                : "No Certificate";

            const status = resource.resourceStatus;

            const statusLabels = {
                published: "Published",
                pending: "Pending",
                rejected: "Rejected",
                archived: "Archived"
            };

            const isPublished = status === "published";

            const rank = resource.resourceRank || index + 1;

            row.dataset.channelId = String(resource.resourceId);
            row.dataset.channel = isPublished ? "active" : "paused";
            row.dataset.title = resource.title;
            row.dataset.url = resource.resourceUrl;
            row.dataset.source = source;
            row.dataset.type = type;
            row.dataset.language = String(resource.topicId);
            row.dataset.category = String(resource.categoryId);
            row.dataset.access = access;
            row.dataset.certificate = certificate;
            row.dataset.rank = String(rank);
            row.dataset.description = resource.description || "";

            const shortUrl = resource.resourceUrl
                .replace(/^https?:\/\/(www\.)?/i, "")
                .replace(/\/$/, "");

            row.innerHTML = `
                <td data-role="rank">#${rank}</td>
                <td>
                    <strong></strong>
                    <span class="admin-inline-note"></span>
                </td>
                <td>
                    <div class="admin-badge-stack">
                        <span class="rg-badge rg-badge--info"></span>
                        <span class="rg-badge ${access === "Free"
                            ? "rg-badge--success"
                            : "rg-badge--warning"}"></span>
                        <span class="rg-badge ${certificate === "Certificate Available"
                            ? "rg-badge--info"
                            : "rg-badge--warning"}"></span>
                    </div>
                </td>
                <td></td>
                <td>
                    <span class="rg-badge ${
                        isPublished
                            ? "rg-badge--success"
                            : "rg-badge--warning"
                    }" data-role="status"></span>
                </td>
                <td>
                    <div class="admin-table-actions">
                        <button class="rg-btn rg-btn-secondary" type="button"
                            data-action="move-channel-up" aria-label="Move up">↑</button>
                        <button class="rg-btn rg-btn-secondary" type="button"
                            data-action="move-channel-down" aria-label="Move down">↓</button>
                        <button class="rg-btn rg-btn-secondary" type="button"
                            data-action="edit-channel">
                            ${translate("Edit", document.documentElement.lang)}
                        </button>
                        <button class="rg-btn rg-btn-secondary" type="button"
                            data-action="toggle-channel">
                            ${translate(
                                isPublished ? "Pause channel" : "Publish channel",
                                document.documentElement.lang
                            )}
                        </button>
                        <button class="rg-btn rg-btn-secondary" type="button"
                            data-action="delete-channel">
                            ${translate("Delete", document.documentElement.lang)}
                        </button>
                    </div>
                </td>
            `;

            row.children[1].querySelector("strong").textContent = resource.title;
            row.children[1].querySelector(".admin-inline-note").textContent = shortUrl;

            const badges = row.children[2].querySelectorAll(".rg-badge");

            badges[0].textContent = translate(type, document.documentElement.lang);
            badges[1].textContent = translate(access, document.documentElement.lang);
            badges[2].textContent = translate(certificate, document.documentElement.lang);

            row.children[3].textContent = resource.topicName || "";

            row.querySelector('[data-role="status"]').textContent =
                translate(statusLabels[status] || status, document.documentElement.lang);

            tbody.appendChild(row);
        });

    } catch (error) {
        console.error("Browse Resources Loading Error:", error);

        tbody.innerHTML = `
            <tr>
                <td colspan="6">Could not load Browse resources. Please refresh.</td>
            </tr>
        `;
    }
}

loadBrowseResources();

        function filterRecommendations() {
            const query = document.getElementById("recommendation-search").value.trim().toLowerCase();
            const status = document.getElementById("recommendation-filter").value;
            const rows = [...document.querySelectorAll("#recommendation-rows tr")];
            let visible = 0;

            rows.forEach((row) => {
                const matchesQuery = row.textContent.toLowerCase().includes(query);
                const matchesStatus = status === "all" || row.dataset.status === status;
                row.hidden = !matchesQuery || !matchesStatus;
                if (!row.hidden) visible += 1;
            });

            document.getElementById("recommendation-empty").hidden = visible > 0;
        }

        async function loadRecommendations() {
    const rowsContainer = document.getElementById("recommendation-rows");
    const emptyMessage = document.getElementById("recommendation-empty");

    if (!rowsContainer || !emptyMessage) return;

    rowsContainer.innerHTML = `
        <tr>
            <td colspan="6" class="admin-empty">Loading recommendations...</td>
        </tr>
    `;

    try {
        const response = await fetch("/api/admin/recommendations", {
            method: "GET",
            headers: {
                "Accept": "application/json"
            },
            credentials: "same-origin"
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(
                result.message || "Unable to load recommendations."
            );
        }

        rowsContainer.innerHTML = "";

        const recommendations = Array.isArray(result.data)
            ? result.data
            : [];

        if (recommendations.length === 0) {
            emptyMessage.textContent = "No pending recommendations found.";
            emptyMessage.hidden = false;
            updateRecommendationCounts();
            return;
        }

        emptyMessage.hidden = true;

        recommendations.forEach(function (item) {
            const row = document.createElement("tr");

            const title = item.submittedTitle || "Untitled resource";
            const url = item.submittedUrl || "";
            const language = item.topicName || "Not specified";
            const submitter = item.submitterName || "Unknown user";
            const submittedDate = item.submittedAt
                ? new Date(item.submittedAt.replace(" ", "T")).toLocaleDateString()
                : "Unknown";

            row.dataset.recommendationId = item.recommendationId;
            row.dataset.status = item.recommendationStatus;
            row.dataset.title = title;
            row.dataset.url = url;
            row.dataset.language = language;

            const titleCell = document.createElement("td");
            const titleElement = document.createElement("strong");
            titleElement.textContent = title;

            const linkNote = document.createElement("span");
            linkNote.className = "admin-inline-note";

            const link = document.createElement("a");
            link.textContent = url || "No URL provided";

            if (url) {
                link.href = url;
                link.target = "_blank";
                link.rel = "noopener noreferrer";
            }

            linkNote.appendChild(link);
            titleCell.append(titleElement, linkNote);

            const submitterCell = document.createElement("td");
            submitterCell.textContent = submitter;

            const languageCell = document.createElement("td");
            languageCell.textContent = language;

            const dateCell = document.createElement("td");
            dateCell.textContent = submittedDate;

            const statusCell = document.createElement("td");
            const statusBadge = document.createElement("span");
            statusBadge.dataset.role = "status";
            statusBadge.className = "rg-badge rg-badge--warning";
            statusBadge.textContent = item.recommendationStatus;
            statusCell.appendChild(statusBadge);

            const actionCell = document.createElement("td");
            const actions = document.createElement("div");
            actions.className = "admin-table-actions";

            if (item.recommendationStatus === "pending") {
                actions.innerHTML = `
                    <button class="rg-btn rg-btn-primary"
                            type="button"
                            data-action="approve-recommendation"
                            data-points="25">
                        Verify &amp; Award +25 pts
                    </button>
                    <button class="rg-btn rg-btn-secondary"
                            type="button"
                            data-action="reject-recommendation">
                        Deny
                    </button>
                `;
            } else {
                actions.textContent = "Already reviewed";
            }

            actionCell.appendChild(actions);

            row.append(
                titleCell,
                submitterCell,
                languageCell,
                dateCell,
                statusCell,
                actionCell
            );

            rowsContainer.appendChild(row);
        });

        updateRecommendationCounts();
        filterRecommendations();

    } catch (error) {
        console.error("Recommendation loading error:", error);

        rowsContainer.innerHTML = "";
        emptyMessage.textContent = "Unable to load recommendations. Please refresh the page.";
        emptyMessage.hidden = false;
    }
}

        let initialLanguage = "en";
        try {
            const savedLang = localStorage.getItem("rightguide-language");
            if (savedLang === "am" || savedLang === "en") initialLanguage = savedLang;
        } catch (error) {}

        document.getElementById("languageSelector").addEventListener("change", (event) => {
            const nextLang = event.currentTarget.value === "am" ? "am" : "en";
            setTimeout(() => setLanguage(nextLang), 0);
            try { localStorage.setItem("rightguide-language", nextLang); } catch (error) {}
        });

        setLanguage(initialLanguage);
        window.addEventListener("DOMContentLoaded", () => {
            if (initialLanguage === "am") setLanguage("am");
        });

        document.getElementById("recommendation-search").addEventListener("input", filterRecommendations);
        document.getElementById("recommendation-filter").addEventListener("change", filterRecommendations);

        /* Static page sample content switcher */
        const staticPageContents = {
            about: {
                heading: "About RightGuide",
                body: "RightGuide helps learners discover trusted programming websites and YouTube channels ranked by community feedback."
            },
            help: {
                heading: "Help Center & FAQ",
                body: "Browse programming languages, vote once per resource, and submit verified channels to earn points toward free promotions."
            },
            contact: {
                heading: "Contact RightGuide",
                body: "Have a question about learning resources or platform feedback? Reach out to our team through the support channels listed below."
            },
            privacy: {
                heading: "Privacy Policy",
                body: "RightGuide protects user credentials and limits guest session tokens strictly to voting and recommendation anti-spam checks."
            },
            terms: {
                heading: "Terms & Conditions",
                body: "All submitted educational resources must remain safe, accurate, and clearly labeled as free or paid."
            }
        };

        document.getElementById("static-page-select")?.addEventListener("change", (event) => {
            const data = staticPageContents[event.target.value];
            if (!data) return;
            document.getElementById("static-page-heading").value = data.heading;
            document.getElementById("static-page-body").value = data.body;
            document.getElementById("static-page-status").textContent = translate("Preview mode", document.documentElement.lang);
        });

        document.getElementById("static-page-form")?.addEventListener("submit", (event) => {
            event.preventDefault();
            const key = document.getElementById("static-page-select").value;
            const heading = document.getElementById("static-page-heading").value.trim();
            const body = document.getElementById("static-page-body").value.trim();
            staticPageContents[key] = { heading, body };
            document.getElementById("static-page-status").textContent = translate("Saved (preview mode)", document.documentElement.lang);
            addAuditLog("Static Page Updated", "rg-badge--info", key.toUpperCase(), `Updated static page "${heading}".`);
            showToast(`Static page "${heading}" updated in preview.`);
        });

        /* Browse Box Preparation Form */
const browseForm = document.getElementById("browse-box-form");

browseForm?.addEventListener("submit", async (event) => {
    event.preventDefault();

    const editId = document.getElementById("browse-edit-id").value;

    // Editing is not yet connected to the database.
    if (editId) {
        showToast("Editing Browse Boxes will be available after the update API is implemented.");
        return;
    }

    const title = document.getElementById("browse-title").value.trim();
    const url = document.getElementById("browse-url").value.trim();
    const source = document.getElementById("browse-source").value;
    const type = document.getElementById("browse-type").value;
    const topicId = document.getElementById("browse-language").value;
    const categoryId = document.getElementById("browse-category").value;
    const access = document.getElementById("browse-access").value;
    const certificate = document.getElementById("browse-certificate").value;
    const rank = parseInt(document.getElementById("browse-rank").value, 10);
    const description = document.getElementById("browse-description").value.trim();

    const resourceData = {
        title: title,
        resourceUrl: url,
        sourceOrigin: source.toLowerCase(),
        resourceType: type === "YouTube Channel"
            ? "youtube_channel"
            : "website",
        topicId: Number(topicId),
        categoryId: Number(categoryId),
        accessType: access.toLowerCase(),
        certificateStatus: certificate === "Certificate Available"
            ? "available"
            : "unavailable",
        resourceRank: rank,
        description: description
    };

    const submitButton = document.getElementById("browse-submit-btn");

    try {
        submitButton.disabled = true;
        submitButton.textContent = "Publishing...";

        const response = await fetch("/api/admin/resources", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Accept": "application/json"
            },
            credentials: "same-origin",
            body: JSON.stringify(resourceData)
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Failed to publish Browse Box.");
        }

        // Create the table row only after successful database insertion.
        const shortUrl = url
            .replace(/^https?:\/\/(www\.)?/i, "")
            .replace(/\/$/, "");

        const certBadgeClass = certificate === "Certificate Available"
            ? "rg-badge--info"
            : "rg-badge--warning";

        const accessBadgeClass = access === "Free"
            ? "rg-badge--success"
            : "rg-badge--warning";

        const targetRow = document.createElement("tr");

        targetRow.dataset.channelId = String(result.resourceId);
        targetRow.dataset.channel = "active";
        targetRow.dataset.title = title;
        targetRow.dataset.url = url;
        targetRow.dataset.source = source;
        targetRow.dataset.type = type;
        targetRow.dataset.language = topicId;
        targetRow.dataset.category = categoryId;
        targetRow.dataset.access = access;
        targetRow.dataset.certificate = certificate;
        targetRow.dataset.rank = String(rank);
        targetRow.dataset.description = description;

        targetRow.innerHTML = `
            <td data-role="rank">#${rank}</td>
            <td>
                <strong></strong>
                <span class="admin-inline-note"></span>
            </td>
            <td>
                <div class="admin-badge-stack">
                    <span class="rg-badge rg-badge--info"></span>
                    <span class="rg-badge ${accessBadgeClass}"></span>
                    <span class="rg-badge ${certBadgeClass}"></span>
                </div>
            </td>
            <td></td>
            <td>
                <span class="rg-badge rg-badge--success" data-role="status">
                    ${translate("Published", document.documentElement.lang)}
                </span>
            </td>
            <td>
                <div class="admin-table-actions">
                    <button class="rg-btn rg-btn-secondary" type="button"
                        data-action="move-channel-up" aria-label="Move up">↑</button>
                    <button class="rg-btn rg-btn-secondary" type="button"
                        data-action="move-channel-down" aria-label="Move down">↓</button>
                    <button class="rg-btn rg-btn-secondary" type="button"
                        data-action="edit-channel">
                        ${translate("Edit", document.documentElement.lang)}
                    </button>
                    <button class="rg-btn rg-btn-secondary" type="button"
                        data-action="toggle-channel">
                        ${translate("Pause channel", document.documentElement.lang)}
                    </button>
                    <button class="rg-btn rg-btn-secondary" type="button"
                        data-action="delete-channel">
                        ${translate("Delete", document.documentElement.lang)}
                    </button>
                </div>
            </td>
        `;

        targetRow.children[1].querySelector("strong").textContent = title;
        targetRow.children[1].querySelector(".admin-inline-note").textContent = shortUrl;

        const badges = targetRow.children[2].querySelectorAll(".rg-badge");

        badges[0].textContent = translate(type, document.documentElement.lang);
        badges[1].textContent = translate(access, document.documentElement.lang);
        badges[2].textContent = translate(certificate, document.documentElement.lang);

        targetRow.children[3].textContent =
            document.getElementById("browse-language")
                .selectedOptions[0].textContent;

        document.getElementById("channel-rows").append(targetRow);

        renumberChannelRanks();

        browseForm.reset();
        document.getElementById("browse-edit-id").value = "";

        addAuditLog(
            "Browse Box Published",
            "rg-badge--success",
            title,
            `${source} · ${type} · ${access} · ${certificate}`
        );

        showToast(result.message);

    } catch (error) {
        console.error("Browse Box Publishing Error:", error);
        showToast(error.message || "Could not publish Browse Box.");

    } finally {
        submitButton.disabled = false;
        submitButton.textContent = translate(
            "Publish Browse Box",
            document.documentElement.lang
        );
    }
});

document.getElementById("browse-reset-btn")?.addEventListener("click", () => {
    document.getElementById("browse-edit-id").value = "";

    document.getElementById("browse-submit-btn").textContent = translate(
        "Publish Browse Box",
        document.documentElement.lang
    );
});

        /* Announcement Creation Form */
        document.getElementById("announcement-form")?.addEventListener("submit", (event) => {
            event.preventDefault();
            const title = document.getElementById("ann-title").value.trim();
            const linked = document.getElementById("ann-linked").value;
            const status = document.getElementById("ann-status").value;
            const start = document.getElementById("ann-start").value;
            const end = document.getElementById("ann-end").value;

            const badgeClass = status === "Published" ? "rg-badge--success" : (status === "Scheduled" ? "rg-badge--info" : "rg-badge--warning");
            const article = document.createElement("article");
            article.className = "admin-card admin-promo";
            article.dataset.annStatus = status.toLowerCase();
            article.innerHTML = `
                <div>
                    <h3></h3>
                    <p></p>
                    <div class="admin-item-meta">
                        <span class="rg-badge ${badgeClass}" data-role="status"></span>
                        <span>${start} – ${end}</span>
                    </div>
                </div>
                <div class="admin-item-actions">
                    ${status !== "Published" ? `<button class="rg-btn rg-btn-primary" type="button" data-action="publish-announcement">${translate("Publish now", document.documentElement.lang)}</button>` : ""}
                    <button class="rg-btn rg-btn-secondary" type="button" data-action="archive-announcement">${translate("Archive", document.documentElement.lang)}</button>
                </div>
            `;
            article.querySelector("h3").textContent = title;
            article.querySelector("p").textContent = linked;
            article.querySelector('[data-role="status"]').textContent = translate(status, document.documentElement.lang);
            document.getElementById("announcement-list").prepend(article);

            addAuditLog(`Announcement ${status}`, badgeClass, title, `${linked} (${start} – ${end})`);
            event.target.reset();
            showToast(`Announcement "${title}" saved as ${status}.`);
        });

        /* Global Button Action Delegator */
        document.addEventListener("click", (event) => {
            const button = event.target.closest("[data-action]");
            if (!button || button.disabled) return;

            const action = button.dataset.action;

if (action === "approve-recommendation" || action === "reject-recommendation") {
    const row = button.closest("tr");

    if (!row || row.dataset.status !== "pending") return;

    const approved = action === "approve-recommendation";
    const title = row.dataset.title || "Resource";
    const recommendationId = row.dataset.recommendationId;

    if (!recommendationId) {
        showToast("Recommendation ID is missing.");
        return;
    }

    const actionButtons = row.querySelectorAll(
        'button[data-action="approve-recommendation"], button[data-action="reject-recommendation"]'
    );

    actionButtons.forEach((actionButton) => {
        actionButton.disabled = true;
    });

    showToast(approved
        ? "Approving recommendation..."
        : "Rejecting recommendation..."
    );

    (async function () {
        try {
            const response = await fetch(
                `/api/admin/recommendations/${encodeURIComponent(recommendationId)}/review`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json",
                        "Accept": "application/json"
                    },
                    credentials: "same-origin",
                    body: JSON.stringify({
                        decision: approved ? "approved" : "rejected"
                    })
                }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || "Unable to review recommendation."
                );
            }

            const finalStatus = approved ? "approved" : "rejected";
            row.dataset.status = finalStatus;

            const badge = row.querySelector('[data-role="status"]');

            if (badge) {
                badge.className = `rg-badge ${
                    approved ? "rg-badge--success" : "rg-badge--danger"
                }`;
                badge.textContent = translate(
                    approved ? "Approved" : "Rejected",
                    document.documentElement.lang
                );
            }

            actionButtons.forEach((actionButton) => {
                actionButton.disabled = true;
            });

            updateRecommendationCounts();
            filterRecommendations();

            const rewarded = Boolean(result.data && result.data.rewarded);

            addAuditLog(
                approved ? "Points Awarded" : "Recommendation Denied",
                approved ? "rg-badge--success" : "rg-badge--danger",
                title,
                approved
                    ? (rewarded
                        ? "Verified recommendation; awarded 25 points and sent notification."
                        : "Verified recommendation; no registered-user points awarded.")
                    : "Denied recommendation; no points awarded."
            );

            showToast(
                approved
                    ? (rewarded
                        ? "Recommendation approved. 25 points awarded and notification sent."
                        : "Recommendation approved successfully.")
                    : "Recommendation rejected successfully."
            );

        } catch (error) {
            console.error("Recommendation review error:", error);

            actionButtons.forEach((actionButton) => {
                actionButton.disabled = false;
            });

            showToast(error.message || "Review failed. Please try again.");
        }
    })();
}

            if (action === "prefill-browse") {
                const holder = button.closest("[data-title]");
                if (!holder) return;
                document.getElementById("browse-edit-id").value = "";
                document.getElementById("browse-title").value = holder.dataset.title || "";
                document.getElementById("browse-url").value = holder.dataset.url || "";
                document.getElementById("browse-language").value = holder.dataset.language || "JavaScript";
                document.getElementById("browse-type").value = holder.dataset.type || "Website";
                document.getElementById("browse-source").value = holder.hasAttribute("data-promotion") || holder.hasAttribute("data-free-promo") ? "Promoted" : "Recommended";
                document.getElementById("browse-submit-btn").textContent = translate("Publish Browse Box", document.documentElement.lang);
                document.getElementById("browse-prep").scrollIntoView({ behavior: "smooth" });
                document.getElementById("browse-description").focus();
                showToast(`Loaded "${holder.dataset.title}" into Browse Box Builder.`);
            }

            if (action === "edit-channel") {
                const row = button.closest("tr");
                document.getElementById("browse-edit-id").value = row.dataset.channelId || "";
                document.getElementById("browse-title").value = row.dataset.title || "";
                document.getElementById("browse-url").value = row.dataset.url || "";
                document.getElementById("browse-source").value = row.dataset.source || "Recommended";
                document.getElementById("browse-type").value = row.dataset.type || "Website";
                document.getElementById("browse-language").value = row.dataset.language || "JavaScript";
                document.getElementById("browse-category").value = row.dataset.category || "1";
                document.getElementById("browse-access").value = row.dataset.access || "Free";
                document.getElementById("browse-certificate").value = row.dataset.certificate || "Certificate Available";
                document.getElementById("browse-rank").value = row.dataset.rank || "1";
                document.getElementById("browse-description").value = row.dataset.description || "";
                document.getElementById("browse-submit-btn").textContent = translate("Update Browse Box", document.documentElement.lang);
                document.getElementById("browse-prep").scrollIntoView({ behavior: "smooth" });
                showToast(`Editing "${row.dataset.title}".`);
            }

            if (action === "move-channel-up" || action === "move-channel-down") {
                const row = button.closest("tr");
                const tbody = row.parentElement;
                if (action === "move-channel-up" && row.previousElementSibling) {
                    tbody.insertBefore(row, row.previousElementSibling);
                } else if (action === "move-channel-down" && row.nextElementSibling) {
                    tbody.insertBefore(row.nextElementSibling, row);
                }
                renumberChannelRanks();
                addAuditLog("Channel Re-ranked", "rg-badge--info", row.dataset.title || "Channel", `Updated display rank to #${row.dataset.rank}.`);
                showToast(`Updated rank for "${row.dataset.title}" to #${row.dataset.rank}.`);
            }

            if (action === "toggle-channel") {
                const channel = button.closest("[data-channel]");
                const active = channel.dataset.channel !== "active";
                channel.dataset.channel = active ? "active" : "paused";
                const badge = channel.querySelector('[data-role="status"]');
                badge.className = `rg-badge ${active ? "rg-badge--success" : "rg-badge--warning"}`;
                badge.textContent = translate(active ? "Published" : "Paused", document.documentElement.lang);
                button.className = `rg-btn ${active ? "rg-btn-secondary" : "rg-btn-primary"}`;
                button.textContent = translate(active ? "Pause channel" : "Publish channel", document.documentElement.lang);
                addAuditLog(active ? "Channel Published" : "Channel Paused", active ? "rg-badge--success" : "rg-badge--warning", channel.dataset.title || "Channel", `Channel status changed.`);
                showToast(active ? "Channel published in this view." : "Channel paused in this view.");
            }

            if (action === "delete-channel") {
                const row = button.closest("tr");
                const title = row.dataset.title || "Channel";
                row.remove();
                renumberChannelRanks();
                addAuditLog("Channel Deleted", "rg-badge--danger", title, "Removed channel from published directory.");
                showToast(`Deleted "${title}" from directory.`);
            }

            if (action === "accept-free-promo" || action === "deny-free-promo") {
                const card = button.closest("[data-free-promo]");
                if (!card) return;
                const accepted = action === "accept-free-promo";
                const title = card.dataset.title || "Free Promotion";
                card.dataset.freePromo = accepted ? "accepted" : "denied";
                const badge = card.querySelector('[data-role="status"]');
                badge.className = `rg-badge ${accepted ? "rg-badge--success" : "rg-badge--danger"}`;
                badge.textContent = translate(accepted ? "Accepted" : "Denied", document.documentElement.lang);
                card.querySelectorAll('button[data-action="accept-free-promo"], button[data-action="deny-free-promo"]').forEach(b => { b.disabled = true; });
                addAuditLog(accepted ? "Free Promotion Accepted" : "Free Promotion Denied", accepted ? "rg-badge--success" : "rg-badge--danger", title, "Manual points check completed.");
                showToast(accepted ? `Accepted free promotion for "${title}".` : `Denied free promotion for "${title}".`);
            }

            if (action === "activate-promotion") {
                const promotion = button.closest('[data-promotion="ready"]');
                if (!promotion) return;
                const title = promotion.dataset.title || "Promotion";
                const placementSelect = promotion.querySelector("select");
                const dateInputs = promotion.querySelectorAll('input[type="date"]');
                const placement = placementSelect ? placementSelect.value : "Homepage Feature";
                const startDate = dateInputs[0]?.value || "";
                const endDate = dateInputs[1]?.value || "";

                promotion.dataset.promotion = "active";
                const badge = promotion.querySelector('[data-role="status"]');
                if (badge) {
                    badge.className = "rg-badge rg-badge--success";
                    badge.textContent = translate("Active", document.documentElement.lang);
                }
                button.disabled = true;
                button.textContent = translate("Promotion active", document.documentElement.lang);
                updatePromotionCount();
                addAuditLog("Step 2 Promotion Activated", "rg-badge--success", title, `${placement} (${startDate} – ${endDate})`);
                showToast(`Activated "${title}" on ${placement}.`);
            }

            if (action === "publish-title" || action === "reject-title") {
                const row = button.closest("tr");
                const titleName = row.dataset.titleName;
                const published = action === "publish-title";
                row.dataset.titleStatus = published ? "published" : "rejected";
                const badge = row.querySelector('[data-role="status"]');
                badge.className = `rg-badge ${published ? "rg-badge--success" : "rg-badge--danger"}`;
                badge.textContent = translate(published ? "Published to Browse" : "Rejected", document.documentElement.lang);
                row.querySelectorAll("button").forEach(b => { b.disabled = true; });

                if (published && titleName) {
                    addLanguageToSystem(titleName);
                }
                addAuditLog(published ? "New Title Published" : "New Title Rejected", published ? "rg-badge--success" : "rg-badge--danger", titleName || "Title", published ? "Published new language/topic to Browse directory." : "Rejected title request.");
                showToast(published ? `Published "${titleName}" to Browse.` : `Rejected "${titleName}".`);
            }

            if (action === "publish-announcement" || action === "archive-announcement") {
                const card = button.closest("[data-ann-status]");
                const title = card.querySelector("h3")?.textContent || "Announcement";
                const isPublish = action === "publish-announcement";
                card.dataset.annStatus = isPublish ? "published" : "archived";
                const badge = card.querySelector('[data-role="status"]');
                badge.className = `rg-badge ${isPublish ? "rg-badge--success" : "rg-badge--warning"}`;
                badge.textContent = translate(isPublish ? "Published" : "Archived", document.documentElement.lang);
                if (isPublish) {
                    button.remove();
                } else {
                    card.querySelectorAll("button").forEach(b => { b.disabled = true; });
                }
                addAuditLog(isPublish ? "Announcement Published" : "Announcement Archived", isPublish ? "rg-badge--success" : "rg-badge--warning", title, "Updated announcement visibility.");
                showToast(isPublish ? `Published "${title}".` : `Archived "${title}".`);
            }

            if (action === "resolve-incident") {
                const incident = button.closest("[data-incident]");
                const title = incident.querySelector("h3")?.textContent || "Incident";
                incident.dataset.incident = "resolved";
                const badge = incident.querySelector('[data-role="status"]');
                badge.className = "rg-badge rg-badge--success";
                badge.textContent = translate("Resolved", document.documentElement.lang);
                button.disabled = true;
                button.textContent = translate("Resolved", document.documentElement.lang);
                updateIncidentCount();
                addAuditLog("Incident Resolved", "rg-badge--success", title, "Marked system incident as resolved.");
                showToast("Incident marked as resolved in this view.");
            }

            if (action === "remove-language") {
                const language = button.closest("li");
                const langName = button.dataset.languageName || language.textContent.trim();
                language.remove();
                document.getElementById("language-count").textContent =
                    document.querySelectorAll("#language-list li").length;
                addAuditLog("Language Removed", "rg-badge--warning", langName, "Removed language from directory list.");
                showToast("Language removed from this view.");
            }
        });

        document.getElementById("language-form").addEventListener("submit", (event) => {
            event.preventDefault();
            const input = document.getElementById("language-name");
            const name = input.value.trim();

            if (!name || !addLanguageToSystem(name)) {
                input.setCustomValidity(translate(
                    name ? "This language is already in the list." : "Add a valid name.",
                    document.documentElement.lang
                ));
                input.reportValidity();
                return;
            }

            input.setCustomValidity("");
            input.value = "";
            addAuditLog("Language Added", "rg-badge--info", name, "Added new language to directory list and Browse builder.");
            showToast("Language added to this view.");
        });

        document.getElementById("language-name").addEventListener("input", (event) => {
            event.currentTarget.setCustomValidity("");
        });
        loadRecommendations();