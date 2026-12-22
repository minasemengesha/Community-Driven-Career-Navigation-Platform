USE rightGuideDB;

INSERT INTO recommendations (
    resourceId,
    userId,
    guestId,
    submittedTitle,
    submittedUrl,
    description,
    recommendationStatus
)
VALUES (
    NULL,
    2,
    NULL,
    'RightGuide Test Recommendation',
    'https://developer.mozilla.org/',
    'Temporary recommendation for testing the admin approval workflow.',
    'pending'
);