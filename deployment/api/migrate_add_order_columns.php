<?php
/**
 * ALFARAS — Database Migration
 * Adds order_id and verification_token_hash columns to the orders table.
 *
 * Run this file ONCE via cPanel or SSH:
 *   php migrate_add_order_columns.php
 *
 * Safe to run multiple times — uses IF NOT EXISTS column checks.
 */

require __DIR__ . '/config.php';

$pdo = db();
$errors = [];
$done = [];

// 1. Add order_id column
try {
    $pdo->exec("ALTER TABLE orders ADD COLUMN order_id VARCHAR(30) NULL AFTER order_code");
    $done[] = "Added column: orders.order_id";
} catch (PDOException $e) {
    if (str_contains($e->getMessage(), 'Duplicate column')) {
        $done[] = "Column already exists: orders.order_id (skipped)";
    } else {
        $errors[] = "order_id: " . $e->getMessage();
    }
}

// 2. Add verification_token_hash column
try {
    $pdo->exec("ALTER TABLE orders ADD COLUMN verification_token_hash VARCHAR(255) NULL AFTER order_id");
    $done[] = "Added column: orders.verification_token_hash";
} catch (PDOException $e) {
    if (str_contains($e->getMessage(), 'Duplicate column')) {
        $done[] = "Column already exists: orders.verification_token_hash (skipped)";
    } else {
        $errors[] = "verification_token_hash: " . $e->getMessage();
    }
}

echo "\n=== ALFARAS Migration ===\n";
foreach ($done as $msg) {
    echo "  ✔ $msg\n";
}
foreach ($errors as $msg) {
    echo "  ✖ ERROR: $msg\n";
}
echo empty($errors) ? "\nMigration complete — no errors.\n" : "\nMigration finished with errors above.\n";
