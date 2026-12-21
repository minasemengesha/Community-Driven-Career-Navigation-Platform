
USE rightGuideDB;

-- Add additional resource details
ALTER TABLE resources
    ADD COLUMN content TEXT NULL AFTER description,
    ADD COLUMN accessDescription VARCHAR(150) NULL AFTER accessType;

-- Add promoter profile fields to users
ALTER TABLE users
    ADD COLUMN phoneNumber VARCHAR(20) NULL,
    ADD COLUMN profilePhotoPath VARCHAR(1024) NULL;
