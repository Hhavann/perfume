<?php
declare(strict_types=1);

require __DIR__ . '/config.php';

// Enforce admin permission check
verify_admin_session();

$action = $_GET['action'] ?? '';

// Action: Secure Local File Upload
if ($action === 'upload') {
    verify_csrf_token();
    if (empty($_FILES['file'])) {
        respond(['success' => false, 'message' => 'No file uploaded.'], 400);
    }
    $file = $_FILES['file'];
    
    // Check upload errors
    if ($file['error'] !== UPLOAD_ERR_OK) {
        respond(['success' => false, 'message' => 'Upload error code: ' . $file['error']], 400);
    }
    
    // Check file size (5MB limit)
    $maxSize = 5 * 1024 * 1024;
    if ($file['size'] > $maxSize) {
        respond(['success' => false, 'message' => 'File size exceeds maximum limit of 5MB.'], 400);
    }
    
    // Check file extension
    $origName = (string)$file['name'];
    $ext = strtolower(pathinfo($origName, PATHINFO_EXTENSION));
    $allowedExts = ['jpg', 'jpeg', 'png', 'webp'];
    if (!in_array($ext, $allowedExts, true)) {
        respond(['success' => false, 'message' => 'Invalid file extension. Only jpg, jpeg, png, webp allowed.'], 400);
    }
    
    // Check MIME type for file contents validation
    $tmpPath = $file['tmp_name'];
    $finfo = finfo_open(FILEINFO_MIME_TYPE);
    $mimeType = finfo_file($finfo, $tmpPath);
    finfo_close($finfo);
    
    $allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!in_array($mimeType, $allowedMimes, true)) {
        respond(['success' => false, 'message' => 'Invalid MIME type. Only JPEG, PNG, and WebP images are allowed.'], 400);
    }
    
    // Generate unique name
    $newName = 'img_' . bin2hex(random_bytes(10)) . '.' . $ext;
    $targetDir = __DIR__ . '/../assets/uploads/';
    if (!is_dir($targetDir)) {
        mkdir($targetDir, 0755, true);
    }
    
    $targetFile = $targetDir . $newName;
    if (move_uploaded_file($tmpPath, $targetFile)) {
        respond([
            'success' => true,
            'message' => 'Image uploaded successfully.',
            'url' => '/api/image.php?path=uploads/' . $newName
        ]);
    } else {
        respond(['success' => false, 'message' => 'Failed to save uploaded file.'], 500);
    }
}

// Action: compare a pasted WhatsApp order with the immutable order snapshot.
if ($action === 'verify_order') {
    verify_admin_session();
    verify_csrf_token();
    $data = request_json();
    $message = trim((string)($data['message'] ?? ''));
    $message = str_replace("\r", '', $message);

    // Normalize whitespaces: replace non-breaking spaces with standard spaces
    $message = str_replace(["\xc2\xa0", "\xe2\x80\xaf", "\u{00A0}", "\u{202F}"], ' ', $message);
    // Normalize currency symbols to standard "KWD "
    $message = preg_replace('/(?:KWD|KD|د\.ك\.)\s*/ui', 'KWD ', $message);

    if ($message === '' || !preg_match('/Order ID:\s*\R\s*#?([A-Z0-9]+)/iu', $message, $orderMatches)) {
        respond(['success' => false, 'message' => 'Invalid message: no Order ID could be found.'], 400);
    }

    $orderCode = strtoupper(trim($orderMatches[1]));
    $stmt = db()->prepare('SELECT * FROM orders WHERE order_code = ? OR order_id = ? LIMIT 1');
    $stmt->execute([$orderCode, $orderCode]);
    $order = $stmt->fetch();
    if (!$order) {
        respond(['success' => true, 'verified' => false, 'invalidOrderId' => true, 'message' => "Invalid Order ID: #{$orderCode} does not exist."]);
    }

    $extract = static function (string $label) use ($message): ?string {
        // Try same-line match first: e.g. "Total: KWD 28.000"
        $patternSameLine = '/^\s*' . preg_quote($label, '/') . '\s*:\s*([^\s\r\n][^\r\n]*)/imu';
        if (preg_match($patternSameLine, $message, $match)) {
            return trim($match[1]);
        }
        // Try newline match: e.g. "Total:\nKWD 28.000"
        $patternNewLine = '/^\s*' . preg_quote($label, '/') . '\s*:\s*\R\s*([^\r\n]+)/imu';
        if (preg_match($patternNewLine, $message, $match)) {
            return trim($match[1]);
        }
        return null;
    };
    $money = static function (?string $value): ?int {
        if ($value === null) return null;
        $value = str_replace(',', '.', $value);
        if (!preg_match('/([0-9]+(?:\.[0-9]+)?)/', $value, $match)) return null;
        return (int)round((float)$match[1] * 1000);
    };
    $plain = static fn($value): string => trim(html_entity_decode((string)$value, ENT_QUOTES, 'UTF-8'));
    $differences = [];
    $compare = static function (string $field, $received, $expected) use (&$differences): void {
        $recStr = $received === null ? 'Missing' : (string)$received;
        $expStr = $expected === null ? 'None' : (string)$expected;
        if ($received === null || $recStr !== $expStr) {
            $mismatchType = 'Value Mismatch';
            if ($received === null || $recStr === 'Missing') {
                $mismatchType = 'Field Missing';
            } elseif ($expected === null || $expStr === 'None') {
                $mismatchType = 'Unexpected Field';
            }
            $differences[] = [
                'field' => $field,
                'received' => $recStr,
                'expected' => $expStr,
                'mismatch_type' => $mismatchType
            ];
        }
    };

    // 1. Order ID comparison
    $compare('Order ID', $orderCode, strtoupper($order['order_code']));

    // 2. Verification Token comparison
    $receivedToken = null;
    if (preg_match('/Verification Token:\s*\R\s*([A-Z0-9]+)/iu', $message, $tokenMatches)) {
        $receivedToken = strtoupper(trim($tokenMatches[1]));
    }
    $expectedTokenHash = $order['verification_token_hash'];
    if ($expectedTokenHash === null) {
        if ($receivedToken !== null) {
            $differences[] = ['field' => 'Verification Token', 'received' => $receivedToken, 'expected' => 'None', 'mismatch_type' => 'Unexpected Token'];
        }
    } else {
        if ($receivedToken === null) {
            $differences[] = ['field' => 'Verification Token', 'received' => 'Missing', 'expected' => 'Present', 'mismatch_type' => 'Token Missing'];
        } else if (!password_verify($receivedToken, $expectedTokenHash)) {
            $differences[] = ['field' => 'Verification Token', 'received' => $receivedToken, 'expected' => 'Valid Hash Match', 'mismatch_type' => 'Tampered Token'];
        }
    }

    // 3. Customer Info comparison
    $compare('Customer Name', $extract('Customer Name'), $plain($order['customer_name']));
    $compare('Phone', $extract('Phone'), $plain($order['phone']));

    // 4. Pricing / Coupon comparison
    $compare('Coupon Applied', $extract('Coupon Applied'), $order['coupon_code'] ?: 'None');
    $compare('Discount', $money($extract('Discount')), (int)$order['coupon_discount']);
    $compare('Subtotal', $money($extract('Subtotal')), (int)$order['subtotal']);
    $compare('Shipping', $money($extract('Shipping')), (int)$order['shipping']);
    $compare('Total', $money($extract('Total')), (int)$order['total']);

    // 5. Address comparison
    $expectedAddress = $plain($order['address']) . ', ' . $plain($order['city']) . ', ' . $plain($order['state']);
    if ($plain($order['pincode']) !== '') {
        $expectedAddress .= ' - ' . $plain($order['pincode']);
    }
    $expectedAddress = trim(str_replace("\r", '', $expectedAddress));
    
    $receivedAddress = null;
    if (preg_match('/Address:\s*\R(.*?)\R\s*(?=Products:)/isu', $message, $addressMatch)) {
        $receivedAddress = trim(str_replace("\r", '', $addressMatch[1]));
    }
    
    $norm = fn($s) => preg_replace('/\s+/', ' ', strtolower(str_replace([',', '-', "\n", "\r", ':', 'area/block'], ' ', (string)$s)));
    if ($norm($receivedAddress) !== $norm($expectedAddress)) {
        $differences[] = [
            'field' => 'Address',
            'received' => $receivedAddress ?: 'Missing',
            'expected' => $expectedAddress,
            'mismatch_type' => 'Value Mismatch'
        ];
    }

    // 6. Products comparison
    $itemStmt = db()->prepare('SELECT product_id, product_name, size_ml, price, quantity FROM order_items WHERE order_id = ? ORDER BY id');
    $itemStmt->execute([(int)$order['id']]);
    $storedItems = $itemStmt->fetchAll();
    
    $receivedItems = [];
    if (preg_match('/Products:\s*\R(.*?)\R\s*Coupon Applied:/isu', $message, $productsMatch)) {
        preg_match_all('/\d+\.\s*(.*?)\RSize:\s*(\d+)\s*ml\RQuantity:\s*(\d+)\RUnit Price:\s*KWD\s*([0-9.]+)\RLine Total:\s*KWD\s*([0-9.]+)/iu', str_replace("\r", '', $productsMatch[1]), $matches, PREG_SET_ORDER);
        foreach ($matches as $match) {
            $receivedItems[] = [
                'name' => trim($match[1]),
                'size' => (int)$match[2],
                'quantity' => (int)$match[3],
                'price' => (int)round((float)$match[4] * 1000),
                'lineTotal' => (int)round((float)$match[5] * 1000)
            ];
        }
    }

    $maxItems = max(count($storedItems), count($receivedItems));
    for ($i = 0; $i < $maxItems; $i++) {
        $stored = $storedItems[$i] ?? null;
        $received = $receivedItems[$i] ?? null;
        $label = 'Product ' . ($i + 1);

        if ($stored && !$received) {
            $differences[] = ['field' => $label, 'received' => 'Missing', 'expected' => $plain($stored['product_name']) . ' (' . $stored['size_ml'] . 'ml)', 'mismatch_type' => 'Product Removed'];
        } elseif (!$stored && $received) {
            $differences[] = ['field' => $label, 'received' => $received['name'] . ' (' . $received['size'] . 'ml)', 'expected' => 'None (Fake Product)', 'mismatch_type' => 'Fake Product Added'];
        } else {
            // Compare Name
            $compare($label . ' name', $received['name'], $plain($stored['product_name']));
            
            // Compare Size
            $compare($label . ' size', $received['size'], (int)$stored['size_ml']);
            
            // Compare Quantity
            $compare($label . ' quantity', $received['quantity'], (int)$stored['quantity']);
            
            // Compare Unit Price
            $compare($label . ' unit price', $received['price'], (int)$stored['price']);
            
            // Compare Line Total
            $compare($label . ' line total', $received['lineTotal'], (int)$stored['price'] * (int)$stored['quantity']);

            // Compare Product ID (resolving by looking up received product name in DB)
            $pStmt = db()->prepare('SELECT id FROM products WHERE name = ? LIMIT 1');
            $pStmt->execute([$received['name']]);
            $pRow = $pStmt->fetch();
            $receivedProductId = $pRow ? (int)$pRow['id'] : null;
            $compare($label . ' ID', $receivedProductId, (int)$stored['product_id']);
        }
    }

    // Programmatic Explanation Layer
    $explanation = "";
    if (empty($differences)) {
        $explanation = "Order Verification Summary\n\nStatus: Verified ✓\n\nOrder details match the database record. No discrepancies detected. The WhatsApp message represents an authentic purchase.";
    } else {
        $explanation = "Order Verification Summary\n\nStatus: Warning [!]\n\nDifferences Found:\n";
        foreach ($differences as $d) {
            $rec = $d['received'];
            $exp = $d['expected'];
            
            // Helper to format currency in string
            $formatMoneyStr = function($val) {
                if ($val === 'Missing' || $val === 'None') return $val;
                if (!is_numeric($val)) return $val;
                return 'KWD ' . number_format((float)$val / 1000, 3);
            };

            // Format specific fields for output
            if (in_array($d['field'], ['Discount', 'Subtotal', 'Shipping', 'Total']) || str_contains(strtolower($d['field']), 'price') || str_contains(strtolower($d['field']), 'line total')) {
                $rec = $formatMoneyStr($rec);
                $exp = $formatMoneyStr($exp);
            }
            
            if ($d['field'] === 'Verification Token') {
                $explanation .= "- Verification Token mismatch:\n  Database = {$exp}\n  Message = {$rec}\n";
            } elseif (str_contains(strtolower($d['field']), 'quantity')) {
                $explanation .= "- Quantity mismatch detected on {$d['field']}:\n  Database = {$exp}\n  Message = {$rec}\n";
            } elseif (str_contains(strtolower($d['field']), 'price') || str_contains(strtolower($d['field']), 'line total') || in_array($d['field'], ['Discount', 'Subtotal', 'Shipping', 'Total'])) {
                $explanation .= "- Total/Price mismatch detected on {$d['field']}:\n  Database = {$exp}\n  Message = {$rec}\n";
            } elseif ($d['field'] === 'Coupon Applied') {
                $explanation .= "- Coupon mismatch detected:\n  Database = {$exp}\n  Message = {$rec}\n";
            } else {
                $explanation .= "- Mismatch on {$d['field']}:\n  Database = {$exp}\n  Message = {$rec}\n";
            }
        }
        $explanation .= "\nRecommendation:\nDo not approve this order until the customer confirms these discrepancies.";
    }

    // Log the verification attempt to database
    try {
        $is_verified = empty($differences) ? 1 : 0;
        $diff_json = json_encode($differences);
        $adminUser = $_SESSION['user']['email'] ?? $_SESSION['user']['name'] ?? 'System';
        $stmt = db()->prepare('INSERT INTO verification_logs (order_code, is_verified, differences, admin_user) VALUES (?, ?, ?, ?)');
        $stmt->execute([$orderCode, $is_verified, $diff_json, $adminUser]);
    } catch (Throwable $e) {
        // Fail silently so DB issues do not break order verification
    }

    respond([
        'success' => true,
        'verified' => count($differences) === 0,
        'invalidOrderId' => false,
        'message' => count($differences) === 0 ? 'Authentic order: the WhatsApp message matches the database.' : 'Warning: the pasted message contains changes.',
        'order' => ['orderCode' => $order['order_code'], 'customerName' => $plain($order['customer_name']), 'phone' => $plain($order['phone']), 'status' => $order['status']],
        'differences' => $differences,
        'explanation' => $explanation
    ]);
}

// Action: Database SQL Backup Export
if ($action === 'backup_export') {
    try {
        $pdo = db();
        $tables = ['users', 'collections', 'coupons', 'products', 'orders', 'order_items', 'contact_messages'];
        $sqlDump = "-- ALFARAS Database Backup\n";
        $sqlDump .= "-- Generated: " . date('Y-m-d H:i:s') . "\n";
        $sqlDump .= "SET FOREIGN_KEY_CHECKS=0;\n\n";
        
        foreach ($tables as $table) {
            $check = $pdo->query("SHOW TABLES LIKE '$table'")->fetch();
            if (!$check) continue;
            
            $sqlDump .= "DROP TABLE IF EXISTS `$table`;\n";
            $create = $pdo->query("SHOW CREATE TABLE `$table`")->fetch(PDO::FETCH_NUM);
            $sqlDump .= $create[1] . ";\n\n";
            
            $rows = $pdo->query("SELECT * FROM `$table`")->fetchAll(PDO::FETCH_ASSOC);
            if (!empty($rows)) {
                $sqlDump .= "INSERT INTO `$table` VALUES \n";
                $insertRows = [];
                foreach ($rows as $row) {
                    $values = array_map(function($val) use ($pdo) {
                        if ($val === null) return 'NULL';
                        return $pdo->quote((string)$val);
                    }, $row);
                    $insertRows[] = "(" . implode(", ", $values) . ")";
                }
                $sqlDump .= implode(",\n", $insertRows) . ";\n\n";
            }
        }
        $sqlDump .= "SET FOREIGN_KEY_CHECKS=1;\n";
        
        header('Content-Type: application/sql');
        header('Content-Disposition: attachment; filename="alfaras_backup_' . date('Ymd_His') . '.sql"');
        header('Content-Length: ' . (string)strlen($sqlDump));
        echo $sqlDump;
        exit;
    } catch (Throwable $e) {
        respond(['success' => false, 'message' => 'Backup failed: ' . $e->getMessage()], 500);
    }
}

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

if ($action === 'sales_report') {
    verify_admin_session();
    $end = trim((string)($_GET['end'] ?? date('Y-m-d')));
    $start = trim((string)($_GET['start'] ?? date('Y-m-d', strtotime('-29 days'))));
    $channel = trim((string)($_GET['channel'] ?? 'all'));
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $start) || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $end)) {
        respond(['success' => false, 'message' => 'Invalid report date range.'], 422);
    }

    $where = 'DATE(COALESCE(sale_date, created_at)) BETWEEN ? AND ? AND status <> "Cancelled"';
    $params = [$start, $end];
    if (in_array($channel, ['online', 'offline'], true)) {
        $where .= ' AND sales_channel = ?';
        $params[] = $channel;
    }

    $stmt = db()->prepare("SELECT DATE(COALESCE(sale_date, created_at)) AS sale_day,
        SUM(CASE WHEN sales_channel = 'online' THEN total ELSE 0 END) AS online_total,
        SUM(CASE WHEN sales_channel = 'offline' THEN total ELSE 0 END) AS offline_total,
        SUM(total) AS total, COUNT(*) AS orders_count
        FROM orders WHERE {$where} GROUP BY sale_day ORDER BY sale_day ASC");
    $stmt->execute($params);

    $summaryStmt = db()->prepare("SELECT COALESCE(SUM(total), 0) AS revenue, COUNT(*) AS orders_count,
        COALESCE(AVG(total), 0) AS average_order,
        COALESCE(SUM(CASE WHEN sales_channel = 'online' THEN total ELSE 0 END), 0) AS online_revenue,
        COALESCE(SUM(CASE WHEN sales_channel = 'offline' THEN total ELSE 0 END), 0) AS offline_revenue
        FROM orders WHERE {$where}");
    $summaryStmt->execute($params);
    respond(['success' => true, 'series' => $stmt->fetchAll(), 'summary' => $summaryStmt->fetch(), 'start' => $start, 'end' => $end]);
}

// CSV Archiver helper
function archive_logs_to_csv(array $logs): void
{
    $dir = __DIR__ . '/archives';
    if (!is_dir($dir)) {
        mkdir($dir, 0755, true);
    }
    $filepath = $dir . '/verification_logs_archive.csv';
    $file_exists = file_exists($filepath);
    
    $fp = fopen($filepath, 'a');
    if (!$fp) return;
    
    if (!$file_exists) {
        fputcsv($fp, ['id', 'order_code', 'is_verified', 'differences', 'admin_user', 'created_at', 'archived_at']);
    }
    
    $archivedAt = date('Y-m-d H:i:s');
    foreach ($logs as $log) {
        fputcsv($fp, [
            $log['id'] ?? '',
            $log['order_code'] ?? '',
            $log['is_verified'] ?? '',
            $log['differences'] ?? '',
            $log['admin_user'] ?? '',
            $log['created_at'] ?? '',
            $archivedAt
        ]);
    }
    fclose($fp);
}

if ($action === 'delete_verification_log') {
    verify_admin_session();
    verify_csrf_token();
    $data = request_json();
    $id = (int)($data['id'] ?? 0);
    if ($id <= 0) {
        respond(['success' => false, 'message' => 'Invalid log ID.'], 400);
    }
    
    // Fetch log details first for archiving
    $stmt = db()->prepare('SELECT * FROM verification_logs WHERE id = ?');
    $stmt->execute([$id]);
    $log = $stmt->fetch();
    
    if ($log) {
        archive_logs_to_csv([$log]);
        
        $del = db()->prepare('DELETE FROM verification_logs WHERE id = ?');
        $del->execute([$id]);
    }
    
    respond(['success' => true, 'message' => 'Log entry archived and deleted successfully.']);
}

if ($action === 'clear_all_verification_logs') {
    verify_admin_session();
    verify_csrf_token();
    
    // Fetch all logs first for archiving
    $logs = db()->query('SELECT * FROM verification_logs')->fetchAll();
    if (!empty($logs)) {
        archive_logs_to_csv($logs);
    }
    
    db()->query('DELETE FROM verification_logs');
    respond(['success' => true, 'message' => 'All verification logs archived and cleared successfully.']);
}

if ($action === 'download_archive_csv') {
    verify_admin_session();
    
    $filepath = __DIR__ . '/archives/verification_logs_archive.csv';
    if (!file_exists($filepath)) {
        // Fallback: create empty archive file
        $dir = __DIR__ . '/archives';
        if (!is_dir($dir)) {
            mkdir($dir, 0755, true);
        }
        $fp = fopen($filepath, 'w');
        if ($fp) {
            fputcsv($fp, ['id', 'order_code', 'is_verified', 'differences', 'admin_user', 'created_at', 'archived_at']);
            fclose($fp);
        }
    }
    
    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="verification_logs_archive.csv"');
    readfile($filepath);
    exit;
}

if ($action === 'support_analytics') {
    verify_admin_session();

    $totalVerified = 0;
    $totalFailures = 0;
    $topModifiedFields = [];
    $couponIssues = 0;
    $recentLogs = [];

    try {
        // Auto-create table if not yet migrated (fresh install safety)
        db()->exec("
            CREATE TABLE IF NOT EXISTS verification_logs (
                id INT AUTO_INCREMENT PRIMARY KEY,
                order_code VARCHAR(50) NOT NULL,
                is_verified TINYINT(1) NOT NULL,
                differences TEXT NULL,
                admin_user VARCHAR(120) NULL,
                created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        ");
        
        // Ensure admin_user column exists
        try {
            db()->exec("ALTER TABLE verification_logs ADD COLUMN admin_user VARCHAR(120) NULL AFTER differences");
        } catch (Throwable $ignored) {}

        // Weekly auto-cleanup: delete logs older than 7 days
        db()->exec('DELETE FROM verification_logs WHERE created_at < DATE_SUB(NOW(), INTERVAL 7 DAY)');
        
        // Get verification counts
        $totalVerified = (int) db()->query('SELECT COUNT(*) FROM verification_logs WHERE is_verified = 1')->fetchColumn();
        $totalFailures = (int) db()->query('SELECT COUNT(*) FROM verification_logs WHERE is_verified = 0')->fetchColumn();
        
        // Fetch all mismatch logs to parse fields
        $mismatches = db()->query('SELECT differences FROM verification_logs WHERE is_verified = 0')->fetchAll();
        
        $modifiedFields = [];
        foreach ($mismatches as $log) {
            $diffs = json_decode($log['differences'] ?: '[]', true);
            if (is_array($diffs)) {
                foreach ($diffs as $d) {
                    $field = $d['field'] ?? 'Unknown';
                    if (preg_match('/^Product \d+ (.+)$/i', $field, $match)) {
                        $field = 'Product ' . $match[1];
                    }
                    if (!isset($modifiedFields[$field])) {
                        $modifiedFields[$field] = 0;
                    }
                    $modifiedFields[$field]++;
                    
                    if ($field === 'Coupon Applied' || $field === 'Discount') {
                        $couponIssues++;
                    }
                }
            }
        }
        
        arsort($modifiedFields);
        foreach ($modifiedFields as $field => $count) {
            $topModifiedFields[] = ['field' => $field, 'count' => $count];
        }
        $topModifiedFields = array_slice($topModifiedFields, 0, 10);
        
        // Get recent verification logs
        $recentLogs = db()->query('
            SELECT * FROM verification_logs 
            ORDER BY created_at DESC 
            LIMIT 30
        ')->fetchAll();
    } catch (Throwable $e) {
        // Log to app error log but don't fail the request
        custom_error_handler(E_USER_WARNING, 'Support analytics query failed: ' . $e->getMessage(), __FILE__, __LINE__);
    }
    
    respond([
        'success' => true,
        'analytics' => [
            'totalVerified' => $totalVerified,
            'totalFailures' => $totalFailures,
            'topModifiedFields' => $topModifiedFields,
            'couponIssuesCount' => $couponIssues,
            'recentLogs' => $recentLogs
        ]
    ]);
}

// Stats computations
$totalProducts = (int) db()->query('SELECT COUNT(*) FROM products')->fetchColumn();
$activeProducts = (int) db()->query('SELECT COUNT(*) FROM products WHERE is_active = 1')->fetchColumn();
$oosProducts = (int) db()->query('SELECT COUNT(*) FROM products WHERE stock = 0')->fetchColumn();
$totalOrders = (int) db()->query('SELECT COUNT(*) FROM orders')->fetchColumn();
$onlineOrders = (int) db()->query('SELECT COUNT(*) FROM orders WHERE sales_channel = "online"')->fetchColumn();
$offlineOrders = (int) db()->query('SELECT COUNT(*) FROM orders WHERE sales_channel = "offline"')->fetchColumn();
$pendingOrders = (int) db()->query('SELECT COUNT(*) FROM orders WHERE status = "WhatsApp Pending"')->fetchColumn();
$confirmedOrders = (int) db()->query('SELECT COUNT(*) FROM orders WHERE status = "Confirmed"')->fetchColumn();
$deliveredOrders = (int) db()->query('SELECT COUNT(*) FROM orders WHERE status = "Delivered"')->fetchColumn();

$stats = [
    ['label' => 'Online Sales', 'arabicLabel' => '', 'value' => (string) $onlineOrders],
    ['label' => 'Offline Sales', 'arabicLabel' => '', 'value' => (string) $offlineOrders],
    ['label' => 'Total Products', 'arabicLabel' => 'إجمالي المنتجات', 'value' => (string) $totalProducts],
    ['label' => 'Active Products', 'arabicLabel' => 'القطع النشطة', 'value' => (string) $activeProducts],
    ['label' => 'Out Of Stock', 'arabicLabel' => 'القطع النافدة', 'value' => (string) $oosProducts],
    ['label' => 'Total Orders', 'arabicLabel' => 'إجمالي الطلبات', 'value' => (string) $totalOrders],
    ['label' => 'WhatsApp Pending', 'arabicLabel' => 'قيد الانتظار', 'value' => (string) $pendingOrders],
    ['label' => 'Confirmed Orders', 'arabicLabel' => 'الطلبات المؤكدة', 'value' => (string) $confirmedOrders],
    ['label' => 'Delivered Orders', 'arabicLabel' => 'الطلبات المسلمة', 'value' => (string) $deliveredOrders],
];

$recent = db()->query('
    SELECT order_code AS id, customer_name AS customer, total AS amount, status, sales_channel,
           DATE_FORMAT(COALESCE(sale_date, created_at), "%d %b, %h:%i %p") AS date
    FROM orders
    ORDER BY COALESCE(sale_date, created_at) DESC
    LIMIT 10
')->fetchAll();

respond(['success' => true, 'stats' => $stats, 'recentOrders' => $recent]);
