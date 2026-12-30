<?php
declare(strict_types=1);

namespace Models;

use PDO;
use InvalidArgumentException;
use RuntimeException;
use Services\OtpService;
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
 * Check whether an email address is already registered.
 */
public function emailExists(string $email): bool
{
    $stmt = $this->db->prepare(
        'SELECT 1 FROM users
         WHERE LOWER(email) = LOWER(:email)
         LIMIT 1'
    );

    $stmt->execute(['email' => $email]);

    return (bool) $stmt->fetchColumn();
}

/**
 * Check whether a username is already registered.
 */
public function usernameExists(string $username): bool
{
    if (trim($username) === '') {
        return false;
    }

    $stmt = $this->db->prepare(
        'SELECT 1 FROM users
         WHERE LOWER(username) = LOWER(:username)
         LIMIT 1'
    );

    $stmt->execute(['username' => $username]);

    return (bool) $stmt->fetchColumn();
}
    /**
     * Retrieve all roles assigned to a user.
     */
    public function getUserRoles(int $userId): array
    {
        $stmt = $this->db->prepare(
            'SELECT r.roleName
             FROM userroles ur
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
                'INSERT INTO userroles (userId, roleId)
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
            'INSERT INTO userroles (userId, roleId)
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
             INNER JOIN userroles ur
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
 * Retrieve the password hash of an active user.
 */
public function getPasswordHashById(int $userId): ?string
{
    $stmt = $this->db->prepare(
        'SELECT passwordHash
         FROM users
         WHERE userId = :userId
           AND isActive = 1
         LIMIT 1'
    );

    $stmt->execute([
        'userId' => $userId,
    ]);

    $passwordHash = $stmt->fetchColumn();

    return $passwordHash !== false ? (string) $passwordHash : null;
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
 * Retrieve contribution statistics for one registered user.
 */
public function getProfileStats(int $userId): array
{
    $stmt = $this->db->prepare(
        'SELECT
            (
                SELECT COALESCE(
                    SUM(
                        CASE
                            WHEN transactionType = \'award\' THEN points
                            WHEN transactionType = \'deduction\' THEN -points
                            ELSE 0
                        END
                    ),
                    0
                )
                FROM pointtransactions
                WHERE userId = :pointsUserId
            ) AS points,

            (
                SELECT COUNT(*)
                FROM votes
                WHERE userId = :votesUserId
            ) AS votes,

            (
                SELECT COUNT(*)
                FROM recommendations
                WHERE userId = :recommendationsUserId
            ) AS recommendations'
    );

    $stmt->execute([
        'pointsUserId' => $userId,
        'votesUserId' => $userId,
        'recommendationsUserId' => $userId,
    ]);
// Gets the user's points, votes, and recommendations from the database.
    $stats = $stmt->fetch(PDO::FETCH_ASSOC);

    return [
        'points' => (int) ($stats['points'] ?? 0),
        'votes' => (int) ($stats['votes'] ?? 0),
        'recommendations' => (int) ($stats['recommendations'] ?? 0),
    ];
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
/**
 * Remove a user's saved profile photo path.
 */
public function clearProfilePhoto(int $userId): bool
{
    $stmt = $this->db->prepare(
        'UPDATE users
         SET profilePhoto = NULL
         WHERE userId = :userId
           AND isActive = 1'
    );

    return $stmt->execute([
        'userId' => $userId
    ]);
}
/**
 * Retrieve the System Owner's profile without sensitive fields.
 */
public function getOwnerProfileById(int $userId): ?array
{
    $stmt = $this->db->prepare(
        'SELECT
            userId,
            name,
            email,
            username,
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
 * Check whether a username is already used by a different user.
 */
public function usernameIsUsedByAnotherUser(string $username, int $excludeUserId): bool
{
    $stmt = $this->db->prepare(
        'SELECT 1
         FROM users
         WHERE LOWER(username) = LOWER(:username)
           AND userId <> :excludeUserId
         LIMIT 1'
    );

    $stmt->execute([
        'username' => $username,
        'excludeUserId' => $excludeUserId,
    ]);

    return $stmt->fetchColumn() !== false;
}

/**
 * Update the authenticated Owner's name and optional username.
 */
public function updateOwnerProfile(
    int $userId,
    string $name,
    ?string $username
): bool {
    $stmt = $this->db->prepare(
        'UPDATE users
         SET name = :name,
             username = :username
         WHERE userId = :userId
           AND isActive = 1'
    );

    $stmt->execute([
        'name' => $name,
        'username' => $username,
        'userId' => $userId,
    ]);

    return true;
}

/**
 * Activate or deactivate an eligible staff account (admin or customer_support_agent)
 * and record the action in audit_logs inside a single transaction.
 *
 * @throws RuntimeException if target user does not exist, is an owner, or is not eligible staff.
 */
public function updateStaffStatus(
    int $targetUserId,
    bool $isActive,
    int $actorOwnerId
): array {
    $this->db->beginTransaction();

    try {
        $userStmt = $this->db->prepare(
            'SELECT userId, name, email, isActive
             FROM users
             WHERE userId = :userId
             LIMIT 1
             FOR UPDATE'
        );

        $userStmt->execute(['userId' => $targetUserId]);
        $targetUser = $userStmt->fetch(PDO::FETCH_ASSOC);

        if (!$targetUser) {
            throw new RuntimeException('Staff account not found.', 404);
        }

        $roleStmt = $this->db->prepare(
            'SELECT r.roleName
             FROM userroles ur
             INNER JOIN roles r
                ON r.roleId = ur.roleId
             WHERE ur.userId = :userId
             ORDER BY r.roleName
             FOR UPDATE'
        );
        $roleStmt->execute(['userId' => $targetUserId]);
        $roles = array_map(
            static fn($role) => OtpService::normalizeRole((string) $role),
            $roleStmt->fetchAll(PDO::FETCH_COLUMN)
        );

        if (in_array('owner', $roles, true) || in_array('system_owner', $roles, true)) {
            throw new RuntimeException('Owner accounts cannot be deactivated or modified here.', 403);
        }
// Allows only administrator and support agent accounts to be updated.
        $eligibleStaffRoles = ['admin', 'customer_support_agent'];
        $isEligibleStaff = array_intersect($eligibleStaffRoles, $roles) !== [];

        if (
            !$isEligibleStaff ||
            array_diff($roles, $eligibleStaffRoles) !== []
        ) {
            throw new RuntimeException('Only Administrator and Customer Support Agent accounts can be updated.', 403);
        }

        $previousActive = (bool) $targetUser['isActive'];
        $previousStatus = $previousActive ? 'active' : 'inactive';
        $newStatus = $isActive ? 'active' : 'inactive';

        $updateStmt = $this->db->prepare(
            'UPDATE users
             SET isActive = :isActive
             WHERE userId = :userId'
        );

        $updateStmt->execute([
            'isActive' => $isActive ? 1 : 0,
            'userId' => $targetUserId,
        ]);

        $action = $isActive ? 'staff_activated' : 'staff_deactivated';
        $details = sprintf(
            'Changed staff status from %s to %s for user #%d.',
            $previousStatus,
            $newStatus,
            $targetUserId
        );

        $auditStmt = $this->db->prepare(
            'INSERT INTO audit_logs
                (actorUserId, targetUserId, action, previousStatus, newStatus, details)
             VALUES
                (:actorUserId, :targetUserId, :action, :previousStatus, :newStatus, :details)'
        );

        $auditStmt->execute([
            'actorUserId' => $actorOwnerId,
            'targetUserId' => $targetUserId,
            'action' => $action,
            'previousStatus' => $previousStatus,
            'newStatus' => $newStatus,
            'details' => $details,
        ]);

        $this->db->commit();

        return [
            'userId' => (int) $targetUser['userId'],
            'name' => (string) $targetUser['name'],
            'email' => (string) $targetUser['email'],
            'roles' => $roles,
            'previousStatus' => $previousStatus,
            'newStatus' => $newStatus,
            'isActive' => $isActive,
            'changed' => ($previousActive !== $isActive),
        ];
    } catch (Throwable $exception) {
        if ($this->db->inTransaction()) {
            $this->db->rollBack();
        }

        throw $exception;
    }
}

}