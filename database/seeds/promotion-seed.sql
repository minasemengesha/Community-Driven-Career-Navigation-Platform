
INSERT INTO promotionPackages
(packageName, advertisementFormat, durationDays, feeAmount, isActive)
VALUES

-- Browse Page placements
('Browse Page - Level 1', 'Browse Page', NULL, 120000, TRUE),
('Browse Page - Level 2', 'Browse Page', NULL, 115000, TRUE),
('Browse Page - Level 3', 'Browse Page', NULL, 110000, TRUE),
('Browse Page - Level 4', 'Browse Page', NULL, 105000, TRUE),
('Browse Page - Level 5', 'Browse Page', NULL, 100000, TRUE),
('Browse Page - Level 6', 'Browse Page', NULL, 95000, TRUE),
('Browse Page - Level 7', 'Browse Page', NULL, 90000, TRUE),
('Browse Page - Level 8', 'Browse Page', NULL, 85000, TRUE),
('Browse Page - Level 9', 'Browse Page', NULL, 80000, TRUE),
('Browse Page - Level 10', 'Browse Page', NULL, 75000, TRUE),
('Browse Page - Level 11', 'Browse Page', NULL, 70000, TRUE),
('Browse Page - Level 12', 'Browse Page', NULL, 65000, TRUE),
('Browse Page - Level 13', 'Browse Page', NULL, 60000, TRUE),
('Browse Page - Level 14', 'Browse Page', NULL, 55000, TRUE),
('Browse Page - Level 15', 'Browse Page', NULL, 50000, TRUE),
('Browse Page - Level 16', 'Browse Page', NULL, 45000, TRUE),
('Browse Page - Level 17', 'Browse Page', NULL, 40000, TRUE),
('Browse Page - Level 18', 'Browse Page', NULL, 35000, TRUE),
('Browse Page - Level 19', 'Browse Page', NULL, 30000, TRUE),
('Browse Page - Level 20', 'Browse Page', NULL, 25000, TRUE),
('Browse Page - Level 21', 'Browse Page', NULL, 20000, TRUE),
('Browse Page - Level 22', 'Browse Page', NULL, 15000, TRUE),
('Browse Page - Level 23', 'Browse Page', NULL, 10000, TRUE),
('Browse Page - Level 24', 'Browse Page', NULL, 5000, TRUE),

-- Home Page placements
('Home Page - 1 week', 'Home Page', 7, 3000, TRUE),
('Home Page - 1 month', 'Home Page', 30, 10000, TRUE),
('Home Page - 3 months', 'Home Page', 90, 28000, TRUE),
('Home Page - 6 months', 'Home Page', 180, 50000, TRUE),
('Home Page - 1 year', 'Home Page', 365, 95000, TRUE),

-- Popup placements
('Popup - 1 week', 'Popup', 7, 2000, TRUE),
('Popup - 1 month', 'Popup', 30, 6000, TRUE),
('Popup - 3 months', 'Popup', 90, 16000, TRUE),
('Popup - 6 months', 'Popup', 180, 26000, TRUE),
('Popup - 1 year', 'Popup', 365, 48000, TRUE)

ON DUPLICATE KEY UPDATE
    advertisementFormat = VALUES(advertisementFormat),
    durationDays = VALUES(durationDays),
    feeAmount = VALUES(feeAmount),
    isActive = VALUES(isActive);
