<?php
declare(strict_types=1);

namespace Core;

use PDO;
// This class handles the connection between the application and the database.
class Database
{
    // Stores one database connection so the application can reuse it.
    private static ?PDO $instance = null;
// Creates the database connection using the settings provided in the configuration.
    public static function connect(array $config): PDO
    {
        // Reuses the existing connection if it has already been created.
        if (self::$instance instanceof PDO) {
            return self::$instance;
        }
// Builds the connection string with the database details.
        $dsn = sprintf(
            'mysql:host=%s;port=%d;dbname=%s;charset=%s',
            $config['host'],
            $config['port'] ?? 3306,
            $config['name'],
            $config['charset']
        );
// Connects to MySQL and sets the options used for database queries.
        self::$instance = new PDO(
            $dsn,
            $config['user'],
            $config['pass'],
            [
                // Makes database errors throw exceptions so they can be handled properly.
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                // Returns database records as associative arrays.
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                // Uses real prepared statements for safer database queries.
                PDO::ATTR_EMULATE_PREPARES => false,
            ]
        );
// Returns the database connection for other parts of the application.
        return self::$instance;
    }
}
