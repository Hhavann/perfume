<?php
declare(strict_types=1);

require __DIR__ . '/config.php';

// Enforce admin permission check
verify_admin_session();

$type = $_GET['type'] ?? '';

if ($type === 'orders') {
    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="alfaras_orders_' . date('Ymd_His') . '.csv"');
    
    $output = fopen('php://output', 'w');
    if ($output === false) {
        respond(['success' => false, 'message' => 'Failed to generate CSV output stream.'], 500);
    }
    
    // Write CSV Headers
    fputcsv($output, [
        'Order Code', 
        'Customer Name', 
        'Phone', 
        'Address', 
        'City', 
        'State', 
        'Pincode', 
        'Subtotal (KWD)', 
        'Shipping (KWD)', 
        'Discount (KWD)', 
        'Total (KWD)', 
        'Status', 
        'Created At'
    ]);
    
    // Fetch orders
    $stmt = db()->query('SELECT * FROM orders ORDER BY created_at DESC');
    while ($row = $stmt->fetch()) {
        fputcsv($output, [
            $row['order_code'],
            $row['customer_name'],
            $row['phone'],
            $row['address'],
            $row['city'],
            $row['state'],
            $row['pincode'],
            number_format((float)$row['subtotal'] / 1000, 3, '.', ''),
            number_format((float)$row['shipping'] / 1000, 3, '.', ''),
            number_format((float)$row['coupon_discount'] / 1000, 3, '.', ''),
            number_format((float)$row['total'] / 1000, 3, '.', ''),
            $row['status'],
            $row['created_at']
        ]);
    }
    
    fclose($output);
    exit;
}

if ($type === 'customers') {
    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="alfaras_customers_' . date('Ymd_His') . '.csv"');
    
    $output = fopen('php://output', 'w');
    if ($output === false) {
        respond(['success' => false, 'message' => 'Failed to generate CSV output stream.'], 500);
    }
    
    // Write CSV Headers
    fputcsv($output, [
        'User ID', 
        'Name', 
        'Email', 
        'Phone', 
        'Is Admin', 
        'Registered At'
    ]);
    
    // Fetch users (customers)
    $stmt = db()->query('SELECT id, name, email, phone, is_admin, created_at FROM users ORDER BY created_at DESC');
    while ($row = $stmt->fetch()) {
        fputcsv($output, [
            $row['id'],
            $row['name'],
            $row['email'],
            $row['phone'],
            $row['is_admin'] ? 'Yes' : 'No',
            $row['created_at']
        ]);
    }
    
    fclose($output);
    exit;
}

respond(['success' => false, 'message' => 'Invalid export type requested.'], 400);
