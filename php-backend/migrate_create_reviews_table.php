<?php
declare(strict_types=1);

require __DIR__ . '/config.php';

$pdo = db();
$errors = [];
$done = [];

try {
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS reviews (
            id INT AUTO_INCREMENT PRIMARY KEY,
            product_id INT NOT NULL,
            user_id INT NOT NULL,
            customer_name VARCHAR(120) NOT NULL,
            rating INT NOT NULL,
            text TEXT NOT NULL,
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    ");
    $done[] = "Created table: reviews (or it already existed)";
} catch (PDOException $e) {
    $errors[] = "reviews table creation failed: " . $e->getMessage();
}

echo "\n=== ALFARAS Reviews Table Migration ===\n";
foreach ($done as $msg) {
    echo "  ✔ $msg\n";
}
foreach ($errors as $msg) {
    echo "  ✖ ERROR: $msg\n";
}
echo empty($errors) ? "\nMigration complete — no errors.\n" : "\nMigration finished with errors above.\n";
