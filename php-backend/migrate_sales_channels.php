<?php
declare(strict_types=1);

putenv('SESSION_SAVE_PATH=' . __DIR__ . '/sessions');
require __DIR__ . '/config.php';

$changes = [
    "ALTER TABLE orders ADD COLUMN sales_channel ENUM('online','offline') NOT NULL DEFAULT 'online' AFTER status",
    "ALTER TABLE orders ADD COLUMN bill_reference VARCHAR(80) NULL AFTER sales_channel",
    "ALTER TABLE orders ADD COLUMN sale_date DATETIME NULL AFTER bill_reference",
    "UPDATE orders SET sale_date = created_at WHERE sale_date IS NULL",
    "CREATE INDEX idx_orders_sales_channel ON orders (sales_channel)",
    "CREATE INDEX idx_orders_sale_date ON orders (sale_date)",
];

foreach ($changes as $sql) {
    try {
        db()->exec($sql);
        echo "Applied: {$sql}\n";
    } catch (PDOException $e) {
        $message = $e->getMessage();
        if (str_contains($message, 'Duplicate column') || str_contains($message, 'Duplicate key name')) {
            echo "Already applied: {$sql}\n";
            continue;
        }
        throw $e;
    }
}

echo "Sales channel migration complete.\n";
