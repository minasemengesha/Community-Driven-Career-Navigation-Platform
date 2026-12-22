-- Additive migration for Owner Dashboard backend integration
-- Compatible with existing rightGuideDB schema (users.userId BIGINT UNSIGNED)

USE rightGuideDB;

-- Ensure system_costs table exists (added in PR #132)
CREATE TABLE IF NOT EXISTS system_costs (
    cost_id INT AUTO_INCREMENT PRIMARY KEY,
    cost_month CHAR(7) NOT NULL, -- e.g. '2026-12'
    category VARCHAR(80) NOT NULL,
    amount DECIMAL(10,2) NOT NULL
) ENGINE=InnoDB;

-- Audit log table for Owner staff-management actions (activate/deactivate)
CREATE TABLE IF NOT EXISTS audit_logs (
    auditLogId BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    actorUserId BIGINT UNSIGNED NOT NULL,
    targetUserId BIGINT UNSIGNED NULL,
    action VARCHAR(100) NOT NULL,
    previousStatus VARCHAR(50) NULL,
    newStatus VARCHAR(50) NULL,
    details VARCHAR(255) NULL,
    createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (auditLogId),
    KEY idx_auditLogs_actorUserId (actorUserId),
    KEY idx_auditLogs_targetUserId (targetUserId),
    KEY idx_auditLogs_action_createdAt (action, createdAt),
    CONSTRAINT fk_auditLogs_actorUser
        FOREIGN KEY (actorUserId) REFERENCES users (userId)
        ON DELETE RESTRICT,
    CONSTRAINT fk_auditLogs_targetUser
        FOREIGN KEY (targetUserId) REFERENCES users (userId)
        ON DELETE SET NULL
) ENGINE=InnoDB;
