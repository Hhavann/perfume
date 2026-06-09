<?php
declare(strict_types=1);

require __DIR__ . '/config.php';

$today = date('Y-m-d');

$revenueStmt = db()->prepare('SELECT COALESCE(SUM(total), 0) FROM orders WHERE DATE(created_at) = ?');
$revenueStmt->execute([$today]);

$ordersStmt = db()->prepare('SELECT COUNT(*) FROM orders WHERE DATE(created_at) = ?');
$ordersStmt->execute([$today]);

$usersStmt = db()->prepare('SELECT COUNT(*) FROM users WHERE DATE(created_at) = ?');
$usersStmt->execute([$today]);

$stats = [
    ['label' => 'Revenue Today', 'value' => '₹' . number_format((float) $revenueStmt->fetchColumn(), 0)],
    ['label' => 'Orders Today', 'value' => (string) $ordersStmt->fetchColumn()],
    ['label' => 'Total Products', 'value' => (string) db()->query('SELECT COUNT(*) FROM products')->fetchColumn()],
    ['label' => 'New Users', 'value' => (string) $usersStmt->fetchColumn()],
];

$recent = db()->query('
    SELECT order_code AS id, customer_name AS customer, total AS amount, status,
           DATE_FORMAT(created_at, "%d %b, %h:%i %p") AS date
    FROM orders
    ORDER BY created_at DESC
    LIMIT 10
')->fetchAll();

respond(['success' => true, 'stats' => $stats, 'recentOrders' => $recent]);

