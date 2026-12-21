<?php
declare(strict_types=1);

namespace Models;

use PDO;
use InvalidArgumentException;
use RuntimeException;
use Throwable;

class UserModel
{
    public function __construct(private PDO $db)
    {
    }

    /**
     * Find a user using either email or username.
     * Retrieve all roles assigned to the user.
     */
    public function findByIdentifier(string $identifier): ?array
    {
        $stmt = $this->db->prepare(
            'SELECT
                userId,
                name,
                email,
                username,
                passwordHash,
                isActive,
                createdAt
             FROM users
             WHERE LOWER(email) = LOWER(:emailId)
                OR LOWER(username) = LOWER(:userId)
             LIMIT 1'
        );

        $stmt->execute([
            'emailId' => $identifier,
            'userId' => $identifier,
        ]);

        $user = $stmt->fetch(PDO::FETCH_ASSOC);

        if (!$user) {
            return null;
        }

        $user['roles'] = $this->getUserRoles((int) $user['userId']);

        return $user;
    }

    /**
     * Retrieve all roles assigned to a user.
     */
    public function getUserRoles(int $userId): array
    {
        $stmt = $this->db->prepare(
            'SELECT r.roleName
             FROM userRoles ur
             INNER JOIN roles r
                ON ur.roleId = r.roleId
             WHERE ur.userId = :userId
               AND r.isActive = TRUE
             ORDER BY r.roleName'
        );

        $stmt->execute([
            'userId' => $userId,
        ]);

        return $stmt->fetchAll(PDO::FETCH_COLUMN);
    }

    /**
     * Create an Admin or Customer Support account.
     * Staff accounts do not have usernames.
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
            throw new InvalidArgumentException('Invalid staff role.');
        }

        $this->db->beginTransaction();

        try {
            // Find the requested role.
            $roleStmt = $this->db->prepare(
                'SELECT roleId
                 FROM roles
                 WHERE roleName = :roleName
                   AND isActive = TRUE
                 LIMIT 1'
            );

            $roleStmt->execute([
                'roleName' => $role,
            ]);

            $roleId = $roleStmt->fetchColumn();

            if (!$roleId) {
                throw new RuntimeException('The requested role does not exist or is inactive.');
            }

            // Create the user account.
            $userStmt = $this->db->prepare(
                'INSERT INTO users
                    (name, email, username, passwordHash, isActive)
                 VALUES
                    (:name, :email, NULL, :passwordHash, TRUE)'
            );

            $userStmt->execute([
                'name' => $name,
                'email' => $email,
                'passwordHash' => $passwordHash,
            ]);

            $userId = (int) $this->db->lastInsertId();

            // Assign the role through the junction table.
            $assignmentStmt = $this->db->prepare(
                'INSERT INTO userRoles (userId, roleId)
                 VALUES (:userId, :roleId)'
            );

            $assignmentStmt->execute([
                'userId' => $userId,
                'roleId' => $roleId,
            ]);

            $this->db->commit();

            return $userId;

        } catch (\Throwable $exception) {
            if ($this->db->inTransaction()) {
                $this->db->rollBack();
            }

            throw $exception;
        }
    }

/**
 * Create a new public user account and assign its role.
 */
public function createRegisteredUser(
    string $name,
    string $email,
    ?string $username,
    string $passwordHash,
    string $role
): int {
    // Only these roles are allowed for public registration.
    $allowedRoles = [
        'registered_user',
        'promoter'
    ];

    if (!in_array($role, $allowedRoles, true)) {
        throw new InvalidArgumentException('Invalid registration role.');
    }

    try {
        $this->db->beginTransaction();

        // Find the requested active role.
        $roleStmt = $this->db->prepare(
            'SELECT roleId FROM roles
             WHERE roleName = :roleName AND isActive = 1
             LIMIT 1'
        );

        $roleStmt->execute(['roleName' => $role]);

        $roleId = $roleStmt->fetchColumn();

        if (!$roleId) {
            throw new RuntimeException('Requested role does not exist or is inactive.');
        }

        // Create the user account.
        $userStmt = $this->db->prepare(
            'INSERT INTO users
                (name, email, username, passwordHash, isActive)
             VALUES
                (:name, :email, :username, :passwordHash, 1)'
        );

        $userStmt->execute([
            'name' => $name,
            'email' => $email,
            'username' => $username,
            'passwordHash' => $passwordHash
        ]);

        $userId = (int)$this->db->lastInsertId();

        // Assign the selected role to the new user.
        $assignStmt = $this->db->prepare(
            'INSERT INTO userRoles (userId, roleId)
             VALUES (:userId, :roleId)'
        );

        $assignStmt->execute([
            'userId' => $userId,
            'roleId' => $roleId
        ]);

        $this->db->commit();

        return $userId;

    } catch (Throwable $e) {
        if ($this->db->inTransaction()) {
            $this->db->rollBack();
        }

        throw $e;
    }
}
    /**
     * Retrieve all Admin and Customer Support accounts.
     * Supports users with multiple roles.
     */
    public function getStaffAccounts(): array
    {
        $stmt = $this->db->prepare(
            'SELECT
                u.userId,
                u.name,
                u.email,
                u.isActive,
                u.createdAt,
                GROUP_CONCAT(
                    r.roleName
                    ORDER BY r.roleName
                    SEPARATOR ","
                ) AS roles
             FROM users u
             INNER JOIN userRoles ur
                ON u.userId = ur.userId
             INNER JOIN roles r
                ON ur.roleId = r.roleId
             WHERE r.roleName IN (
                :adminRole,
                :supportRole
             )
             GROUP BY
                u.userId,
                u.name,
                u.email,
                u.isActive,
                u.createdAt
             ORDER BY u.createdAt DESC'
        );

        $stmt->execute([
            'adminRole' => 'admin',
            'supportRole' => 'customer_support_agent',
        ]);

        $staff = $stmt->fetchAll(PDO::FETCH_ASSOC);

        foreach ($staff as &$account) {
            $account['roles'] = $account['roles'] !== null
                ? explode(',', $account['roles'])
                : [];
        }

        unset($account);

        return $staff;
    }

/**
 * Find an active user by email for password recovery.
 */
public function findActiveUserByEmail(string $email): ?array
{
    $stmt = $this->db->prepare(
        'SELECT userId, email
         FROM users
         WHERE LOWER(email) = LOWER(:email)
           AND isActive = 1
         LIMIT 1'
    );

    $stmt->execute([
        'email' => trim($email),
    ]);

    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    return $user ?: null;
}

/**
 * Update a user's password using their database ID.
 * The password must already be securely hashed.
 */
public function updatePasswordById(
    int $userId,
    string $passwordHash
): bool {
    $stmt = $this->db->prepare(
        'UPDATE users
         SET passwordHash = :passwordHash
         WHERE userId = :userId
           AND isActive = 1'
    );

    $stmt->execute([
        'passwordHash' => $passwordHash,
        'userId' => $userId,
    ]);

    return $stmt->rowCount() === 1;
}

/**
 * Retrieve the profile of one user.
 */
public function getProfileById(int $userId): ?array
{
    $stmt = $this->db->prepare(
        'SELECT
            userId,
            name,
            email,
            username,
            location,
            bio,
            profilePhoto,
            createdAt
         FROM users
         WHERE userId = :userId
           AND isActive = 1
         LIMIT 1'
    );

    $stmt->execute(['userId' => $userId]);

    $profile = $stmt->fetch(PDO::FETCH_ASSOC);

    return $profile ?: null;
}

/**
 * Update a user's editable profile information.
 */
public function updateProfile(
    int $userId,
    string $name,
    ?string $username,
    ?string $location,
    ?string $bio
): bool {
    $stmt = $this->db->prepare(
        'UPDATE users
         SET name = :name,
             username = :username,
             location = :location,
             bio = :bio
         WHERE userId = :userId
           AND isActive = 1'
    );

    $stmt->execute([
        'name' => $name,
        'username' => $username,
        'location' => $location,
        'bio' => $bio,
        'userId' => $userId,
    ]);

    return true;
}
/**
 * Save a user's profile photo path.
 */
public function updateProfilePhoto(int $userId, string $photoPath): bool
{
    $stmt = $this->db->prepare(
        'UPDATE users
         SET profilePhoto = :photoPath
         WHERE userId = :userId
           AND isActive = 1'
    );

    $stmt->execute([
        'photoPath' => $photoPath,
        'userId' => $userId
    ]);

    return true;
}

}