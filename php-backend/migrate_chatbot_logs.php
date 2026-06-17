<?php
declare(strict_types=1);

require __DIR__ . '/config.php';

$pdo = db();
$errors = [];
$done = [];

try {
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS chatbot_logs (
            id INT AUTO_INCREMENT PRIMARY KEY,
            session_id VARCHAR(120) NOT NULL,
            user_id INT NULL,
            question TEXT NOT NULL,
            response TEXT NOT NULL,
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    ");
    $done[] = "Created table: chatbot_logs (or it already existed)";
} catch (PDOException $e) {
    $errors[] = "chatbot_logs table creation failed: " . $e->getMessage();
}

echo "\n=== ALFARAS Chatbot Logs Table Migration ===\n";
foreach ($done as $msg) {
    echo "  ✔ $msg\n";
}
foreach ($errors as $msg) {
    echo "  ✖ ERROR: $msg\n";
}
echo empty($errors) ? "\nMigration complete — no errors.\n" : "\nMigration finished with errors above.\n";
