<?php
declare(strict_types=1);

namespace Models;

use PDO;

class UserModel
{
    public function __construct(private PDO $db)
    {
    }

    public function findByIdentifier(string $identifier): ?array
    {
        $stmt = $this->db->prepare(
            'SELECT id, name, email, username, password_hash, role, is_active
             FROM users
             WHERE LOWER(email) = LOWER(:email_id) OR LOWER(username) = LOWER(:user_id)
             LIMIT 1'
        );
        $stmt->execute([
            'email_id' => $identifier,
            'user_id' => $identifier,
        ]);

        $user = $stmt->fetch();
        return $user ?: null;
    }
}