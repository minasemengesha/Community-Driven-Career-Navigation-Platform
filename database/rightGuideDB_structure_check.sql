-- MySQL dump 10.13  Distrib 8.0.46, for Win64 (x86_64)
--
-- Host: localhost    Database: rightGuideDB
-- ------------------------------------------------------
-- Server version	8.0.46

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `announcements`
--

DROP TABLE IF EXISTS `announcements`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `announcements` (
  `announcementId` bigint unsigned NOT NULL AUTO_INCREMENT,
  `adminId` bigint unsigned NOT NULL,
  `title` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL,
  `content` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `announcementStatus` enum('draft','published','archived') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'draft',
  `publishedAt` datetime DEFAULT NULL,
  `createdAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`announcementId`),
  KEY `idx_announcements_status_publishedAt` (`announcementStatus`,`publishedAt`),
  KEY `fk_announcements_admin` (`adminId`),
  CONSTRAINT `fk_announcements_admin` FOREIGN KEY (`adminId`) REFERENCES `users` (`userId`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `guestidentifiers`
--

DROP TABLE IF EXISTS `guestidentifiers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `guestidentifiers` (
  `guestId` bigint unsigned NOT NULL AUTO_INCREMENT,
  `identifierHash` char(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `createdAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `lastSeenAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`guestId`),
  UNIQUE KEY `uq_guestIdentifiers_identifierHash` (`identifierHash`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `languagesuggestions`
--

DROP TABLE IF EXISTS `languagesuggestions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `languagesuggestions` (
  `suggestionId` bigint unsigned NOT NULL AUTO_INCREMENT,
  `languageName` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `suggestedByUserId` bigint unsigned DEFAULT NULL,
  `suggestedByGuestId` bigint unsigned DEFAULT NULL,
  `suggestionStatus` enum('pending','approved','rejected') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending',
  `createdAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`suggestionId`),
  UNIQUE KEY `uq_languageSuggestions_languageName` (`languageName`),
  KEY `idx_languageSuggestions_status_createdAt` (`suggestionStatus`,`createdAt`),
  KEY `idx_languageSuggestions_userId` (`suggestedByUserId`),
  KEY `idx_languageSuggestions_guestId` (`suggestedByGuestId`),
  CONSTRAINT `fk_languageSuggestions_guest` FOREIGN KEY (`suggestedByGuestId`) REFERENCES `guestidentifiers` (`guestId`) ON DELETE RESTRICT,
  CONSTRAINT `fk_languageSuggestions_user` FOREIGN KEY (`suggestedByUserId`) REFERENCES `users` (`userId`) ON DELETE RESTRICT,
  CONSTRAINT `chk_languageSuggestions_submitter` CHECK ((((`suggestedByUserId` is not null) and (`suggestedByGuestId` is null)) or ((`suggestedByUserId` is null) and (`suggestedByGuestId` is not null))))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `languagesuggestionvotes`
--

DROP TABLE IF EXISTS `languagesuggestionvotes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `languagesuggestionvotes` (
  `suggestionVoteId` bigint unsigned NOT NULL AUTO_INCREMENT,
  `suggestionId` bigint unsigned NOT NULL,
  `userId` bigint unsigned DEFAULT NULL,
  `guestId` bigint unsigned DEFAULT NULL,
  `votedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`suggestionVoteId`),
  UNIQUE KEY `uq_languageSuggestionVotes_user` (`suggestionId`,`userId`),
  UNIQUE KEY `uq_languageSuggestionVotes_guest` (`suggestionId`,`guestId`),
  KEY `idx_languageSuggestionVotes_userId` (`userId`),
  KEY `idx_languageSuggestionVotes_guestId` (`guestId`),
  CONSTRAINT `fk_languageSuggestionVotes_guest` FOREIGN KEY (`guestId`) REFERENCES `guestidentifiers` (`guestId`) ON DELETE CASCADE,
  CONSTRAINT `fk_languageSuggestionVotes_suggestion` FOREIGN KEY (`suggestionId`) REFERENCES `languagesuggestions` (`suggestionId`) ON DELETE CASCADE,
  CONSTRAINT `fk_languageSuggestionVotes_user` FOREIGN KEY (`userId`) REFERENCES `users` (`userId`) ON DELETE CASCADE,
  CONSTRAINT `chk_languageSuggestionVotes_voter` CHECK ((((`userId` is not null) and (`guestId` is null)) or ((`userId` is null) and (`guestId` is not null))))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `learningtopics`
--

DROP TABLE IF EXISTS `learningtopics`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `learningtopics` (
  `topicId` bigint unsigned NOT NULL AUTO_INCREMENT,
  `topicName` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `createdAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`topicId`),
  UNIQUE KEY `uq_learningTopics_topicName` (`topicName`)
) ENGINE=InnoDB AUTO_INCREMENT=25 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `notifications`
--

DROP TABLE IF EXISTS `notifications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `notifications` (
  `notificationId` bigint unsigned NOT NULL AUTO_INCREMENT,
  `userId` bigint unsigned NOT NULL,
  `title` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL,
  `message` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `isRead` tinyint(1) NOT NULL DEFAULT '0',
  `createdAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`notificationId`),
  KEY `idx_notifications_user_read_created` (`userId`,`isRead`,`createdAt`),
  CONSTRAINT `fk_notifications_user` FOREIGN KEY (`userId`) REFERENCES `users` (`userId`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `paymentevidence`
--

DROP TABLE IF EXISTS `paymentevidence`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `paymentevidence` (
  `evidenceId` bigint unsigned NOT NULL AUTO_INCREMENT,
  `promotionRequestId` bigint unsigned NOT NULL,
  `filePath` varchar(1024) COLLATE utf8mb4_unicode_ci NOT NULL,
  `uploadedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`evidenceId`),
  KEY `idx_paymentEvidence_promotionRequestId` (`promotionRequestId`),
  CONSTRAINT `fk_paymentEvidence_promotionRequest` FOREIGN KEY (`promotionRequestId`) REFERENCES `promotionrequests` (`promotionRequestId`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `paymentverifications`
--

DROP TABLE IF EXISTS `paymentverifications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `paymentverifications` (
  `verificationId` bigint unsigned NOT NULL AUTO_INCREMENT,
  `evidenceId` bigint unsigned NOT NULL,
  `agentId` bigint unsigned DEFAULT NULL,
  `verificationStatus` enum('pending','verified','rejected') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending',
  `verificationNote` text COLLATE utf8mb4_unicode_ci,
  `verifiedAt` datetime DEFAULT NULL,
  PRIMARY KEY (`verificationId`),
  KEY `idx_paymentVerifications_evidenceId` (`evidenceId`),
  KEY `idx_paymentVerifications_agentId` (`agentId`),
  CONSTRAINT `fk_paymentVerifications_agent` FOREIGN KEY (`agentId`) REFERENCES `users` (`userId`) ON DELETE RESTRICT,
  CONSTRAINT `fk_paymentVerifications_evidence` FOREIGN KEY (`evidenceId`) REFERENCES `paymentevidence` (`evidenceId`) ON DELETE CASCADE,
  CONSTRAINT `chk_paymentVerifications_decision` CHECK ((((`verificationStatus` = _utf8mb4'pending') and (`agentId` is null) and (`verifiedAt` is null)) or ((`verificationStatus` in (_utf8mb4'verified',_utf8mb4'rejected')) and (`agentId` is not null) and (`verifiedAt` is not null))))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `pointtransactions`
--

DROP TABLE IF EXISTS `pointtransactions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `pointtransactions` (
  `transactionId` bigint unsigned NOT NULL AUTO_INCREMENT,
  `userId` bigint unsigned NOT NULL,
  `recommendationId` bigint unsigned DEFAULT NULL,
  `points` int unsigned NOT NULL,
  `transactionType` enum('award','deduction') COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `createdAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`transactionId`),
  UNIQUE KEY `uq_pointTransactions_recommendationId` (`recommendationId`),
  KEY `idx_pointTransactions_userId_createdAt` (`userId`,`createdAt`),
  CONSTRAINT `fk_pointTransactions_recommendation` FOREIGN KEY (`recommendationId`) REFERENCES `recommendations` (`recommendationId`) ON DELETE SET NULL,
  CONSTRAINT `fk_pointTransactions_user` FOREIGN KEY (`userId`) REFERENCES `users` (`userId`) ON DELETE RESTRICT,
  CONSTRAINT `chk_pointTransactions_points` CHECK ((`points` > 0))
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `promotioncomplaints`
--

DROP TABLE IF EXISTS `promotioncomplaints`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `promotioncomplaints` (
  `complaintId` bigint unsigned NOT NULL AUTO_INCREMENT,
  `promotionRequestId` bigint unsigned NOT NULL,
  `userId` bigint unsigned NOT NULL,
  `complaintDescription` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `complaintStatus` enum('open','in_review','resolved','rejected') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'open',
  `submittedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`complaintId`),
  KEY `idx_promotionComplaints_requestId` (`promotionRequestId`),
  KEY `idx_promotionComplaints_userId` (`userId`),
  KEY `idx_promotionComplaints_status` (`complaintStatus`),
  CONSTRAINT `fk_promotionComplaints_request` FOREIGN KEY (`promotionRequestId`) REFERENCES `promotionrequests` (`promotionRequestId`) ON DELETE CASCADE,
  CONSTRAINT `fk_promotionComplaints_user` FOREIGN KEY (`userId`) REFERENCES `users` (`userId`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `promotionpackages`
--

DROP TABLE IF EXISTS `promotionpackages`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `promotionpackages` (
  `packageId` bigint unsigned NOT NULL AUTO_INCREMENT,
  `packageName` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `advertisementFormat` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `durationDays` smallint unsigned NOT NULL,
  `feeAmount` decimal(10,2) unsigned NOT NULL,
  `isActive` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`packageId`),
  UNIQUE KEY `uq_promotionPackages_packageName` (`packageName`),
  CONSTRAINT `chk_promotionPackages_duration` CHECK ((`durationDays` > 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `promotionplacements`
--

DROP TABLE IF EXISTS `promotionplacements`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `promotionplacements` (
  `placementId` bigint unsigned NOT NULL AUTO_INCREMENT,
  `promotionRequestId` bigint unsigned NOT NULL,
  `placementLocation` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `startDate` datetime NOT NULL,
  `endDate` datetime NOT NULL,
  `placementStatus` enum('scheduled','active','completed','cancelled') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'scheduled',
  PRIMARY KEY (`placementId`),
  KEY `idx_promotionPlacements_requestId` (`promotionRequestId`),
  KEY `idx_promotionPlacements_schedule` (`placementStatus`,`startDate`,`endDate`),
  CONSTRAINT `fk_promotionPlacements_request` FOREIGN KEY (`promotionRequestId`) REFERENCES `promotionrequests` (`promotionRequestId`) ON DELETE CASCADE,
  CONSTRAINT `chk_promotionPlacements_dates` CHECK ((`endDate` > `startDate`))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `promotionrequests`
--

DROP TABLE IF EXISTS `promotionrequests`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `promotionrequests` (
  `promotionRequestId` bigint unsigned NOT NULL AUTO_INCREMENT,
  `userId` bigint unsigned NOT NULL,
  `resourceId` bigint unsigned NOT NULL,
  `packageId` bigint unsigned NOT NULL,
  `promotionType` enum('paid','points') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'paid',
  `promotionStatus` enum('pending','approved','rejected','completed','cancelled') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending',
  `feeAmount` decimal(10,2) unsigned NOT NULL,
  `requestedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`promotionRequestId`),
  KEY `idx_promotionRequests_userId` (`userId`),
  KEY `idx_promotionRequests_resourceId` (`resourceId`),
  KEY `idx_promotionRequests_packageId` (`packageId`),
  KEY `idx_promotionRequests_status_requestedAt` (`promotionStatus`,`requestedAt`),
  CONSTRAINT `fk_promotionRequests_package` FOREIGN KEY (`packageId`) REFERENCES `promotionpackages` (`packageId`) ON DELETE RESTRICT,
  CONSTRAINT `fk_promotionRequests_resource` FOREIGN KEY (`resourceId`) REFERENCES `resources` (`resourceId`) ON DELETE RESTRICT,
  CONSTRAINT `fk_promotionRequests_user` FOREIGN KEY (`userId`) REFERENCES `users` (`userId`) ON DELETE RESTRICT,
  CONSTRAINT `chk_promotionRequests_fee` CHECK (((`promotionType` = _utf8mb4'paid') or ((`promotionType` = _utf8mb4'points') and (`feeAmount` = 0))))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `recommendations`
--

DROP TABLE IF EXISTS `recommendations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `recommendations` (
  `recommendationId` bigint unsigned NOT NULL AUTO_INCREMENT,
  `resourceId` bigint unsigned DEFAULT NULL,
  `userId` bigint unsigned DEFAULT NULL,
  `guestId` bigint unsigned DEFAULT NULL,
  `submittedTitle` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `submittedUrl` varchar(2048) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `recommendationStatus` enum('pending','approved','rejected') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending',
  `submittedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`recommendationId`),
  KEY `idx_recommendations_resourceId` (`resourceId`),
  KEY `idx_recommendations_userId` (`userId`),
  KEY `idx_recommendations_guestId` (`guestId`),
  KEY `idx_recommendations_status_submittedAt` (`recommendationStatus`,`submittedAt`),
  CONSTRAINT `fk_recommendations_guest` FOREIGN KEY (`guestId`) REFERENCES `guestidentifiers` (`guestId`) ON DELETE RESTRICT,
  CONSTRAINT `fk_recommendations_resource` FOREIGN KEY (`resourceId`) REFERENCES `resources` (`resourceId`) ON DELETE SET NULL,
  CONSTRAINT `fk_recommendations_user` FOREIGN KEY (`userId`) REFERENCES `users` (`userId`) ON DELETE RESTRICT,
  CONSTRAINT `chk_recommendations_submitter` CHECK ((((`userId` is not null) and (`guestId` is null)) or ((`userId` is null) and (`guestId` is not null))))
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `resourcecategories`
--

DROP TABLE IF EXISTS `resourcecategories`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `resourcecategories` (
  `categoryId` bigint unsigned NOT NULL AUTO_INCREMENT,
  `categoryName` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  PRIMARY KEY (`categoryId`),
  UNIQUE KEY `uq_resourceCategories_categoryName` (`categoryName`)
) ENGINE=InnoDB AUTO_INCREMENT=21 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `resources`
--

DROP TABLE IF EXISTS `resources`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `resources` (
  `resourceId` bigint unsigned NOT NULL AUTO_INCREMENT,
  `categoryId` bigint unsigned NOT NULL,
  `topicId` bigint unsigned NOT NULL,
  `title` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `content` text COLLATE utf8mb4_unicode_ci,
  `resourceUrl` varchar(2048) COLLATE utf8mb4_unicode_ci NOT NULL,
  `resourceType` enum('youtube_channel','website','other') COLLATE utf8mb4_unicode_ci NOT NULL,
  `sourceOrigin` enum('recommended','promoted') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'recommended',
  `accessType` enum('free','paid') COLLATE utf8mb4_unicode_ci NOT NULL,
  `accessDescription` varchar(150) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `certificateStatus` enum('available','unavailable') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'unavailable',
  `resourceStatus` enum('pending','published','rejected','archived') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending',
  `resourceRank` int unsigned DEFAULT NULL,
  `isFeatured` tinyint(1) NOT NULL DEFAULT '0',
  `createdAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`resourceId`),
  KEY `idx_resources_categoryId` (`categoryId`),
  KEY `idx_resources_topicId` (`topicId`),
  KEY `idx_resources_status_featured` (`resourceStatus`,`isFeatured`),
  KEY `idx_resources_title` (`title`),
  CONSTRAINT `fk_resources_category` FOREIGN KEY (`categoryId`) REFERENCES `resourcecategories` (`categoryId`) ON DELETE RESTRICT,
  CONSTRAINT `fk_resources_topic` FOREIGN KEY (`topicId`) REFERENCES `learningtopics` (`topicId`) ON DELETE RESTRICT
) ENGINE=InnoDB AUTO_INCREMENT=33 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `rewardredemptions`
--

DROP TABLE IF EXISTS `rewardredemptions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rewardredemptions` (
  `redemptionId` bigint unsigned NOT NULL AUTO_INCREMENT,
  `userId` bigint unsigned NOT NULL,
  `promotionRequestId` bigint unsigned NOT NULL,
  `pointsUsed` int unsigned NOT NULL,
  `redemptionStatus` enum('pending','approved','rejected') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending',
  `redeemedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`redemptionId`),
  UNIQUE KEY `uq_rewardRedemptions_promotionRequestId` (`promotionRequestId`),
  KEY `idx_rewardRedemptions_userId` (`userId`),
  KEY `idx_rewardRedemptions_status` (`redemptionStatus`),
  CONSTRAINT `fk_rewardRedemptions_promotionRequest` FOREIGN KEY (`promotionRequestId`) REFERENCES `promotionrequests` (`promotionRequestId`) ON DELETE RESTRICT,
  CONSTRAINT `fk_rewardRedemptions_user` FOREIGN KEY (`userId`) REFERENCES `users` (`userId`) ON DELETE RESTRICT,
  CONSTRAINT `chk_rewardRedemptions_points` CHECK ((`pointsUsed` > 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `roles`
--

DROP TABLE IF EXISTS `roles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `roles` (
  `roleId` bigint unsigned NOT NULL AUTO_INCREMENT,
  `roleName` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `roleDescription` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `isActive` tinyint(1) NOT NULL DEFAULT '1',
  `createdAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`roleId`),
  UNIQUE KEY `uqRolesRoleName` (`roleName`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `staticpages`
--

DROP TABLE IF EXISTS `staticpages`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `staticpages` (
  `pageId` bigint unsigned NOT NULL AUTO_INCREMENT,
  `pageSlug` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `pageTitle` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL,
  `pageContent` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `updatedBy` bigint unsigned DEFAULT NULL,
  `updatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`pageId`),
  UNIQUE KEY `uq_staticPages_pageSlug` (`pageSlug`),
  KEY `fk_staticPages_updatedBy` (`updatedBy`),
  CONSTRAINT `fk_staticPages_updatedBy` FOREIGN KEY (`updatedBy`) REFERENCES `users` (`userId`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `supportmessages`
--

DROP TABLE IF EXISTS `supportmessages`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `supportmessages` (
  `messageId` bigint unsigned NOT NULL AUTO_INCREMENT,
  `ticketId` bigint unsigned NOT NULL,
  `senderId` bigint unsigned NOT NULL,
  `messageBody` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `sentAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`messageId`),
  KEY `idx_supportMessages_ticket_sentAt` (`ticketId`,`sentAt`),
  KEY `idx_supportMessages_senderId` (`senderId`),
  CONSTRAINT `fk_supportMessages_sender` FOREIGN KEY (`senderId`) REFERENCES `users` (`userId`) ON DELETE RESTRICT,
  CONSTRAINT `fk_supportMessages_ticket` FOREIGN KEY (`ticketId`) REFERENCES `supporttickets` (`ticketId`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `supporttickets`
--

DROP TABLE IF EXISTS `supporttickets`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `supporttickets` (
  `ticketId` bigint unsigned NOT NULL AUTO_INCREMENT,
  `userId` bigint unsigned NOT NULL,
  `promotionRequestId` bigint unsigned DEFAULT NULL,
  `subject` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL,
  `ticketStatus` enum('open','in_progress','resolved','closed') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'open',
  `createdAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`ticketId`),
  KEY `idx_supportTickets_userId` (`userId`),
  KEY `idx_supportTickets_promotionRequestId` (`promotionRequestId`),
  KEY `idx_supportTickets_status_updatedAt` (`ticketStatus`,`updatedAt`),
  CONSTRAINT `fk_supportTickets_promotionRequest` FOREIGN KEY (`promotionRequestId`) REFERENCES `promotionrequests` (`promotionRequestId`) ON DELETE SET NULL,
  CONSTRAINT `fk_supportTickets_user` FOREIGN KEY (`userId`) REFERENCES `users` (`userId`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `system_costs`
--

DROP TABLE IF EXISTS `system_costs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `system_costs` (
  `cost_id` int NOT NULL AUTO_INCREMENT,
  `cost_month` char(7) COLLATE utf8mb4_unicode_ci NOT NULL,
  `category` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL,
  `amount` decimal(10,2) NOT NULL,
  PRIMARY KEY (`cost_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `topicrequests`
--

DROP TABLE IF EXISTS `topicrequests`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `topicrequests` (
  `requestId` bigint unsigned NOT NULL AUTO_INCREMENT,
  `userId` bigint unsigned NOT NULL,
  `topicName` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `requestStatus` enum('pending','approved','rejected') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending',
  `submittedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`requestId`),
  KEY `idx_topicRequests_userId` (`userId`),
  KEY `idx_topicRequests_status` (`requestStatus`),
  CONSTRAINT `fk_topicRequests_user` FOREIGN KEY (`userId`) REFERENCES `users` (`userId`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `userroles`
--

DROP TABLE IF EXISTS `userroles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `userroles` (
  `userId` bigint unsigned NOT NULL,
  `roleId` bigint unsigned NOT NULL,
  `assignedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`userId`,`roleId`),
  KEY `idxUserRolesRoleId` (`roleId`),
  CONSTRAINT `fkUserRolesRole` FOREIGN KEY (`roleId`) REFERENCES `roles` (`roleId`) ON DELETE RESTRICT,
  CONSTRAINT `fkUserRolesUser` FOREIGN KEY (`userId`) REFERENCES `users` (`userId`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `userId` bigint unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(254) COLLATE utf8mb4_unicode_ci NOT NULL,
  `username` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `passwordHash` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `isActive` tinyint(1) NOT NULL DEFAULT '1',
  `createdAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`userId`),
  UNIQUE KEY `uqUsersEmail` (`email`),
  UNIQUE KEY `uqUsersUsername` (`username`)
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `votes`
--

DROP TABLE IF EXISTS `votes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `votes` (
  `voteId` bigint unsigned NOT NULL AUTO_INCREMENT,
  `resourceId` bigint unsigned NOT NULL,
  `userId` bigint unsigned DEFAULT NULL,
  `guestId` bigint unsigned DEFAULT NULL,
  `votedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`voteId`),
  UNIQUE KEY `uq_votes_resource_user` (`resourceId`,`userId`),
  UNIQUE KEY `uq_votes_resource_guest` (`resourceId`,`guestId`),
  KEY `fk_votes_user` (`userId`),
  KEY `fk_votes_guest` (`guestId`),
  CONSTRAINT `fk_votes_guest` FOREIGN KEY (`guestId`) REFERENCES `guestidentifiers` (`guestId`) ON DELETE CASCADE,
  CONSTRAINT `fk_votes_resource` FOREIGN KEY (`resourceId`) REFERENCES `resources` (`resourceId`) ON DELETE CASCADE,
  CONSTRAINT `fk_votes_user` FOREIGN KEY (`userId`) REFERENCES `users` (`userId`) ON DELETE CASCADE,
  CONSTRAINT `chk_votes_voter` CHECK ((((`userId` is not null) and (`guestId` is null)) or ((`userId` is null) and (`guestId` is not null))))
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping routines for database 'rightGuideDB'
--
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-22 21:46:35
