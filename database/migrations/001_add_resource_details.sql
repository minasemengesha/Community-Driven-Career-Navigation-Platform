USE rightGuideDB;

ALTER TABLE resources
    ADD COLUMN content TEXT NULL AFTER description,
    ADD COLUMN accessDescription VARCHAR(150) NULL AFTER accessType;