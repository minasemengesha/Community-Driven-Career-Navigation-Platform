<?php
declare(strict_types=1);

require_once __DIR__ . '/backend/Core/Database.php';

$config = require __DIR__ . '/backend/config/database.php';

try {
    $pdo = \Core\Database::connect($config);

    echo "SUCCESS: RightGuide Database class connected to MariaDB!";
    echo PHP_EOL;
    echo "Database: " . $pdo->query("SELECT DATABASE()")->fetchColumn();
    echo PHP_EOL;
    echo "Server: " . $pdo->query("SELECT VERSION()")->fetchColumn();

} catch (Throwable $e) {
    echo "FAILED: " . $e->getMessage();
}
