<?php

$config = require __DIR__ . '/backend/config/database.php';

try {
    $pdo = new PDO(
        "mysql:host={$config['host']};dbname={$config['name']};charset={$config['charset']}",
        $config['user'],
        $config['pass'],
        [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION
        ]
    );

    echo "SUCCESS: PHP connected to RightGuide MySQL database!";
    
} catch (PDOException $e) {
    echo "FAILED: " . $e->getMessage();
}
