<?php
declare(strict_types=1);

require __DIR__ . '/config.php';

// Enforce admin permission check
verify_admin_session();

$action = $_GET['action'] ?? '';

// Action: Generate Secure Cloudinary Upload Signature
if ($action === 'sign_cloudinary') {
    $timestamp = time();
    $preset = getenv('CLOUDINARY_UPLOAD_PRESET') ?: 'alfaras_preset';
    
    $params = [
        'timestamp' => $timestamp,
        'upload_preset' => $preset
    ];
    
    // Sort keys alphabetically
    ksort($params);
    $sign_str = "";
    foreach ($params as $k => $v) {
        $sign_str .= "$k=$v&";
    }
    // Remove last '&' and attach secret key
    $sign_str = substr($sign_str, 0, -1) . getenv('CLOUDINARY_API_SECRET');
    $signature = sha1($sign_str);

    respond([
        'success' => true,
        'signature' => $signature,
        'timestamp' => $timestamp,
        'apiKey' => getenv('CLOUDINARY_API_KEY') ?: '',
        'cloudName' => getenv('CLOUDINARY_CLOUD_NAME') ?: '',
        'uploadPreset' => $preset
    ]);
}

// Stats computations
$totalProducts = (int) db()->query('SELECT COUNT(*) FROM products')->fetchColumn();
$activeProducts = (int) db()->query('SELECT COUNT(*) FROM products WHERE is_active = 1')->fetchColumn();
$oosProducts = (int) db()->query('SELECT COUNT(*) FROM products WHERE stock = 0')->fetchColumn();
$totalOrders = (int) db()->query('SELECT COUNT(*) FROM orders')->fetchColumn();
$pendingOrders = (int) db()->query('SELECT COUNT(*) FROM orders WHERE status = "WhatsApp Pending"')->fetchColumn();
$confirmedOrders = (int) db()->query('SELECT COUNT(*) FROM orders WHERE status = "Confirmed"')->fetchColumn();
$deliveredOrders = (int) db()->query('SELECT COUNT(*) FROM orders WHERE status = "Delivered"')->fetchColumn();

$stats = [
    ['label' => 'Total Products', 'arabicLabel' => 'إجمالي المنتجات', 'value' => (string) $totalProducts],
    ['label' => 'Active Products', 'arabicLabel' => 'القطع النشطة', 'value' => (string) $activeProducts],
    ['label' => 'Out Of Stock', 'arabicLabel' => 'القطع النافدة', 'value' => (string) $oosProducts],
    ['label' => 'Total Orders', 'arabicLabel' => 'إجمالي الطلبات', 'value' => (string) $totalOrders],
    ['label' => 'WhatsApp Pending', 'arabicLabel' => 'قيد الانتظار', 'value' => (string) $pendingOrders],
    ['label' => 'Confirmed Orders', 'arabicLabel' => 'الطلبات المؤكدة', 'value' => (string) $confirmedOrders],
    ['label' => 'Delivered Orders', 'arabicLabel' => 'الطلبات المسلمة', 'value' => (string) $deliveredOrders],
];

$recent = db()->query('
    SELECT order_code AS id, customer_name AS customer, total AS amount, status,
           DATE_FORMAT(created_at, "%d %b, %h:%i %p") AS date
    FROM orders
    ORDER BY created_at DESC
    LIMIT 10
')->fetchAll();

respond(['success' => true, 'stats' => $stats, 'recentOrders' => $recent]);
