<?php
declare(strict_types=1);

require __DIR__ . '/config.php';

$pdo = db();
echo "Connecting to database: " . DB_NAME . " on " . DB_HOST . "\n";

$sqlFile = __DIR__ . '/schema.sql';
if (!file_exists($sqlFile)) {
    echo "schema.sql not found at: $sqlFile\n";
    exit(1);
}

$sqlContent = file_get_contents($sqlFile);

// Split the sql file by queries or drop/recreate tables
// Since schema.sql drops existing tables and recreates them, we can run it in segments or as one multi-query command
try {
    echo "Running schema.sql seed queries...\n";
    $pdo->exec($sqlContent);
    echo "Database successfully reseeded and reset to Arabic settings!\n";
} catch (PDOException $e) {
    echo "Error executing schema.sql:\n" . $e->getMessage() . "\n";
    exit(1);
}
