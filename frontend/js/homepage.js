// This file contains the main JavaScript functions used on the homepage.
(function () {
    // Get the homepage elements that will be used by the JavaScript functions.
    const menuToggle = document.getElementById("menuToggle");
    const menuClose = document.getElementById("menuClose");
    const menuBackdrop = document.getElementById("menuBackdrop");
    const siteMenu = document.getElementById("siteMenu");
    const resourceGrid = document.getElementById("recommendationGrid");
    const spotlightGrid = document.getElementById("spotlightGrid");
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
    const voteAsRegistered = document.getElementById("voteAsRegistered");
    const voteLoginLink = document.getElementById("voteLoginLink");
    const voteRegisterLink = document.getElementById("voteRegisterLink");
    const languageSelector = document.getElementById("languageSelector");
    // Stores the English and Amharic text used when changing the website language.
    const translations = {
        "RightGuide | Find your next learning path": "RightGuide | ቀጣይ የመማሪያ መንገድዎን ያግኙ",
        "Discover community-recommended programming resources and find your next learning path with RightGuide.": "በማህበረሰቡ የተመከሩ የፕሮግራሚንግ መማሪያ ምንጮችን ያግኙ እና ቀጣይ የመማሪያ መንገድዎን ከRightGuide ጋር ይጀምሩ።",
        "RightGuide home": "የRightGuide መነሻ",
        "Language": "ቋንቋ",
        "Select language": "ቋንቋ ይምረጡ",
        "Explore": "ያስሱ",
        "Recommend": "ይመክሩ",
        "Promotions": "ማስታወቂያዎች",
        'Add language':'ቋንቋ ያክሉ',
        'New promotion details':'ስለ አዲስ ማስተዋወቂያ',
        'Submit promotion proof':'የተስማሙበትን ማስተዋወቂያ ያስገቡ',
        'User Profile':'የተጠቃሚ ፕሮፋይል',
        'Promoter Profile':'የአስተዋዋቂ ፕሮፋይል',
        'Learn together. Share the resources that helped you get there.':'አብረን እንማር። የረዱንን የመማሪያ ምንጮች እናጋራ።',
        "Search": "ፈልግ",
        "Log in": "ይግቡ",
        "Sign up": "ይመዝገቡ",
        "Register": "መለያ ይፍጠሩ",
        "Open menu": "ምናሌውን ይክፈቱ",
        "Close menu": "ምናሌውን ይዝጉ",
        "Site menu": "የጣቢያ ምናሌ",
        "Close sign-in options": "የመግቢያ አማራጮችን ይዝጉ",
        "Close voting options": "የድምፅ መስጫ አማራጮችን ይዝጉ",
        "Discover": "ያግኙ",
        "Add New Title": "አዲስ ርዕስ ያክሉ",
        "Promoted resources": "የተደገፉ ቻናሎች",
        "Add a recommendation": "ምክር ያክሉ",
        "Your community": "ማህበረሰብዎ",
        "Promote a channel": "ቻናል ያስተዋውቁ",
        "My promotions": "የእኔ ማስታወቂያዎች",
        "Information & support": "መረጃ እና ድጋፍ",
        "About Us": "ስለ እኛ",
        "About": "ስለ መድረኩ",
        "Help Center": "የእገዛ ማዕከል",
        "Help": "እገዛ",
        "Contact": "ያግኙን",
        "Promoter Support": "ለአስተዋዋቂዎች ድጋፍ",
        "Terms & Conditions": "ውሎች እና ሁኔታዎች",
        "Privacy": "ግላዊነት",
        "Dashboards": "ዳሽቦርዶች",
        "User Dashboard": "የተጠቃሚ ዳሽቦርድ",
        "Promoter Dashboard": "የአስተዋዋቂ ዳሽቦርድ",
        "Customer Support Dashboard": "የደንበኛ ድጋፍ ዳሽቦርድ",
        "Admin Dashboard": "የአስተዳዳሪ ዳሽቦርድ",
        "Owner Dashboard": "የባለቤት ዳሽቦርድ",
        "Learn together. Share the resources that helped you get there.": "አብረን እንማር። እርስዎን የረዱ የመማሪያ ምንጮችን እናጋራ።",
        "Your next skill starts here": "ቀጣይ ክህሎትዎ እዚህ ይጀምራል",
        "Find your path.": "የራስዎን መንገድ ያግኙ።",
        "Build what’s next.": "ቀጣዩን ይገንቡ።",
        "Find a YouTube channel or website, explore learner-recommended resources, and share a new one with the community.": "የYouTube ቻናል ወይም ድረ-ገጽ ያግኙ፣ ተማሪዎች የመከሩትን ምንጮች ያስሱ፣ እና አዲስ ምንጭ ከማህበረሰቡ ጋር ያጋሩ።",
        "Add Your Recommendation": "ምክርዎን ያክሉ",
        "Community powered": "በማህበረሰቡ የተደገፈ",
        "Built on shared knowledge from": "በዚህ የተመሰረተ ነው፦",
        "learners like you": "እንደ እርስዎ ያሉ ተማሪዎች የጋሩት እውቀት",
        "Learner-picked resources": "ተማሪዎች የመረጧቸው ምንጮች",
        "Recommendations": "ምክሮች",
        "Explore websites and YouTube channels recommended by learners.": "ተማሪዎች የመከሩትን ድረ-ገጾች እና የYouTube ቻናሎችን ያስሱ።",
        "Choose your learning format": "የመማሪያ አይነትዎን ይምረጡ",
        "Find a resource that fits your goals": "ከግቦችዎ ጋር የሚስማማ ምንጭ ያግኙ",
        "Filter by programming language, read learner-written descriptions, and check cost, certificates, and community votes.": "በፕሮግራሚንግ ቋንቋ ያጣሩ፣ የተማሪዎችን ገለጻ ያንብቡ፣ ወጪን፣ ሰርተፊኬቶችን እና የማህበረሰቡን ድምፆች ይመልከቱ።",
        "Filter learning resources": "የመማሪያ ምንጮችን ያጣሩ",
        "What are you looking for?": "ምን እየፈለጉ ነው?",
        "YouTube channel": "የYouTube ቻናል",
        "Website": "ድረ-ገጽ",
        "Programming language": "የፕሮግራሚንግ ቋንቋ",
        "All languages": "ሁሉም ቋንቋዎች",
        "HTML & CSS": "HTML እና CSS",
        "Search channels or websites...": "ቻናሎችን ወይም ድረ-ገጾችን ይፈልጉ...",
        "Search recommendations": "ምክሮችን ይፈልጉ",
        "Filter by programming language": "በፕሮግራሚንግ ቋንቋ ያጣሩ",
        "No recommendations match these filters. Try another language or search term.": "ከእነዚህ ማጣሪያዎች ጋር የሚስማሙ ምክሮች የሉም። ሌላ ቋንቋ ወይም የፍለጋ ቃል ይሞክሩ።",
        "Community votes are saved locally in this browser preview.": "የማህበረሰቡ ድምፆች በዚህ የአሳሽ ቅድመ-እይታ ውስጥ በአካባቢው ይቀመጣሉ።",
        "Share with the community": "ከማህበረሰቡ ጋር ያጋሩ",
        "Recommend a New Channel": "አዲስ ቻናል ይመክሩ",
        "Recommend a New Website": "አዲስ ድረ-ገጽ ይመክሩ",
        "Provide the resource name and URL. A short description is optional.": "የምንጩን ስም እና URL ያስገቡ። አጭር ገለጻ አማራጭ ነው።",
        "Resource name": "የምንጭ ስም",
        "Resource URL": "የምንጭ URL",
        "Short description": "አጭር ገለጻ",
        "What does this resource teach well? (optional)": "ይህ ምንጭ ምንን በደንብ ያስተምራል? (አማራጭ)",
        "Check and recommend channel": "ቻናሉን አረጋግጠው ይመክሩ",
        "Check and recommend website": "ድረ-ገጹን አረጋግጠው ይመክሩ",
        "Grow the language list": "የቋንቋ ዝርዝሩን ያሳድጉ",
        "Add a New Programming Language": "አዲስ የፕሮግራሚንግ ቋንቋ ያክሉ",
        "These community suggestions are not published yet. Vote for an existing suggestion or add a new one.": "እነዚህ የማህበረሰቡ ሀሳቦች ገና አልታተሙም። ለነባር ሀሳብ ድምፅ ይስጡ ወይም አዲስ ያክሉ።",
        "Suggested languages are awaiting review. Preview votes are saved in this browser only.": "የቀረቡ ቋንቋዎች ግምገማ እየጠበቁ ነው። የቅድመ-እይታ ድምፆች በዚህ አሳሽ ብቻ ይቀመጣሉ።",
        "Programming language title": "የፕሮግራሚንግ ቋንቋ ርዕስ",
        "Suggest language": "ቋንቋ ያቅርቡ",
        "Community spotlight": "የማህበረሰብ ትኩረት",
        "Promoted learning resources": "የተደገፉ የመማሪያ ቻናሎች",
        "Explore featured creators and keep your learning momentum going.": "የተለዩ ፈጣሪዎችን ያስሱ እና የመማር ፍጥነትዎን ይቀጥሉ።",
        "Promote your channel": "ቻናልዎን ያስተዋውቁ",
        "Promoted": "የተደገፈ",
        "Details": "ዝርዝሮች",
        "Hide Details": "ዝርዝሮችን ደብቅ",
        "Visit channel →": "ቻናሉን ይጎብኙ →",
        "Continue your recommendation": "ምክርዎን ይቀጥሉ",
        "Log in, create an account, or continue as a guest to submit this recommendation.": "ይህን ምክር ለማስገባት ይግቡ፣ መለያ ይፍጠሩ ወይም እንደ እንግዳ ይቀጥሉ።",
        "Continue as guest": "እንደ እንግዳ ይቀጥሉ",
        "Community vote": "የማህበረሰብ ድምፅ",
        "Before you vote": "ድምፅ ከመስጠትዎ በፊት",
        "Choose how you want to continue. Guest voting creates a browser-only ID to prevent repeat votes in this preview.": "እንዴት መቀጠል እንደሚፈልጉ ይምረጡ። እንደ እንግዳ ድምፅ መስጠት ተደጋጋሚ ድምፅን ለመከላከል በዚህ አሳሽ ብቻ የሚሰራ መለያ ይፈጥራል።",
        "Votes are stored locally for this frontend preview.": "ድምፆች ለዚህ የፊት-ገጽ ቅድመ-እይታ በአካባቢው ይቀመጣሉ።",
        "Footer navigation": "የግርጌ አሰሳ",
        "© 2026 RightGuide · Learn together, grow together.": "© 2026 RightGuide · አብረን እንማር፣ አብረን እናድግ።",
        "votes": "ድምፆች",
        "Cost: ": "ወጪ፦ ",
        "Free": "ነፃ",
        "Free to watch": "ለመመልከት ነፃ",
        "No certificate": "ሰርተፊኬት የለም",
        "Certificate available": "ሰርተፊኬት ይገኛል",
        "Available with paid enrollment": "በክፍያ ምዝገባ ይገኛል",
        "Free audit; paid certificate": "በነፃ ማየት ይቻላል፤ ሰርተፊኬቱ በክፍያ ነው",
        "Free lessons; paid exam option": "ትምህርቶቹ ነፃ ናቸው፤ የክፍያ ፈተና አማራጭ አለ",
        "Free videos; some paid courses": "ቪዲዮዎቹ ነፃ ናቸው፤ አንዳንድ ኮርሶች በክፍያ ናቸው",
        "Unpublished": "ያልታተመ",
        "Community suggestion · awaiting review": "የማህበረሰብ ሀሳብ · ግምገማ እየጠበቀ ነው",
        "Voted": "ድምፅ ተሰጥቷል",
        "Vote": "ድምፅ ይስጡ",
        "Unavailable": "አይገኝም",
        "Visit resource →": "ምንጩን ይጎብኙ →",
        "Your language preference could not be saved in this browser.": "የቋንቋ ምርጫዎን በዚህ አሳሽ ማስቀመጥ አልተቻለም።",
        "Main navigation": "ዋና አሰሳ",
        "Cost: Free to watch": "ወጪ፦ ለመመልከት ነፃ",
        "Cost: Free": "ወጪ፦ ነፃ",
        "Cost: Free audit; paid certificate": "ወጪ፦ በነፃ ማየት ይቻላል፤ ሰርተፊኬቱ በክፍያ ነው",
        "Cost: Free lessons; paid exam option": "ወጪ፦ ትምህርቶቹ ነፃ ናቸው፤ የክፍያ ፈተና አማራጭ አለ",
        "Cost: Free videos; some paid courses": "ወጪ፦ ቪዲዮዎቹ ነፃ ናቸው፤ አንዳንድ ኮርሶች በክፍያ ናቸው",
        "Available through paid exam": "በክፍያ ፈተና ይገኛል",
        "Cost: Free; paid certificate": "ወጪ፦ ነፃ፤ ሰርተፊኬቱ በክፍያ ነው",
        "Cost: Free to watch; paid courses": "ወጪ፦ ለመመልከት ነፃ፤ ኮርሶቹ በክፍያ ናቸው",
        "Free, project-based learning with certificates, programming playlists, and practical courses from beginner to advanced topics.": "ከጀማሪ እስከ ከፍተኛ ደረጃ የሚደርሱ ነፃ፣ በፕሮጀክት ላይ የተመሰረቱ ትምህርቶች፣ ሰርተፊኬቶች እና የፕሮግራሚንግ ቪዲዮ ዝርዝሮች።",
        "Long-form tutorials and hands-on courses across the web development stack.": "በድር ልማት ዘርፍ ሰፊ መመሪያዎች እና ተግባራዊ ኮርሶች።",
        "Direct, project-led courses covering HTML, CSS, JavaScript, frameworks, APIs, and deployment.": "HTML፣ CSS፣ JavaScript፣ frameworks፣ APIs እና ማስተናገድን የሚያካትቱ በፕሮጀክት የሚመሩ ትምህርቶች።",
        "Practical web development tutorials, crash courses, and project walkthroughs.": "ተግባራዊ የድር ልማት መመሪያዎች፣ አጭር ኮርሶች እና የፕሮጀክት ማብራሪያዎች።",
        "Structured video series for JavaScript, React, Node, Firebase, CSS, and backend development.": "ለJavaScript፣ React፣ Node፣ Firebase፣ CSS እና የጀርባ ክፍል ልማት የተዋቀሩ የቪዲዮ ትምህርቶች።",
        "Clear, bite-sized courses for modern JavaScript frameworks and tools.": "ለዘመናዊ JavaScript frameworks እና መሳሪያዎች ግልጽ እና አጭር ኮርሶች።",
        "↑ Vote": "↑ ድምፅ ይስጡ",
        "✓ Voted": "✓ ድምፅ ተሰጥቷል",
        "Your choice is active for this visit, but this browser could not save it.": "ምርጫዎ ለዚህ ጉብኝት ንቁ ነው፣ ግን ይህ አሳሽ ማስቀመጥ አልቻለም።",
        "Your browsing preference could not be loaded; choose a resource type to continue.": "የአሰሳ ምርጫዎ ሊጫን አልቻለም፤ ለመቀጠል የምንጭ አይነት ይምረጡ።",
        "Saved language votes could not be read. Voting is disabled in this browser.": "የተቀመጡ የቋንቋ ድምፆች ሊነበቡ አልቻሉም። በዚህ አሳሽ ድምፅ መስጠት ተሰናክሏል።",
        "Saved demo voting data could not be read. Voting is disabled in this browser.": "የቅድመ-እይታ የድምፅ መረጃ ሊነበብ አልቻለም። በዚህ አሳሽ ድምፅ መስጠት ተሰናክሏል።",
        "This browser cannot store a guest ID, so voting is disabled.": "ይህ አሳሽ የእንግዳ መለያ ማስቀመጥ አይችልም፣ ስለዚህ ድምፅ መስጠት ተሰናክሏል።",
        "A secure guest ID cannot be created in this browser, so voting is disabled.": "በዚህ አሳሽ ደህንነቱ የተጠበቀ የእንግዳ መለያ መፍጠር አልተቻለም፣ ስለዚህ ድምፅ መስጠት ተሰናክሏል።",
        "This browser could not save a guest ID, so voting is disabled.": "ይህ አሳሽ የእንግዳ መለያ ማስቀመጥ አልቻለም፣ ስለዚህ ድምፅ መስጠት ተሰናክሏል።",
        "This resource is already listed. We’ve brought it into the recommendations so you can vote for it.": "ይህ ምንጭ አስቀድሞ ተዘርዝሯል። ድምፅ እንዲሰጡበት በምክሮች ውስጥ አሳይተነዋል።",
        "Enter a valid http:// or https:// link.": "ትክክለኛ http:// ወይም https:// አገናኝ ያስገቡ።",
        "That link is not a YouTube channel. Choose Website or enter a YouTube channel URL.": "ይህ አገናኝ የYouTube ቻናል አይደለም። ድረ-ገጽን ይምረጡ ወይም የYouTube ቻናል URL ያስገቡ።",
        "That is a YouTube link. Choose YouTube channel to recommend it.": "ይህ የYouTube አገናኝ ነው። ለመምከር የYouTube ቻናልን ይምረጡ።",
        "This preview cannot submit recommendations because the sign-in options are unavailable.": "የመግቢያ አማራጮቹ ስለማይገኙ ይህ ቅድመ-እይታ ምክር ማስገባት አይችልም።",
        "Browser storage is unavailable, so we can’t safely record this demo vote.": "የአሳሽ ማከማቻ አይገኝም፣ ስለዚህ ይህን የቅድመ-እይታ ድምፅ በደህና መመዝገብ አንችልም።",
        "This browser has already voted for this resource.": "ይህ አሳሽ ለዚህ ምንጭ አስቀድሞ ድምፅ ሰጥቷል።",
        "This browser could not save the vote. No vote was recorded.": "ይህ አሳሽ ድምፁን ማስቀመጥ አልቻለም። ምንም ድምፅ አልተመዘገበም።",
        "Your demo vote was saved in this browser. Production voting must be verified by the server.": "የቅድመ-እይታ ድምፅዎ በዚህ አሳሽ ተቀምጧል። በተግባራዊ ስርዓት ድምፅ በአገልጋዩ መረጋገጥ አለበት።",
        "Enter a programming language title.": "የፕሮግራሚንግ ቋንቋ ርዕስ ያስገቡ።",
        "This browser could not save your vote. No vote was recorded.": "ይህ አሳሽ ድምፅዎን ማስቀመጥ አልቻለም። ምንም ድምፅ አልተመዘገበም።",
        "Your vote was saved in this browser preview.": "ድምፅዎ በዚህ የአሳሽ ቅድመ-እይታ ተቀምጧል።",
        "A detailed guide to JavaScript values, control flow, functions, objects, classes, and modules.": "የJavaScript እሴቶችን፣ የቁጥጥር ፍሰትን፣ ተግባራትን፣ ነገሮችን፣ ክፍሎችን እና ሞጁሎችን የሚያብራራ ዝርዝር መመሪያ።",
        "Use it as a dependable reference while building browser or server-side projects.": "በአሳሽ ወይም በአገልጋይ ላይ የሚሰሩ ፕሮጀክቶችን ሲገነቡ እንደ አስተማማኝ ማጣቀሻ ይጠቀሙበት።",
        "Interactive lessons and projects covering JavaScript fundamentals, data structures, and algorithms.": "የJavaScript መሰረቶችን፣ የውሂብ መዋቅሮችን እና አልጎሪዝሞችን የሚያካትቱ ተግባራዊ ትምህርቶች እና ፕሮጀክቶች።",
        "Self-paced practice culminates in certification projects.": "በራስዎ ፍጥነት የሚከናወን ልምምድ በሰርተፊኬት ፕሮጀክቶች ይጠናቀቃል።",
        "A tutorial channel with focused JavaScript series for learners building their web development basics.": "የድር ልማት መሰረታቸውን ለሚገነቡ ተማሪዎች በJavaScript ላይ ያተኮሩ ተከታታይ መመሪያዎች ያሉት ቻናል።",
        "Video lessons cover core syntax, DOM interactions, and practical frontend projects.": "የቪዲዮ ትምህርቶቹ መሰረታዊ አጻጻፍን፣ ከDOM ጋር መስተጋብርን እና ተግባራዊ የፊት-ገጽ ፕሮጀክቶችን ያካትታሉ።",
        "The official Python tutorial introduces the language through examples and concise explanations.": "ኦፊሴላዊው የPython መመሪያ ቋንቋውን በምሳሌዎች እና አጭር ማብራሪያዎች ያስተዋውቃል።",
        "Covers core syntax, data structures, modules, errors, classes, and the standard library.": "መሰረታዊ አጻጻፍን፣ የውሂብ መዋቅሮችን፣ ሞጁሎችን፣ ስህተቶችን፣ ክፍሎችን እና መደበኛ ቤተ-መጻሕፍትን ያካትታል።",
        "Hands-on Python lessons for programming fundamentals, scripting, and scientific computing.": "ለፕሮግራሚንግ መሰረቶች፣ ስክሪፕቲንግ እና ሳይንሳዊ ኮምፒውቲንግ ተግባራዊ የPython ትምህርቶች።",
        "Includes practice projects and a completion certification path.": "የልምምድ ፕሮጀክቶችን እና የማጠናቀቂያ ሰርተፊኬት መንገድን ያካትታል።",
        "Carefully paced Python tutorials that explain core language features and common tools.": "የቋንቋውን ዋና ባህሪያት እና የተለመዱ መሳሪያዎችን የሚያብራሩ በተገቢው ፍጥነት የተዘጋጁ የPython መመሪያዎች።",
        "Video series include Python fundamentals, object-oriented programming, and practical libraries.": "ተከታታይ ቪዲዮዎቹ የPython መሰረቶችን፣ ኦብጀክት-ተኮር ፕሮግራሚንግን እና ተግባራዊ ቤተ-መጻሕፍትን ያካትታሉ።",
        "The official Java learning hub provides guided introductions to the language and its platform.": "ኦፊሴላዊው የJava መማሪያ ማዕከል ለቋንቋው እና ለመድረኩ የተመሩ መግቢያዎችን ያቀርባል።",
        "Explore language basics, object-oriented programming, and modern Java features.": "የቋንቋውን መሰረቶች፣ ኦብጀክት-ተኮር ፕሮግራሚንግን እና ዘመናዊ የJava ባህሪያትን ያስሱ።",
        "A structured Java specialization from Duke University, designed around programming exercises.": "በፕሮግራሚንግ ልምምዶች ላይ የተመሰረተ ከDuke University የተዋቀረ የJava ልዩ ኮርስ።",
        "Audit availability and certificate options depend on the provider's current enrollment terms.": "የነፃ ኦዲት እና የሰርተፊኬት አማራጮች በአቅራቢው ወቅታዊ የምዝገባ ውሎች ላይ ይመሰረታሉ።",
        "Java and Spring tutorials aimed at learners who want to build practical backend applications.": "ተግባራዊ የጀርባ ክፍል መተግበሪያዎችን መገንባት ለሚፈልጉ ተማሪዎች የJava እና Spring መመሪያዎች።",
        "Follow project walkthroughs covering Java, APIs, databases, and server-side development.": "Java፣ APIs፣ ዳታቤዞች እና የአገልጋይ ጎን ልማትን የሚያካትቱ የፕሮጀክት ማብራሪያዎችን ይከታተሉ።",
        "A guided path for learning HTML structure, CSS styling, and essential browser skills.": "የHTML መዋቅርን፣ የCSS ቅጥን እና አስፈላጊ የአሳሽ ክህሎቶችን ለመማር የተመራ መንገድ።",
        "Includes practical articles, examples, and exercises for building accessible web pages.": "ተደራሽ የድር ገጾችን ለመገንባት ተግባራዊ ጽሑፎችን፣ ምሳሌዎችን እና ልምምዶችን ያካትታል።",
        "Project-based lessons in semantic HTML, CSS, responsive layouts, and accessibility basics.": "በsemantic HTML፣ CSS፣ ምላሽ ሰጪ አቀማመጦች እና የተደራሽነት መሰረቶች ላይ የፕሮጀክት ትምህርቶች።",
        "Complete the required projects to earn the free certification.": "ነፃ ሰርተፊኬቱን ለማግኘት የሚያስፈልጉትን ፕሮጀክቶች ያጠናቅቁ።",
        "A CSS-focused channel that helps learners understand responsive layouts and modern styling techniques.": "ተማሪዎች ምላሽ ሰጪ አቀማመጦችን እና ዘመናዊ የቅጥ ዘዴዎችን እንዲረዱ የሚረዳ በCSS ላይ ያተኮረ ቻናል።",
        "Short lessons and project builds cover practical CSS patterns and accessible interfaces.": "አጭር ትምህርቶች እና የፕሮጀክት ግንባታዎች ተግባራዊ የCSS ንድፎችን እና ተደራሽ በይነገጾችን ያካትታሉ።",
        "The official PHP manual documents the language, built-in functions, and runtime features.": "ኦፊሴላዊው የPHP መመሪያ ቋንቋውን፣ አብሮ የተሰሩ ተግባራትን እና የሩጫ ጊዜ ባህሪያትን ይመዘግባል።",
        "Useful as a reference for syntax, types, security considerations, and standard libraries.": "ለአጻጻፍ፣ የውሂብ አይነቶች፣ የደህንነት ጉዳዮች እና መደበኛ ቤተ-መጻሕፍት እንደ ማጣቀሻ ጠቃሚ ነው።",
        "A beginner-oriented PHP tutorial with short explanations and browser-based examples.": "አጭር ማብራሪያዎች እና በአሳሽ የሚሰሩ ምሳሌዎች ያሉት ለጀማሪዎች የተዘጋጀ የPHP መመሪያ።",
        "Covers variables, forms, arrays, database basics, and practical server-side patterns.": "ተለዋዋጮችን፣ ቅጾችን፣ ድርድሮችን፣ የዳታቤዝ መሰረቶችን እና ተግባራዊ የአገልጋይ ጎን ንድፎችን ያካትታል።",
        "A developer channel with PHP lessons focused on building web applications and backend features.": "የድር መተግበሪያዎችን እና የጀርባ ክፍል ባህሪያትን በመገንባት ላይ ያተኮሩ የPHP ትምህርቶች ያሉት የገንቢዎች ቻናል።",
        "Browse tutorials on PHP fundamentals, application patterns, and common web development tools.": "በPHP መሰረቶች፣ የመተግበሪያ ንድፎች እና የተለመዱ የድር ልማት መሳሪያዎች ላይ ያሉ መመሪያዎችን ያስሱ።",
        "Short interactive lessons introduce SQL through queries you can run as you learn.": "በሚማሩበት ጊዜ ሊያስኬዷቸው በሚችሉ ጥያቄዎች SQLን የሚያስተዋውቁ አጭር ተግባራዊ ትምህርቶች።",
        "Practice selecting, filtering, joining, and modifying relational data.": "ተዛማጅ ውሂብን መምረጥ፣ ማጣራት፣ ማገናኘት እና ማሻሻል ይለማመዱ።",
        "A practical curriculum focused on PostgreSQL, the command line, and relational data concepts.": "በPostgreSQL፣ በትእዛዝ መስመር እና በተዛማጅ ውሂብ ጽንሰ-ሀሳቦች ላይ ያተኮረ ተግባራዊ ስርዓተ-ትምህርት።",
        "Build database projects and complete the certification requirements at your own pace.": "የዳታቤዝ ፕሮጀክቶችን ይገንቡ እና የሰርተፊኬት መስፈርቶችን በራስዎ ፍጥነት ያጠናቅቁ።",
        "A data analytics channel that introduces SQL as a practical tool for working with datasets.": "ከውሂብ ስብስቦች ጋር ለመስራት SQLን እንደ ተግባራዊ መሳሪያ የሚያስተዋውቅ የውሂብ ትንታኔ ቻናል።",
        "Lessons include SQL queries, portfolio projects, and other data analyst skills.": "ትምህርቶቹ የSQL ጥያቄዎችን፣ የፖርትፎሊዮ ፕሮጀክቶችን እና ሌሎች የውሂብ ተንታኝ ክህሎቶችን ያካትታሉ።",
        "is already published. It cannot be added again.": "አስቀድሞ ታትሟል። እንደገና ማከል አይቻልም።",
        "is already suggested. Vote for the existing unpublished title below.": "አስቀድሞ ቀርቧል። ከታች ላለው ያልታተመ ርዕስ ድምፅ ይስጡ።",
        "was added to this preview's unpublished suggestions. It has not been saved or published.": "በዚህ ቅድመ-እይታ ያልታተሙ ሀሳቦች ውስጥ ታክሏል። አልተቀመጠም ወይም አልታተመም።",
        "Your vote for": "ድምፅ የሰጡት ለ ",
        " was saved in this browser preview.": "በዚህ የአሳሽ ቅድመ-እይታ ተመዝግቧል።",
        "Your recommendation is ready, but this preview is not connected to a submission service, so it was not sent.": "ምክርዎ ዝግጁ ነው፣ ግን ይህ ቅድመ-እይታ ከማስገቢያ አገልግሎት ጋር ስላልተገናኘ አልተላከም።",
        "is ready, but this preview is not connected to a submission service, so it was not sent.": "ዝግጁ ነው፣ ግን ይህ ቅድመ-እይታ ከማስገቢያ አገልግሎት ጋር ስላልተገናኘ አልተላከም።"
    };
    const englishTranslations = Object.keys(translations).reduce(function (result, english) {
        result[translations[english]] = english;
        return result;
    }, {});
    let activeLanguage = "en";
    let languagePreferenceAvailable = true;
    try {
        const savedLanguage = localStorage.getItem("rightguide-language");
        if (savedLanguage === "am" || savedLanguage === "en") activeLanguage = savedLanguage;
    } catch (error) {
        languagePreferenceAvailable = false;
    }

    function translate(value) {
        const trimmed = value.trim();
        const translated = activeLanguage === "am"
            ? translations[trimmed]
            : englishTranslations[trimmed];
        if (!translated) return value;
        return value.replace(trimmed, translated);
    }

    function applyLanguage(language) {
        activeLanguage = language === "am" ? "am" : "en";
        document.documentElement.lang = activeLanguage;
        document.title = translate(document.title);
        const metaDescription = document.querySelector('meta[name="description"]');
        if (metaDescription) metaDescription.content = translate(metaDescription.content);

        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        let textNode;
        while ((textNode = walker.nextNode())) {
            textNode.nodeValue = translate(textNode.nodeValue);
        }

        document.querySelectorAll("[placeholder], [aria-label]").forEach(function (element) {
            ["placeholder", "aria-label"].forEach(function (attribute) {
                const value = element.getAttribute(attribute);
                if (value) element.setAttribute(attribute, translate(value));
            });
        });
        if (languageSelector) languageSelector.value = activeLanguage;
    }

    const languageNames = {
        javascript: "JavaScript",
        python: "Python",
        java: "Java",
        html: "HTML & CSS",
        php: "PHP",
        sql: "SQL"
    };

    
    let resources = [];
    window.RightGuideResources = resources;
// Converts resource data from the API into the format used by the homepage.
function mapResource(item) {
    const languageMap = {
        "javascript": "javascript",
        "python": "python",
        "java": "java",
        "html & css": "html",
        "html": "html",
        "php": "php",
        "sql": "sql"
    };

    const topic = String(item.topicName || "")
        .trim()
        .toLowerCase();

    const resourceType = String(item.resourceType || "").toLowerCase();

    return {
        id: String(item.resourceId),
        language: languageMap[topic] || "",
        kind: resourceType === "youtube_channel"
            ? "youtube"
            : "website",
        resourceType: resourceType,
        title: item.title || "",
        url: item.resourceUrl || "",
        description: item.description || "",
        content: item.content || "",
        cost: item.accessDescription ||
            (item.accessType === "free" ? "Free" : "Paid"),
        certificate: item.certificateStatus === "available"
            ? "Certificate available"
            : "No certificate",
        votes: Number(item.votes) || 0
    };
}

// Gets the published learning resources from the backend and displays them.
async function loadResources() {
    if (!resourceGrid) return;

    resourceGrid.textContent = "Loading resources...";

    try {
        const response = await fetch("/api/resources", {
            method: "GET",
            headers: {
                "Accept": "application/json"
            }
        });

        if (!response.ok) {
            throw new Error(
                "API request failed. Status: " + response.status
            );
        }

        const result = await response.json();

        if (!result.success || !Array.isArray(result.data)) {
            throw new Error("Invalid API response.");
        }

        resources = result.data
            .map(mapResource)
            .filter(function (resource) {
                return resource.language &&
                    resource.title &&
                    resource.url;
            });

        window.RightGuideResources = resources;

        renderRecommendations();

    } catch (error) {
        console.error("Failed to load resources:", error);

        resourceGrid.textContent =
            "Resources could not be loaded. Please refresh the page.";

        if (emptyState) {
            emptyState.hidden = true;
        }
    }
}
// Loads the active promoted resources that appear on the homepage.
async function loadHomePagePromotions() {
    if (!spotlightGrid) return;

    spotlightGrid.textContent = "Loading promoted resources...";

    try {
        const response = await fetch("/api/promotions/homepage", {
            method: "GET",
            headers: {
                "Accept": "application/json"
            }
        });

        if (!response.ok) {
            throw new Error("Homepage promotions API failed: " + response.status);
        }

        const result = await response.json();

        if (!result.success || !Array.isArray(result.data)) {
            throw new Error("Invalid homepage promotions response.");
        }

        spotlightGrid.replaceChildren();

        if (result.data.length === 0) {
            const emptyMessage = document.createElement("p");
            emptyMessage.className = "spotlight-empty";
            emptyMessage.textContent = "No promoted resources are available right now.";
            spotlightGrid.appendChild(emptyMessage);
            return;
        }

        result.data.forEach(function (promotion) {
            const title = String(promotion.title || "").trim();
            const description = String(promotion.description || "").trim();
            const resourceType = String(promotion.resourceType || "");

            let safeUrl;

            try {
                safeUrl = new URL(promotion.resourceUrl);
            } catch (error) {
                return;
            }

            if (
                !title ||
                !["http:", "https:"].includes(safeUrl.protocol)
            ) {
                return;
            }

            const card = document.createElement("article");
            card.className = "spotlight-card";

            const icon = document.createElement("span");
            icon.className = "spotlight-icon";
            icon.setAttribute("aria-hidden", "true");
            icon.textContent = title
                .split(/\s+/)
                .slice(0, 2)
                .map(function (word) {
                    return word.charAt(0).toUpperCase();
                })
                .join("");

            const content = document.createElement("span");
            content.className = "spotlight-content";

            const titleRow = document.createElement("span");
            titleRow.className = "spotlight-title-row";

            const titleElement = document.createElement("strong");
            titleElement.textContent = title;

            const promotedTag = document.createElement("span");
            promotedTag.className = "promoted-tag";
            promotedTag.textContent = "Promoted";

            titleRow.append(titleElement, promotedTag);

            const summary = document.createElement("p");
            summary.className = "spotlight-summary";
            summary.textContent = description || "Explore this promoted learning resource.";

            const details = document.createElement("p");
            details.className = "spotlight-description";
            details.hidden = true;
            details.textContent = description || "No additional description available.";

            const detailsButton = document.createElement("button");
            detailsButton.className = "spotlight-details";
            detailsButton.type = "button";
            detailsButton.setAttribute("aria-expanded", "false");
            detailsButton.textContent = translate("Details");

            const visitLink = document.createElement("a");
            visitLink.className = "spotlight-visit";
            visitLink.href = safeUrl.href;
            visitLink.target = "_blank";
            visitLink.rel = "noopener noreferrer";
            visitLink.textContent = resourceType === "youtube_channel"
                ? "Visit channel →"
                : "Visit website →";

            content.append(
                titleRow,
                summary,
                details,
                detailsButton,
                visitLink
            );

            card.append(icon, content);
            spotlightGrid.appendChild(card);
        });

        if (spotlightGrid.children.length === 0) {
            const emptyMessage = document.createElement("p");
            emptyMessage.className = "spotlight-empty";
            emptyMessage.textContent = "No valid promoted resources are available.";
            spotlightGrid.appendChild(emptyMessage);
        }

    } catch (error) {
        console.error("Failed to load homepage promotions:", error);

        spotlightGrid.textContent =
            "Promoted resources could not be loaded. Please refresh the page.";
    }
}


const languageSuggestions = [];

let storageAvailable = true;
let pendingResourceId = null;
let pendingRecommendation = null;
let guestToken = null;
let voteState = { counts: {}, voters: {} };
// Removes extra spaces and makes language titles easier to compare.
function normalizeLanguageTitle(value) {
    return value.trim().replace(/\s+/g, " ").toLowerCase();
}
// Creates a card showing a suggested programming language and its votes.
function createLanguageSuggestionCard(suggestion) {
    const card = document.createElement("article");
    card.className = "recommendation-card";
    card.dataset.languageSuggestionId = String(suggestion.id);

    const header = document.createElement("div");
    header.className = "resource-card-top";
    header.appendChild(createTextElement("h3", "", suggestion.title));
    header.appendChild(
        createTextElement("span", "resource-kind-badge", "Unpublished")
    );
    card.appendChild(header);

    card.appendChild(
        createTextElement(
            "p",
            "resource-language",
            "Community suggestion · awaiting review"
        )
    );

    const footer = document.createElement("div");
    footer.className = "resource-card-footer";

    const count = document.createElement("span");
    count.className = "vote-count";

    const countValue = document.createElement("strong");
    countValue.textContent = Number(suggestion.votes || 0).toLocaleString();

    count.appendChild(countValue);
    count.appendChild(document.createTextNode(" " + translate("votes")));
    footer.appendChild(count);

    const voted = Boolean(suggestion.hasVoted);

    const voteButton = document.createElement("button");
    voteButton.className = "vote-button";
    voteButton.type = "button";
    voteButton.dataset.languageVote = String(suggestion.id);
    voteButton.disabled = voted;
    voteButton.setAttribute("aria-pressed", String(voted));
    voteButton.textContent = translate(voted ? "✓ Voted" : "↑ Vote");

    footer.appendChild(voteButton);
    card.appendChild(footer);

    return card;
}
// Displays the available programming language suggestions on the page.
function renderLanguageSuggestions() {
    if (!languageSuggestionList) return;

    languageSuggestionList.replaceChildren();

    if (languageSuggestions.length === 0) {
        const emptyMessage = document.createElement("p");
        emptyMessage.className = "spotlight-empty";
        emptyMessage.textContent =
            "No pending language suggestions yet. Be the first to suggest one.";

        languageSuggestionList.appendChild(emptyMessage);
        return;
    }

    languageSuggestions.forEach(function (suggestion) {
        languageSuggestionList.appendChild(
            createLanguageSuggestionCard(suggestion)
        );
    });
}
// Gets language suggestions from the backend and updates the suggestion list.
async function loadLanguageSuggestions() {
    if (!languageSuggestionList) return;

    languageSuggestionList.textContent = "Loading language suggestions...";

    try {
        const headers = {
            "Accept": "application/json"
        };

        const token = readGuestToken();

        if (token) {
            headers["X-GUEST-TOKEN"] = token;
        }

        const response = await fetch("/api/language-suggestions", {
            method: "GET",
            headers: headers,
            credentials: "same-origin"
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(
                result.message || "Unable to load language suggestions."
            );
        }

        languageSuggestions.length = 0;

        (Array.isArray(result.suggestions) ? result.suggestions : [])
            .forEach(function (suggestion) {
                languageSuggestions.push({
                    id: String(suggestion.id),
                    title: suggestion.title,
                    description: suggestion.description || "",
                    votes: Number(suggestion.votes) || 0,
                    hasVoted: Boolean(
                        suggestion.hasVoted === true ||
                        Number(suggestion.hasVoted) === 1
                    )
                });
            });

        renderLanguageSuggestions();

    } catch (error) {
        console.error("Loading language suggestions failed:", error);

        languageSuggestionList.textContent =
            "Language suggestions could not be loaded. Please refresh the page.";
    }
}

    function showStorageError(message) {
        storageAvailable = false;
        demoNote.textContent = translate(message);
        voteStatus.textContent = translate(message);
        voteStatus.classList.add("is-error");
    }
// Reads the saved voting information from the browser storage.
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

// Gets the saved guest token used to identify a visitor when voting.
function readGuestToken() {
    try {
        const storedToken = localStorage.getItem(
            "rightguide-guest-token"
        );

        // Backend expects exactly 32 hexadecimal characters.
        if (storedToken && /^[a-f0-9]{32}$/.test(storedToken)) {
            return storedToken;
        }

        // Remove any previously stored token with an invalid length.
        localStorage.removeItem("rightguide-guest-token");

        return null;

    } catch (error) {
        showStorageError(
            "This browser cannot store a guest ID, so voting is disabled."
        );
        return null;
    }
}
// Creates and saves a unique guest token when a visitor needs to vote.
function createGuestToken() {
    try {
        if (guestToken && /^[a-f0-9]{32}$/.test(guestToken)) {
            return guestToken;
        }

        const existing = readGuestToken();

        if (existing) {
            guestToken = existing;
            return guestToken;
        }

        if (
            !window.crypto ||
            typeof window.crypto.getRandomValues !== "function"
        ) {
            showStorageError(
                "A secure guest ID cannot be created in this browser, so voting is disabled."
            );
            return null;
        }

        // 16 bytes produce exactly 32 hexadecimal characters.
        const bytes = new Uint8Array(16);

        window.crypto.getRandomValues(bytes);

        guestToken = Array.from(bytes, function (byte) {
            return byte.toString(16).padStart(2, "0");
        }).join("");

        localStorage.setItem(
            "rightguide-guest-token",
            guestToken
        );

        return guestToken;

    } catch (error) {
        showStorageError(
            "This browser could not save a guest ID, so voting is disabled."
        );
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
    return resource.votes;
}

    function createTextElement(tagName, className, text) {
        const element = document.createElement(tagName);
        element.className = className;
        element.textContent = translate(text);
        return element;
    }
// Builds a resource card with its information, details, and voting button.
    function createResourceCard(resource, voterKey) {
        const card = document.createElement("article");
        card.className = "recommendation-card";
        card.dataset.resourceId = resource.id;
        card.tabIndex = -1;

        const header = document.createElement("div");
        header.className = "resource-card-top";
        header.appendChild(createTextElement("h3", "", resource.title));
const resourceTypeLabel =
    resource.resourceType === "youtube_channel"
        ? "YouTube channel"
        : resource.resourceType === "other"
            ? "Other"
            : "Website";

header.appendChild(createTextElement(
    "span",
    "resource-kind-badge",
    translate(resourceTypeLabel)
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
        detailsButton.textContent = translate("Details");
        detailsButton.addEventListener("click", function () {
            const isExpanded = detailsButton.getAttribute("aria-expanded") === "true";
            detailsButton.setAttribute("aria-expanded", String(!isExpanded));
            detailsButton.textContent = translate(isExpanded ? "Details" : "Hide Details");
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

let safeResourceUrl = null;

try {
    const parsedUrl = new URL(resource.url);

    if (
        parsedUrl.hostname &&
        ["http:", "https:"].includes(parsedUrl.protocol)
    ) {
        safeResourceUrl = parsedUrl.href;
    }
} catch (error) {
    safeResourceUrl = null;
}

if (safeResourceUrl) {
    const visitLink = document.createElement("a");
    visitLink.className = "resource-visit";
    visitLink.href = safeResourceUrl;
    visitLink.target = "_blank";
    visitLink.rel = "noopener noreferrer";
    visitLink.textContent = translate("Visit resource →");
    card.appendChild(visitLink);
}

        const footer = document.createElement("div");
        footer.className = "resource-card-footer";
        const count = document.createElement("span");
        count.className = "vote-count";
        const countValue = document.createElement("strong");
        countValue.textContent = getVoteCount(resource).toLocaleString();
        count.appendChild(countValue);
        count.appendChild(document.createTextNode(" " + translate("votes")));
        footer.appendChild(count);

        const voted = hasVoted(resource.id, voterKey);
        const voteButton = document.createElement("button");
        voteButton.className = "vote-button";
        voteButton.type = "button";
        voteButton.dataset.voteResource = resource.id;
        voteButton.disabled = voted;
        voteButton.setAttribute("aria-pressed", String(voted));
        voteButton.textContent = translate(voted ? "✓ Voted" : "↑ Vote");
        footer.appendChild(voteButton);
        card.appendChild(footer);
        return card;
    }
// Filters the resources and displays the ones that match the selected options.
    function renderRecommendations() {
        const kind = selectedResourceKind();
        const language = languageFilter.value;
        const query = resourceSearch.value.trim().toLowerCase();
        const voterKey = currentVoterKey();
const visibleResources = resources.filter(function (resource) {
    const matchesKind = resource.kind === kind;
    const matchesLanguage =
        language === "all" || resource.language === language;

    const searchText = (
        resource.title + " " +
        resource.description + " " +
        translate(resource.description) + " " +
        resource.content + " " +
        translate(resource.content) + " " +
        languageNames[resource.language]
    ).toLowerCase();

    return matchesKind &&
        matchesLanguage &&
        searchText.indexOf(query) !== -1;
});

        resourceGrid.replaceChildren();
        visibleResources.forEach(function (resource) {
            resourceGrid.appendChild(createResourceCard(resource, voterKey));
        });
        emptyState.hidden = visibleResources.length > 0;
    }
// Opens or closes the mobile navigation menu.
function setMenuOpen(isOpen) {
    siteMenu.classList.toggle("is-open", isOpen);
    menuBackdrop.classList.toggle("is-open", isOpen);

    siteMenu.setAttribute("aria-hidden", String(!isOpen));
    siteMenu.inert = !isOpen;

    menuToggle.setAttribute("aria-expanded", String(isOpen));
    menuToggle.setAttribute(
        "aria-label",
        translate(isOpen ? "Close menu" : "Open menu")
    );

    document.body.classList.toggle("menu-open", isOpen);

    if (isOpen) {
        menuClose.focus();
    } else {
        menuToggle.focus();
    }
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
        const isOpen = menuToggle.getAttribute("aria-expanded") === "true";

        if (!isOpen) return;

        if (event.key === "Escape") {
            setMenuOpen(false);
            return;
        }

        if (event.key === "Tab") {
            const focusableElements = Array.from(
                siteMenu.querySelectorAll(
                    'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
                )
            ).filter(element => !element.hidden);

            const firstElement = focusableElements[0];
            const lastElement = focusableElements[focusableElements.length - 1];

            if (!firstElement || !lastElement) {
                event.preventDefault();
                return;
            }

            if (event.shiftKey && document.activeElement === firstElement) {
                event.preventDefault();
                lastElement.focus();
            } else if (!event.shiftKey && document.activeElement === lastElement) {
                event.preventDefault();
                firstElement.focus();
            }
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
// Changes the form heading and button text based on the selected resource type.
    function updateRecommendationFormLabels() {
        if (!recommendHeading || !recommendSubmit) return;
        const isChannel = selectedResourceKind() === "youtube";
        recommendHeading.textContent = translate(isChannel ? "Recommend a New Channel" : "Recommend a New Website");
        recommendSubmit.textContent = translate(isChannel
            ? "Check and recommend channel"
            : "Check and recommend website");
        const resourceName = document.getElementById("resourceName");
        if (resourceName) {
            resourceName.placeholder = isChannel ? "e.g. Corey Schafer" : "e.g. MDN Web Docs";
        }
    }
// Saves the selected resource type so it can be restored later.
    function saveResourceKind(kind) {
        try {
            localStorage.setItem("rightguide-preferred-resource-kind", kind);
        } catch (error) {
            if (demoNote) {
                demoNote.textContent = translate("Your choice is active for this visit, but this browser could not save it.");
            }
        }
    }
// Loads the user's previously selected resource type from browser storage.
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
                demoNote.textContent = translate("Your browsing preference could not be loaded; choose a resource type to continue.");
            }
        }
    }
// Standardizes a resource URL before checking whether it already exists.
    function normalizeUrl(value) {
        const url = new URL(value);
        if (url.protocol !== "http:" && url.protocol !== "https:") {
            throw new Error("Enter a valid website address that begins with http:// or https://.");
        }
        const hostname = url.hostname.toLowerCase().replace(/^www\./, "");
        const pathname = url.pathname.replace(/\/+$/, "") || "/";
        return hostname + (url.port ? ":" + url.port : "") + pathname + url.search;
    }
// Checks whether the submitted resource is already in the resource list.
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
        recommendationStatus.textContent = translate(message);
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
// Sends a new resource recommendation to the backend for review.
    async function submitRecommendation(asGuest) {
        if (!pendingRecommendation) return;

        const submitButton = asGuest
            ? continueRecommendationAsGuest
            : recommendSubmit;

        if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = "Submitting...";
        }

        setFormStatus("Submitting your recommendation...", "");

        try {
            const payload = {
                submittedTitle: pendingRecommendation.title,
                submittedUrl: pendingRecommendation.url,
                description: pendingRecommendation.description
            };

            // Guest recommendations are anonymous and receive no guest token.

            const response = await fetch("/api/recommendations", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Accept": "application/json"
                },
                credentials: "same-origin",
                body: JSON.stringify(payload)
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || "Your recommendation could not be submitted."
                );
            }

            const submittedTitle = pendingRecommendation.title;

            pendingRecommendation = null;

            if (recommendationAuthDialog.open) {
                recommendationAuthDialog.close();
            }

            recommendationForm.reset();

            setFormStatus(
                submittedTitle +
                " was submitted successfully and is awaiting administrator review.",
                "is-success"
            );

        } catch (error) {
            console.error("Recommendation submission failed:", error);

            setFormStatus(
                error.message || "Unable to submit your recommendation. Please try again.",
                "is-error"
            );

            if (recommendationAuthDialog.open) {
                const authStatus = document.getElementById(
                    "recommendationAuthStatus"
                );

                if (authStatus) {
                    authStatus.textContent = error.message;
                    authStatus.className = "form-status is-error";
                }
            }

        } finally {
            if (submitButton) {
                submitButton.disabled = false;

                submitButton.textContent = asGuest
                    ? "Continue as guest"
                    : "Check and recommend channel";
            }
        }
    }

    if (recommendationForm) {
        recommendationForm.addEventListener("submit", async function (event) {
            event.preventDefault();

            recommendationStatus.textContent = "";
            recommendationStatus.className = "form-status";

            const title = document.getElementById("resourceName")
                .value.trim();

            const rawUrl = document.getElementById("resourceUrl")
                .value.trim();

            const languageSelect = document.getElementById(
                "recommendLanguage"
            );

            const description = document.getElementById(
                "resourceDescription"
            ).value.trim();

            if (!title || !rawUrl) {
                setFormStatus(
                    "Enter both the resource name and URL.",
                    "is-error"
                );
                return;
            }

            let normalizedUrl;

            try {
                normalizedUrl = normalizeUrl(rawUrl);
            } catch (error) {
                setFormStatus(
                    "Enter a valid http:// or https:// link.",
                    "is-error"
                );
                return;
            }

            const duplicate = findDuplicate(normalizedUrl);

            if (duplicate) {
                showDuplicate(duplicate);
                return;
            }

            const url = new URL(rawUrl);

            const hostname = url.hostname
                .toLowerCase()
                .replace(/^www\./, "");

            const isYouTube =
                hostname === "youtube.com" ||
                hostname.endsWith(".youtube.com");

            if (
                selectedResourceKind() === "youtube" &&
                !isYouTube
            ) {
                setFormStatus(
                    "That link is not a YouTube channel. Choose Website or enter a YouTube channel URL.",
                    "is-error"
                );
                return;
            }

            if (
                selectedResourceKind() === "website" &&
                isYouTube
            ) {
                setFormStatus(
                    "That is a YouTube link. Choose YouTube channel to recommend it.",
                    "is-error"
                );
                return;
            }

            const languageName =
                languageNames[languageSelect.value] ||
                languageSelect.options[languageSelect.selectedIndex].text;

            const descriptionWithLanguage =
                "Programming language: " + languageName +
                (description ? "\n\n" + description : "");

            pendingRecommendation = {
                title: title,
                url: url.href,
                description: descriptionWithLanguage,
                kind: selectedResourceKind(),
                language: languageName
            };

            if (pendingRecommendationSummary) {
                pendingRecommendationSummary.textContent =
                    title + " · " + translate(languageName);
            }

            let authenticated = false;
            try {
                const session = await window.RightGuideAuth.getSession();
                authenticated = Boolean(session && session.authenticated);
            } catch (error) {
                console.error("Could not check authentication:", error);
            }

            if (authenticated) {
                await submitRecommendation(false);
            } else if (recommendationAuthDialog && !recommendationAuthDialog.open) {
                recommendationAuthDialog.showModal();
            }
            return;
        });
    }

    if (continueRecommendationAsGuest) {
        continueRecommendationAsGuest.addEventListener(
            "click",
            async function () {
                await submitRecommendation(true);
            }
        );
    }

    if (recommendationAuthClose && recommendationAuthDialog) {
        recommendationAuthClose.addEventListener("click", function () {
            recommendationAuthDialog.close();
        });

        recommendationAuthDialog.addEventListener("click", function (event) {
            if (event.target === recommendationAuthDialog) {
                recommendationAuthDialog.close();
            }
        });

        recommendationAuthDialog.addEventListener("close", function () {
            const authStatus = document.getElementById(
                "recommendationAuthStatus"
            );

            if (authStatus) {
                authStatus.textContent = "";
                authStatus.className = "form-status";
            }

            // Keep pendingRecommendation when the user closes the dialog,
            // so they can reopen the form and submit again.
        });
    }
    // Handles clicks on resource voting buttons and checks the user's login status.
if (resourceGrid) resourceGrid.addEventListener("click", async function (event) {
    const target = event.target;
    if (!(target instanceof Element)) return;

    const button = target.closest("[data-vote-resource]");
    if (!button || button.disabled) return;

    const resource = resources.find(function (item) {
        return item.id === button.dataset.voteResource;
    });

    if (!resource) return;

    pendingResourceId = resource.id;

    pendingVoteResource.textContent =
        resource.title + " · " + translate(languageNames[resource.language]);

    voteStatus.textContent = "";
    voteStatus.className = "form-status";

    // Check the real PHP authentication session.
try {
    if (!window.RightGuideAuth) {
        throw new Error("Authentication service is unavailable.");
    }

    const session = await window.RightGuideAuth.getSession();

    if (session.authenticated) {
        // Registered user: show registered voting only.
        voteAsRegistered.hidden = false;
        voteLoginLink.hidden = true;
        voteRegisterLink.hidden = true;
        continueAsGuest.hidden = true;

    } else {
        // Guest: preserve existing guest-voting behavior.
        voteAsRegistered.hidden = true;
        voteLoginLink.hidden = false;
        voteRegisterLink.hidden = false;
        continueAsGuest.hidden = false;

        const voterKey = currentVoterKey();

        if (hasVoted(resource.id, voterKey)) {
            renderRecommendations();
            return;
        }
    }

} catch (error) {
        console.error("Session check failed:", error);

        // If session checking fails, don't assume the user is logged in.
        voteAsRegistered.hidden = true;
        voteLoginLink.hidden = false;
        voteRegisterLink.hidden = false;
        continueAsGuest.hidden = false;
    }

    voteDialog.showModal();
});
// Allows visitors without an account to vote using their guest token.
if (continueAsGuest) {
    continueAsGuest.addEventListener("click", async function () {
        if (!pendingResourceId) return;

        const token = createGuestToken();

        if (!token || !storageAvailable) {
            voteStatus.textContent =
                "Guest voting requires browser storage. Please sign in to vote.";
            voteStatus.className = "form-status is-error";
            return;
        }

        continueAsGuest.disabled = true;
        voteStatus.textContent = "Recording your vote...";
        voteStatus.className = "form-status";

        try {
            const resourceId = pendingResourceId;

            const response = await fetch(
                "/api/resources/" + encodeURIComponent(resourceId) + "/vote",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "Accept": "application/json"
                    },
                    body: JSON.stringify({
                        guestToken: token
                    })
                }
            );

            const result = await response.json();

            if (!response.ok) {
                if (response.status === 409) {
                    voteStatus.textContent =
                        "You have already voted for this resource.";
                } else {
                    voteStatus.textContent =
                        result.message || "Your vote could not be recorded.";
                }

                voteStatus.className = "form-status is-error";
                return;
            }

            // The server has successfully recorded the vote.
            // Update in-memory state before attempting localStorage.
            const voterKey = "guest:" + token;

            const priorVotes = Array.isArray(voteState.voters[voterKey])
                ? voteState.voters[voterKey]
                : [];

            const nextState = {
                counts: Object.assign({}, voteState.counts),
                voters: Object.assign({}, voteState.voters)
            };

            if (priorVotes.indexOf(resourceId) === -1) {
                nextState.voters[voterKey] = priorVotes.concat(resourceId);
            }

            voteState = nextState;

            let historySaved = true;

            try {
                localStorage.setItem(
                    "rightguide-resource-vote-state",
                    JSON.stringify(nextState)
                );
            } catch (storageError) {
                historySaved = false;
                showStorageError(
                    "Your vote was recorded, but this browser could not save local voting history."
                );
                console.error("Vote history storage failed:", storageError);
            }

            pendingResourceId = null;
voteDialog.close();

try {
    await loadResources();
} catch (refreshError) {
    console.error("Resource refresh failed after voting:", refreshError);
}

demoNote.textContent = historySaved
    ? "Your vote was recorded successfully."
    : "Your vote was recorded successfully on the server. Local voting history could not be saved.";

        } catch (error) {
            console.error("Voting error:", error);

            voteStatus.textContent =
                "Unable to confirm the voting result. Please refresh and check before trying again.";

            voteStatus.className = "form-status is-error";

        } finally {
            continueAsGuest.disabled = false;
        }
    });
}

// Sends a vote from a logged-in user to the backend.
if (voteAsRegistered) {
    voteAsRegistered.addEventListener("click", async function () {
        if (!pendingResourceId) return;

        voteAsRegistered.disabled = true;
        voteStatus.textContent = "Recording your vote...";
        voteStatus.className = "form-status";

        try {
            const response = await fetch(
                "/api/resources/" +
                encodeURIComponent(pendingResourceId) +
                "/vote/user",
                {
                    method: "POST",
                    headers: {
                        "Accept": "application/json"
                    },
                    credentials: "same-origin"
                }
            );

            const result = await response.json();

            if (response.status === 201 && result.success) {
                voteStatus.textContent = "Your vote was recorded successfully.";
                voteStatus.className = "form-status success";

                await loadResources();

                voteDialog.close();
                return;
            }

            if (response.status === 401) {
                voteStatus.textContent = "Your session has expired. Please log in again.";
            } else {
                voteStatus.textContent =
                    result.message || "Unable to record your vote.";
            }

            voteStatus.className = "form-status error";

        } catch (error) {
            console.error("Registered voting failed:", error);

            voteStatus.textContent =
                "A connection error occurred. Please try again.";

            voteStatus.className = "form-status error";

        } finally {
            voteAsRegistered.disabled = false;
        }
    });
}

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

// Handles new programming language suggestions submitted by visitors.
if (languageTitleForm) {
    languageTitleForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        const titleInput = document.getElementById("languageTitle");

        if (!titleInput || !languageTitleStatus) return;

        const title = titleInput.value.trim().replace(/\s+/g, " ");
        const normalizedTitle = normalizeLanguageTitle(title);

        languageTitleStatus.className = "form-status";

        if (!normalizedTitle) {
            languageTitleStatus.textContent =
                translate("Enter a programming language title.");
            languageTitleStatus.classList.add("is-error");
            return;
        }

        const publishedTitle = Object.keys(languageNames)
            .map(function (language) {
                return languageNames[language];
            })
            .find(function (language) {
                return normalizeLanguageTitle(language) === normalizedTitle;
            });

        if (publishedTitle) {
            languageTitleStatus.textContent =
                translate(publishedTitle) + " " +
                translate("is already published. It cannot be added again.");

            languageTitleStatus.classList.add("is-error");
            return;
        }

        const submitButton = languageTitleForm.querySelector(
            'button[type="submit"]'
        );

        if (submitButton) submitButton.disabled = true;

        languageTitleStatus.textContent = "Submitting suggestion...";

        try {
            const token = createGuestToken();

            if (!token) {
                throw new Error(
                    "A guest ID could not be created. Please try again."
                );
            }

            const response = await fetch("/api/language-suggestions", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Accept": "application/json"
                },
                credentials: "same-origin",
                body: JSON.stringify({
                    languageName: title,
                    guestToken: token
                })
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                if (response.status === 409) {
                    await loadLanguageSuggestions();
                }

                throw new Error(
                    result.message || "Unable to submit this suggestion."
                );
            }

            titleInput.value = "";

            languageTitleStatus.textContent =
                result.message || "Your suggestion was submitted for review.";

            languageTitleStatus.className = "form-status success";

            await loadLanguageSuggestions();

        } catch (error) {
            console.error("Language suggestion submission failed:", error);

            languageTitleStatus.textContent =
                error.message || "A connection error occurred. Please try again.";

            languageTitleStatus.className = "form-status is-error";

        } finally {
            if (submitButton) submitButton.disabled = false;
        }
    });
}
// Handles votes on programming language suggestions.
if (languageSuggestionList) {
    languageSuggestionList.addEventListener("click", async function (event) {
        const target = event.target;

        if (!(target instanceof Element)) return;

        const button = target.closest("[data-language-vote]");

        if (!button || button.disabled) return;

        const suggestionId = button.dataset.languageVote;

        if (!/^[0-9]+$/.test(suggestionId)) return;

        button.disabled = true;

        if (languageTitleStatus) {
            languageTitleStatus.textContent = "Recording your vote...";
            languageTitleStatus.className = "form-status";
        }

        try {
            const token = createGuestToken();

            if (!token) {
                throw new Error(
                    "A guest ID could not be created. Please try again."
                );
            }

            const response = await fetch(
                "/api/language-suggestions/" +
                encodeURIComponent(suggestionId) +
                "/vote",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "Accept": "application/json"
                    },
                    credentials: "same-origin",
                    body: JSON.stringify({
                        guestToken: token
                    })
                }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || "Unable to record your vote."
                );
            }

            if (languageTitleStatus) {
                languageTitleStatus.textContent =
                    result.message || "Your vote was recorded successfully.";

                languageTitleStatus.className = "form-status success";
            }

            await loadLanguageSuggestions();

        } catch (error) {
            console.error("Language suggestion voting failed:", error);

            if (languageTitleStatus) {
                languageTitleStatus.textContent =
                    error.message || "A connection error occurred. Please try again.";

                languageTitleStatus.className = "form-status is-error";
            }

            await loadLanguageSuggestions();
        }
    });
}

// Shows or hides the additional details of promoted resources.
if (spotlightGrid) {
    spotlightGrid.addEventListener("click", function (event) {
        if (!(event.target instanceof Element)) return;

        const button = event.target.closest(".spotlight-details");

        if (!button || !spotlightGrid.contains(button)) return;

        const card = button.closest(".spotlight-card");
        const description = card
            ? card.querySelector(".spotlight-description")
            : null;

        if (!description) return;

        const isExpanded =
            button.getAttribute("aria-expanded") === "true";

        button.setAttribute("aria-expanded", String(!isExpanded));
        button.textContent = translate(
            isExpanded ? "Details" : "Hide Details"
        );

        description.hidden = isExpanded;
    });
}
// Applies the saved language and loads the homepage data when the page starts.
    applyLanguage(activeLanguage);
    if (!languagePreferenceAvailable && demoNote) {
        demoNote.textContent = translate("Your language preference could not be saved in this browser.");
    }

    if (resourceGrid) {
    restoreResourceKind();
    voteState = readVoteState();
    loadResources();
}

if (spotlightGrid) {
    loadHomePagePromotions();
}

if (languageSuggestionList) {
    loadLanguageSuggestions();
}
    if (recommendationForm) updateRecommendationFormLabels();
// Changes the website language and saves the user's language preference.
    if (languageSelector) languageSelector.addEventListener("change", function () {
        applyLanguage(languageSelector.value);
        try {
            localStorage.setItem("rightguide-language", activeLanguage);
            languagePreferenceAvailable = true;
        } catch (error) {
            languagePreferenceAvailable = false;
            if (demoNote) {
                demoNote.textContent = translate("Your language preference could not be saved in this browser.");
            }
        }
        if (resourceGrid) renderRecommendations();
        if (languageSuggestionList) renderLanguageSuggestions();
        updateRecommendationFormLabels();
    });
    })();