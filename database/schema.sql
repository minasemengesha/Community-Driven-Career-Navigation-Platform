-- Active: 1797085378778@@127.0.0.1@3306@rightguidedb
-- Active: 1797085378778@@127.0.0.1@3306@rightGuideDB
-- Community-Driven Career Navigation Platform database schema
-- Requires MySQL 8.0.16+ for enforced CHECK constraints.
CREATE DATABASE IF NOT EXISTS rightGuideDB
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;
USE rightGuideDB;

CREATE TABLE users (
    userId BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    name VARCHAR(150) NOT NULL,
    email VARCHAR(254) NOT NULL,
    username VARCHAR(50) NULL,
    location VARCHAR(120) NULL,
    bio VARCHAR(300) NULL,
    profilePhoto VARCHAR(255) NULL,
    passwordHash VARCHAR(255) NOT NULL,
    isActive BOOLEAN NOT NULL DEFAULT TRUE,
    createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (userId),
    UNIQUE KEY uqUsersEmail (email),
    UNIQUE KEY uqUsersUsername (username)
) ENGINE=InnoDB;


CREATE TABLE roles (
    roleId BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    roleName VARCHAR(50) NOT NULL,
    roleDescription VARCHAR(255) NULL,
    isActive BOOLEAN NOT NULL DEFAULT TRUE,
    createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (roleId),
    UNIQUE KEY uqRolesRoleName (roleName)
) ENGINE=InnoDB;

CREATE TABLE userRoles (
    userId BIGINT UNSIGNED NOT NULL,
    roleId BIGINT UNSIGNED NOT NULL,
    assignedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (userId, roleId),

    KEY idxUserRolesRoleId (roleId),

    CONSTRAINT fkUserRolesUser
        FOREIGN KEY (userId)
        REFERENCES users(userId)
        ON DELETE CASCADE,

    CONSTRAINT fkUserRolesRole
        FOREIGN KEY (roleId)
        REFERENCES roles(roleId)
        ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE guestIdentifiers (
    guestId BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    identifierHash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    lastSeenAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (guestId),
    UNIQUE KEY uq_guestIdentifiers_identifierHash (identifierHash)
) ENGINE=InnoDB;

CREATE TABLE languageSuggestions (
    suggestionId BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    languageName VARCHAR(100) NOT NULL,
    description TEXT NULL,

    suggestedByUserId BIGINT UNSIGNED NULL,
    suggestedByGuestId BIGINT UNSIGNED NULL,

    suggestionStatus ENUM('pending', 'approved', 'rejected')
        NOT NULL DEFAULT 'pending',

    createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (suggestionId),

    UNIQUE KEY uq_languageSuggestions_languageName (languageName),

    KEY idx_languageSuggestions_status_createdAt
        (suggestionStatus, createdAt),

    KEY idx_languageSuggestions_userId (suggestedByUserId),
    KEY idx_languageSuggestions_guestId (suggestedByGuestId),

    CONSTRAINT chk_languageSuggestions_submitter
        CHECK (
            (suggestedByUserId IS NOT NULL AND suggestedByGuestId IS NULL)
            OR
            (suggestedByUserId IS NULL AND suggestedByGuestId IS NOT NULL)
        ),

    CONSTRAINT fk_languageSuggestions_user
        FOREIGN KEY (suggestedByUserId)
        REFERENCES users(userId)
        ON DELETE RESTRICT,

    CONSTRAINT fk_languageSuggestions_guest
        FOREIGN KEY (suggestedByGuestId)
        REFERENCES guestIdentifiers(guestId)
        ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE languageSuggestionVotes (
    suggestionVoteId BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    suggestionId BIGINT UNSIGNED NOT NULL,

    userId BIGINT UNSIGNED NULL,
    guestId BIGINT UNSIGNED NULL,

    votedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (suggestionVoteId),

    UNIQUE KEY uq_languageSuggestionVotes_user
        (suggestionId, userId),

    UNIQUE KEY uq_languageSuggestionVotes_guest
        (suggestionId, guestId),

    KEY idx_languageSuggestionVotes_userId (userId),
    KEY idx_languageSuggestionVotes_guestId (guestId),

    CONSTRAINT chk_languageSuggestionVotes_voter
        CHECK (
            (userId IS NOT NULL AND guestId IS NULL)
            OR
            (userId IS NULL AND guestId IS NOT NULL)
        ),

    CONSTRAINT fk_languageSuggestionVotes_suggestion
        FOREIGN KEY (suggestionId)
        REFERENCES languageSuggestions(suggestionId)
        ON DELETE CASCADE,

    CONSTRAINT fk_languageSuggestionVotes_user
        FOREIGN KEY (userId)
        REFERENCES users(userId)
        ON DELETE CASCADE,

    CONSTRAINT fk_languageSuggestionVotes_guest
        FOREIGN KEY (guestId)
        REFERENCES guestIdentifiers(guestId)
        ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE learningTopics (
    topicId BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    topicName VARCHAR(120) NOT NULL,
    description TEXT NULL,
    createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (topicId),
    UNIQUE KEY uq_learningTopics_topicName (topicName)
) ENGINE=InnoDB;

CREATE TABLE resourceCategories (
    categoryId BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    categoryName VARCHAR(100) NOT NULL,
    description TEXT NULL,
    PRIMARY KEY (categoryId),
    UNIQUE KEY uq_resourceCategories_categoryName (categoryName)
) ENGINE=InnoDB;

CREATE TABLE resources (
    resourceId BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    categoryId BIGINT UNSIGNED NOT NULL,
    topicId BIGINT UNSIGNED NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT NULL,
    resourceUrl VARCHAR(2048) NOT NULL,
    resourceType ENUM('youtube_channel', 'website', 'other') NOT NULL,
    accessType ENUM('free', 'paid') NOT NULL,
    certificateStatus ENUM('available', 'unavailable') NOT NULL DEFAULT 'unavailable',
    resourceStatus ENUM('pending', 'published', 'rejected', 'archived') NOT NULL DEFAULT 'pending',
    resourceRank INT UNSIGNED NULL,
    isFeatured BOOLEAN NOT NULL DEFAULT FALSE,
    createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (resourceId),
    KEY idx_resources_categoryId (categoryId),
    KEY idx_resources_topicId (topicId),
    KEY idx_resources_status_featured (resourceStatus, isFeatured),
    KEY idx_resources_title (title),
    CONSTRAINT fk_resources_category
        FOREIGN KEY (categoryId) REFERENCES resourceCategories (categoryId)
        ON DELETE RESTRICT,
    CONSTRAINT fk_resources_topic
        FOREIGN KEY (topicId) REFERENCES learningTopics (topicId)
        ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE recommendations (
    recommendationId BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    resourceId BIGINT UNSIGNED NULL,
    userId BIGINT UNSIGNED NULL,
    guestId BIGINT UNSIGNED NULL,
    submittedTitle VARCHAR(255) NOT NULL,
    submittedUrl VARCHAR(2048) NOT NULL,
    description TEXT NULL,
    recommendationStatus ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
    submittedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (recommendationId),
    KEY idx_recommendations_resourceId (resourceId),
    KEY idx_recommendations_userId (userId),
    KEY idx_recommendations_guestId (guestId),
    KEY idx_recommendations_status_submittedAt (recommendationStatus, submittedAt),
    CONSTRAINT chk_recommendations_submitter
        CHECK ((userId IS NOT NULL AND guestId IS NULL)
            OR (userId IS NULL AND guestId IS NOT NULL)),
    CONSTRAINT fk_recommendations_resource
        FOREIGN KEY (resourceId) REFERENCES resources (resourceId)
        ON DELETE SET NULL,
    CONSTRAINT fk_recommendations_user
        FOREIGN KEY (userId) REFERENCES users (userId)
        ON DELETE RESTRICT,
    CONSTRAINT fk_recommendations_guest
        FOREIGN KEY (guestId) REFERENCES guestIdentifiers (guestId)
        ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE votes (
    voteId BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    resourceId BIGINT UNSIGNED NOT NULL,
    userId BIGINT UNSIGNED NULL,
    guestId BIGINT UNSIGNED NULL,
    votedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (voteId),
    UNIQUE KEY uq_votes_resource_user (resourceId, userId),
    UNIQUE KEY uq_votes_resource_guest (resourceId, guestId),
    CONSTRAINT chk_votes_voter
        CHECK ((userId IS NOT NULL AND guestId IS NULL)
            OR (userId IS NULL AND guestId IS NOT NULL)),
    CONSTRAINT fk_votes_resource
        FOREIGN KEY (resourceId) REFERENCES resources (resourceId)
        ON DELETE CASCADE,
    CONSTRAINT fk_votes_user
        FOREIGN KEY (userId) REFERENCES users (userId)
        ON DELETE CASCADE,
    CONSTRAINT fk_votes_guest
        FOREIGN KEY (guestId) REFERENCES guestIdentifiers (guestId)
        ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE topicRequests (
    requestId BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    userId BIGINT UNSIGNED NOT NULL,
    topicName VARCHAR(120) NOT NULL,
    description TEXT NULL,
    requestStatus ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
    submittedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (requestId),
    KEY idx_topicRequests_userId (userId),
    KEY idx_topicRequests_status (requestStatus),
    CONSTRAINT fk_topicRequests_user
        FOREIGN KEY (userId) REFERENCES users (userId)
        ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE promotionPackages (
    packageId BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    packageName VARCHAR(100) NOT NULL,
    advertisementFormat VARCHAR(100) NOT NULL,
    durationDays SMALLINT UNSIGNED NOT NULL,
    feeAmount DECIMAL(10, 2) UNSIGNED NOT NULL,
    isActive BOOLEAN NOT NULL DEFAULT TRUE,
    PRIMARY KEY (packageId),
    UNIQUE KEY uq_promotionPackages_packageName (packageName),
    CONSTRAINT chk_promotionPackages_duration CHECK (durationDays > 0)
) ENGINE=InnoDB;

CREATE TABLE promotionRequests (
    promotionRequestId BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    userId BIGINT UNSIGNED NOT NULL,
    resourceId BIGINT UNSIGNED NOT NULL,
    packageId BIGINT UNSIGNED NOT NULL,
    promotionType ENUM('paid', 'points') NOT NULL DEFAULT 'paid',
    promotionStatus ENUM('pending', 'approved', 'rejected', 'completed', 'cancelled')
        NOT NULL DEFAULT 'pending',
    -- Store the agreed price at request time so package price changes do not rewrite history.
    feeAmount DECIMAL(10, 2) UNSIGNED NOT NULL,
    requestedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (promotionRequestId),
    KEY idx_promotionRequests_userId (userId),
    KEY idx_promotionRequests_resourceId (resourceId),
    KEY idx_promotionRequests_packageId (packageId),
    KEY idx_promotionRequests_status_requestedAt (promotionStatus, requestedAt),
    CONSTRAINT chk_promotionRequests_fee
        CHECK ((promotionType = 'paid') OR (promotionType = 'points' AND feeAmount = 0)),
    CONSTRAINT fk_promotionRequests_user
        FOREIGN KEY (userId) REFERENCES users (userId)
        ON DELETE RESTRICT,
    CONSTRAINT fk_promotionRequests_resource
        FOREIGN KEY (resourceId) REFERENCES resources (resourceId)
        ON DELETE RESTRICT,
    CONSTRAINT fk_promotionRequests_package
        FOREIGN KEY (packageId) REFERENCES promotionPackages (packageId)
        ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE paymentEvidence (
    evidenceId BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    promotionRequestId BIGINT UNSIGNED NOT NULL,
    filePath VARCHAR(1024) NOT NULL,
    uploadedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (evidenceId),
    KEY idx_paymentEvidence_promotionRequestId (promotionRequestId),
    CONSTRAINT fk_paymentEvidence_promotionRequest
        FOREIGN KEY (promotionRequestId) REFERENCES promotionRequests (promotionRequestId)
        ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE paymentVerifications (
    verificationId BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    evidenceId BIGINT UNSIGNED NOT NULL,
    agentId BIGINT UNSIGNED NULL,
    verificationStatus ENUM('pending', 'verified', 'rejected') NOT NULL DEFAULT 'pending',
    verificationNote TEXT NULL,
    verifiedAt DATETIME NULL,
    PRIMARY KEY (verificationId),
    KEY idx_paymentVerifications_evidenceId (evidenceId),
    KEY idx_paymentVerifications_agentId (agentId),
    CONSTRAINT chk_paymentVerifications_decision
        CHECK ((verificationStatus = 'pending' AND agentId IS NULL AND verifiedAt IS NULL)
            OR (verificationStatus IN ('verified', 'rejected')
                AND agentId IS NOT NULL AND verifiedAt IS NOT NULL)),
    CONSTRAINT fk_paymentVerifications_evidence
        FOREIGN KEY (evidenceId) REFERENCES paymentEvidence (evidenceId)
        ON DELETE CASCADE,
    CONSTRAINT fk_paymentVerifications_agent
        FOREIGN KEY (agentId) REFERENCES users (userId)
        ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE promotionPlacements (
    placementId BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    promotionRequestId BIGINT UNSIGNED NOT NULL,
    placementLocation VARCHAR(100) NOT NULL,
    startDate DATETIME NOT NULL,
    endDate DATETIME NOT NULL,
    placementStatus ENUM('scheduled', 'active', 'completed', 'cancelled')
        NOT NULL DEFAULT 'scheduled',
    PRIMARY KEY (placementId),
    KEY idx_promotionPlacements_requestId (promotionRequestId),
    KEY idx_promotionPlacements_schedule (placementStatus, startDate, endDate),
    CONSTRAINT chk_promotionPlacements_dates CHECK (endDate > startDate),
    CONSTRAINT fk_promotionPlacements_request
        FOREIGN KEY (promotionRequestId) REFERENCES promotionRequests (promotionRequestId)
        ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE promotionComplaints (
    complaintId BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    promotionRequestId BIGINT UNSIGNED NOT NULL,
    userId BIGINT UNSIGNED NOT NULL,
    complaintDescription TEXT NOT NULL,
    complaintStatus ENUM('open', 'in_review', 'resolved', 'rejected') NOT NULL DEFAULT 'open',
    submittedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (complaintId),
    KEY idx_promotionComplaints_requestId (promotionRequestId),
    KEY idx_promotionComplaints_userId (userId),
    KEY idx_promotionComplaints_status (complaintStatus),
    CONSTRAINT fk_promotionComplaints_request
        FOREIGN KEY (promotionRequestId) REFERENCES promotionRequests (promotionRequestId)
        ON DELETE CASCADE,
    CONSTRAINT fk_promotionComplaints_user
        FOREIGN KEY (userId) REFERENCES users (userId)
        ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE pointTransactions (
    transactionId BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    userId BIGINT UNSIGNED NOT NULL,
    recommendationId BIGINT UNSIGNED NULL,
    points INT UNSIGNED NOT NULL,
    transactionType ENUM('award', 'deduction') NOT NULL,
    description VARCHAR(255) NOT NULL,
    createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (transactionId),
    UNIQUE KEY uq_pointTransactions_recommendationId (recommendationId),
    KEY idx_pointTransactions_userId_createdAt (userId, createdAt),
    CONSTRAINT chk_pointTransactions_points CHECK (points > 0),
    CONSTRAINT fk_pointTransactions_user
        FOREIGN KEY (userId) REFERENCES users (userId)
        ON DELETE RESTRICT,
    CONSTRAINT fk_pointTransactions_recommendation
        FOREIGN KEY (recommendationId) REFERENCES recommendations (recommendationId)
        ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE rewardRedemptions (
    redemptionId BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    userId BIGINT UNSIGNED NOT NULL,
    promotionRequestId BIGINT UNSIGNED NOT NULL,
    pointsUsed INT UNSIGNED NOT NULL,
    redemptionStatus ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
    redeemedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (redemptionId),
    UNIQUE KEY uq_rewardRedemptions_promotionRequestId (promotionRequestId),
    KEY idx_rewardRedemptions_userId (userId),
    KEY idx_rewardRedemptions_status (redemptionStatus),
    CONSTRAINT chk_rewardRedemptions_points CHECK (pointsUsed > 0),
    CONSTRAINT fk_rewardRedemptions_user
        FOREIGN KEY (userId) REFERENCES users (userId)
        ON DELETE RESTRICT,
    CONSTRAINT fk_rewardRedemptions_promotionRequest
        FOREIGN KEY (promotionRequestId) REFERENCES promotionRequests (promotionRequestId)
        ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE notifications (
    notificationId BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    userId BIGINT UNSIGNED NOT NULL,
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    isRead BOOLEAN NOT NULL DEFAULT FALSE,
    createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (notificationId),
    KEY idx_notifications_user_read_created (userId, isRead, createdAt),
    CONSTRAINT fk_notifications_user
        FOREIGN KEY (userId) REFERENCES users (userId)
        ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE announcements (
    announcementId BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    adminId BIGINT UNSIGNED NOT NULL,
    title VARCHAR(200) NOT NULL,
    content TEXT NOT NULL,
    announcementStatus ENUM('draft', 'published', 'archived') NOT NULL DEFAULT 'draft',
    publishedAt DATETIME NULL,
    createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (announcementId),
    KEY idx_announcements_status_publishedAt (announcementStatus, publishedAt),
    CONSTRAINT fk_announcements_admin
        FOREIGN KEY (adminId) REFERENCES users (userId)
        ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE supportTickets (
    ticketId BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    userId BIGINT UNSIGNED NOT NULL,
    promotionRequestId BIGINT UNSIGNED NULL,
    subject VARCHAR(200) NOT NULL,
    ticketStatus ENUM('open', 'in_progress', 'resolved', 'closed') NOT NULL DEFAULT 'open',
    createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (ticketId),
    KEY idx_supportTickets_userId (userId),
    KEY idx_supportTickets_promotionRequestId (promotionRequestId),
    KEY idx_supportTickets_status_updatedAt (ticketStatus, updatedAt),
    CONSTRAINT fk_supportTickets_user
        FOREIGN KEY (userId) REFERENCES users (userId)
        ON DELETE RESTRICT,
    CONSTRAINT fk_supportTickets_promotionRequest
        FOREIGN KEY (promotionRequestId) REFERENCES promotionRequests (promotionRequestId)
        ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE supportMessages (
    messageId BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    ticketId BIGINT UNSIGNED NOT NULL,
    senderId BIGINT UNSIGNED NOT NULL,
    messageBody TEXT NOT NULL,
    sentAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (messageId),
    KEY idx_supportMessages_ticket_sentAt (ticketId, sentAt),
    KEY idx_supportMessages_senderId (senderId),
    CONSTRAINT fk_supportMessages_ticket
        FOREIGN KEY (ticketId) REFERENCES supportTickets (ticketId)
        ON DELETE CASCADE,
    CONSTRAINT fk_supportMessages_sender
        FOREIGN KEY (senderId) REFERENCES users (userId)
        ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE system_costs (
    cost_id INT AUTO_INCREMENT PRIMARY KEY,
    cost_month CHAR(7) NOT NULL, -- e.g. '2026-12'
    category VARCHAR(80) NOT NULL,
    amount DECIMAL(10,2) NOT NULL
)ENGINE=InnoDB;

CREATE TABLE staticPages (
    pageId BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    pageSlug VARCHAR(100) NOT NULL,
    pageTitle VARCHAR(200) NOT NULL,
    pageContent LONGTEXT NOT NULL,
    updatedBy BIGINT UNSIGNED NULL,
    updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (pageId),
    UNIQUE KEY uq_staticPages_pageSlug (pageSlug),
    CONSTRAINT fk_staticPages_updatedBy
        FOREIGN KEY (updatedBy) REFERENCES users (userId)
        ON DELETE SET NULL
) ENGINE=InnoDB;

USE rightGuideDB;

INSERT INTO users
    (name, email, username, passwordHash)
VALUES
(
    'System Owner',
    'minomengmain@gmail.com',
    NULL,
    '$2y$12$QLuR2i19CqmGTgg5hdrkG.CC6FKsYmt4OspZABU3hYdY3wkLZoZiO'
);

INSERT INTO roles (roleName, roleDescription)
VALUES
('owner', 'The system owner'),
('admin', 'The system administrator that focus more in technical works'),
('customer_support_agent', 'Customer support agent'),
('registered_user', 'Registered platform user'),
('promoter', 'Promoter of the platform'),
('guest_user', 'Unregistered platform user');

INSERT INTO userRoles (userId, roleId)
SELECT u.userId, r.roleId
FROM users u
JOIN roles r ON r.roleName = 'owner'
WHERE u.email = 'minomengmain@gmail.com';

USE rightGuideDB;

SELECT
    u.userId,
    u.name,
    u.email,
    u.isActive,
    r.roleName
FROM users u
LEFT JOIN userRoles ur ON u.userId = ur.userId
LEFT JOIN roles r ON ur.roleId = r.roleId
ORDER BY u.userId;

USE rightGuideDB;
SHOW TABLES;
SHOW TABLES LIKE 'resourceVotes';
DESCRIBE votes;

SHOW CREATE TABLE votes;