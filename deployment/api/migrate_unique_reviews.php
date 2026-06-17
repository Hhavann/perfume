<?php
declare(strict_types=1);

putenv('SESSION_SAVE_PATH=' . __DIR__ . '/sessions');
require __DIR__ . '/config.php';

try {
    db()->exec('ALTER TABLE reviews ADD UNIQUE KEY unique_product_user_review (product_id, user_id)');
    echo "Added unique review constraint.\n";
} catch (PDOException $e) {
    if (str_contains($e->getMessage(), 'Duplicate key name')) {
        echo "Unique review constraint already exists.\n";
    } else {
        throw $e;
    }
}
