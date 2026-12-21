USE rightGuideDB;

INSERT INTO roles (roleName, roleDescription)
VALUES
('owner', 'The system owner'),
('admin', 'The system administrator that focus more in technical works'),
('customer_support_agent', 'Customer support agent'),
('registered_user', 'Registered platform user'),
('promoter', 'Promoter of the platform'),
('guest_user', 'Unregistered platform user');

INSERT INTO users
    (name, email, username, passwordHash)
VALUES
(
    'System Owner',
    'minomengmain@gmail.com',
    NULL,
    '$2y$12$QLuR2i19CqmGTgg5hdrkG.CC6FKsYmt4OspZABU3hYdY3wkLZoZiO'
);

INSERT INTO userRoles (userId, roleId)
SELECT u.userId, r.roleId
FROM users u
JOIN roles r ON r.roleName = 'owner'
WHERE u.email = 'minomengmain@gmail.com';