<?php
declare(strict_types=1);

namespace Models;

use PDO;

class UserModel
{
    public function __construct(private PDO $db)
    {
    }

    /**
     * Find a user using either email or username.
     * Preserves regular-user login compatibility.
     */
    public function findByIdentifier(string $identifier): ?array
    {
        $stmt = $this->db->prepare(
            'SELECT id, name, email, username, password_hash, role, is_active
             FROM users
             WHERE LOWER(email) = LOWER(:email_id)
                OR LOWER(username) = LOWER(:user_id)
             LIMIT 1'
        );

        $stmt->execute([
            'email_id' => $identifier,
            'user_id' => $identifier,
        ]);

        $user = $stmt->fetch();

        return $user ?: null;
    }

    /**
     * Create an Admin or Customer Support account.
     * Staff accounts do not have usernames.
     *
     * The password must already be securely hashed.
     */
    public function createStaffAccount(
        string $name,
        string $email,
        string $passwordHash,
        string $role
    ): int {
        $allowedRoles = [
            'admin',
            'customer_support_agent',
        ];

        if (!in_array($role, $allowedRoles, true)) {
            throw new \InvalidArgumentException('Invalid staff role.');
        }

        $stmt = $this->db->prepare(
            'INSERT INTO users
                (name, email, username, password_hash, role, is_active)
             VALUES
                (:name, :email, NULL, :password_hash, :role, TRUE)'
        );

        $stmt->execute([
            'name' => $name,
            'email' => $email,
            'password_hash' => $passwordHash,
            'role' => $role,
        ]);

        return (int) $this->db->lastInsertId();
    }

    /**
     * Retrieve all Admin and Customer Support accounts.
     * Does not return password hashes.
     */
    public function getStaffAccounts(): array
    {
        $stmt = $this->db->prepare(
            'SELECT
                id,
                name,
                email,
                role,
                is_active,
                createdAt
             FROM users
             WHERE role IN (:admin_role, :support_role)
             ORDER BY createdAt DESC'
        );

        $stmt->execute([
            'admin_role' => 'admin',
            'support_role' => 'customer_support_agent',
        ]);

        return $stmt->fetchAll();
    }
}