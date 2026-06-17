<?php
declare(strict_types=1);

require __DIR__ . '/config.php';

$pdo = db();
$errors = [];
$done = [];

try {
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS verification_logs (
            id INT AUTO_INCREMENT PRIMARY KEY,
            order_code VARCHAR(50) NOT NULL,
            is_verified TINYINT(1) NOT NULL,
            differences TEXT NULL,
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    ");
    $done[] = "Created table: verification_logs (or it already existed)";
} catch (PDOException $e) {
    $errors[] = "verification_logs table creation failed: " . $e->getMessage();
}

echo "\n=== ALFARAS Verification Logs Table Migration ===\n";
foreach ($done as $msg) {
    echo "  ✔ $msg\n";
}
foreach ($errors as $msg) {
    echo "  ✖ ERROR: $msg\n";
}
echo empty($errors) ? "\nMigration complete — no errors.\n" : "\nMigration finished with errors above.\n";
