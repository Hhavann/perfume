<?php
declare(strict_types=1);

require __DIR__ . '/config.php';

function new_order_code(): string
{
    return 'ALF' . substr((string) time(), -4) . random_int(1000, 9999);
}

$method = $_SERVER['REQUEST_METHOD'];
$isAdmin = !empty($_SESSION['user']) && $_SESSION['user']['isAdmin'];

try {
    if ($method === 'GET') {
        // ADMIN ORDERS RETRIEVAL
        if ($isAdmin && isset($_GET['admin'])) {
            $search = trim((string)($_GET['search'] ?? ''));
            $statusFilter = trim((string)($_GET['status'] ?? ''));

            $sql = '
                SELECT id, order_code, customer_name, phone, address, city, state, pincode, 
                       payment_method, subtotal, shipping, cod_fee, total, item_count, status, 
                       coupon_code, coupon_discount, created_at 
                FROM orders 
                WHERE 1=1
            ';
            $params = [];

            if ($search !== '') {
                $sql .= ' AND (order_code LIKE ? OR customer_name LIKE ? OR phone LIKE ?)';
                $params[] = '%' . $search . '%';
                $params[] = '%' . $search . '%';
                $params[] = '%' . $search . '%';
            }

            if ($statusFilter !== '') {
                $sql .= ' AND status = ?';
                $params[] = $statusFilter;
            }

            $sql .= ' ORDER BY created_at DESC';
            $stmt = db()->prepare($sql);
            $stmt->execute($params);
            $orders = $stmt->fetchAll();

            // Fetch order items for each order
            foreach ($orders as &$order) {
                $itemStmt = db()->prepare('SELECT * FROM order_items WHERE order_id = ?');
                $itemStmt->execute([$order['id']]);
                $order['items'] = $itemStmt->fetchAll();
            }
            respond(['success' => true, 'orders' => $orders]);
        }

        // PUBLIC CUSTOMER RETRIEVAL
        $userId = (int) ($_GET['userId'] ?? 0);
        if ($userId <= 0) {
            respond(['success' => false, 'message' => 'Missing user ID.'], 422);
        }

        // Session validation: ensure logged in user matches the requested userId
        if (empty($_SESSION['user']) || (int)$_SESSION['user']['id'] !== $userId) {
            respond(['success' => false, 'message' => 'Unauthorized access to order logs.'], 403);
        }

        $stmt = db()->prepare('
            SELECT id, order_code, DATE_FORMAT(created_at, "%d %b %Y") AS date, status,
                   item_count AS items, total, payment_method
            FROM orders
            WHERE user_id = ?
            ORDER BY created_at DESC
        ');
        $stmt->execute([$userId]);
        $orders = $stmt->fetchAll();

        // Fetch items for customer history
        foreach ($orders as &$order) {
            $itemStmt = db()->prepare('SELECT * FROM order_items WHERE order_id = ?');
            $itemStmt->execute([$order['id']]);
            $order['items_list'] = $itemStmt->fetchAll();
        }

        respond(['success' => true, 'orders' => $orders]);
    }

    if ($method === 'POST') {
        $data = request_json();
        $action = $_GET['action'] ?? $data['action'] ?? '';

        // ADMIN STATUS UPDATE ACTION
        if ($action === 'update_status') {
            verify_admin_session();
            verify_csrf_token();

            $orderCode = trim((string)($data['orderCode'] ?? ''));
            $newStatus = trim((string)($data['status'] ?? ''));

            if ($orderCode === '' || $newStatus === '') {
                respond(['success' => false, 'message' => 'Order code and status are required.'], 400);
            }

            $allowed = ['WhatsApp Pending', 'Confirmed', 'Paid', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
            if (!in_array($newStatus, $allowed)) {
                respond(['success' => false, 'message' => 'Invalid status code.'], 400);
            }

            $stmt = db()->prepare('UPDATE orders SET status = ? WHERE order_code = ?');
            $stmt->execute([$newStatus, $orderCode]);
            respond(['success' => true, 'message' => 'Order status updated to ' . $newStatus]);
        }

        // PLACE CUSTOMER ORDER ACTION
        if ($isAdmin) {
            respond(['success' => false, 'message' => 'Administrators are blocked from placing orders.'], 403);
        }

        $items = $data['items'] ?? [];
        $address = $data['address'] ?? [];
        $userId = (int) ($data['userId'] ?? 0);
        $couponCode = strtoupper(trim((string)($data['couponCode'] ?? '')));
        
        if (!$items || !is_array($address)) {
            respond(['success' => false, 'message' => 'Delivery details and cart items are required.'], 422);
        }

        $subtotal = 0;
        $itemCount = 0;
        
        db()->beginTransaction();
        
        // Stock validations
        foreach ($items as $item) {
            $pid = (int) ($item['product']['id'] ?? 0);
            $qty = max(1, (int) ($item['quantity'] ?? 1));
            
            // Check if product is active and has stock
            $stmt = db()->prepare('SELECT stock, name, is_active FROM products WHERE id = ? FOR UPDATE');
            $stmt->execute([$pid]);
            $prod = $stmt->fetch();
            
            if (!$prod || (int)$prod['is_active'] === 0) {
                db()->rollBack();
                respond(['success' => false, 'message' => 'One of the items in your cart is no longer available.'], 422);
            }

            if ((int)$prod['stock'] < $qty) {
                db()->rollBack();
                respond([
                    'success' => false, 
                    'message' => "Insufficient stock: " . $prod['name'] . " only has " . $prod['stock'] . " left."
                ], 422);
            }
            
            $subtotal += (int)($item['size']['price'] ?? 0) * $qty;
            $itemCount += $qty;
        }

        // Validate coupon on backend to prevent tampering
        $couponDiscount = 0;
        $couponId = null;
        if ($couponCode !== '') {
            $cStmt = db()->prepare('SELECT * FROM coupons WHERE code = ? AND is_active = 1 LIMIT 1');
            $cStmt->execute([$couponCode]);
            $coupon = $cStmt->fetch();
            if ($coupon) {
                $expired = false;
                if (!empty($coupon['expiry_date'])) {
                    if (strtotime($coupon['expiry_date']) < strtotime(date('Y-m-d'))) {
                        $expired = true;
                    }
                }
                $limitExceeded = false;
                if ($coupon['usage_limit'] !== null && (int)$coupon['used_count'] >= (int)$coupon['usage_limit']) {
                    $limitExceeded = true;
                }
                
                if (!$expired && !$limitExceeded && $subtotal >= (float)$coupon['min_cart_amount']) {
                    $couponId = (int)$coupon['id'];
                    if ($coupon['discount_type'] === 'percentage') {
                        $couponDiscount = (int) floor($subtotal * ((float)$coupon['discount_value'] / 100));
                    } else {
                        $couponDiscount = (int) $coupon['discount_value'];
                    }
                }
            }
        }

        $shipping = $subtotal >= 999 ? 0 : 99;
        $total = max(0, $subtotal - $couponDiscount + $shipping);
        $orderCode = new_order_code();

        $stmt = db()->prepare('
            INSERT INTO orders
                (order_code, user_id, customer_name, phone, address, city, state, pincode, 
                 payment_method, subtotal, shipping, cod_fee, total, item_count, status, 
                 coupon_code, coupon_discount)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ');
        
        $stmt->execute([
            $orderCode,
            $userId ?: null,
            sanitize_input((string)($address['name'] ?? '')),
            sanitize_input((string)($address['phone'] ?? '')),
            sanitize_input((string)($address['address'] ?? '')),
            sanitize_input((string)($address['city'] ?? '')),
            sanitize_input((string)($address['state'] ?? '')),
            sanitize_input((string)($address['pincode'] ?? '')),
            'WhatsApp',
            $subtotal,
            $shipping,
            0,
            $total,
            $itemCount,
            'WhatsApp Pending',
            $couponCode ?: null,
            $couponDiscount
        ]);

        $orderId = (int) db()->lastInsertId();
        
        // Insert order items & deduct stock
        $itemStmt = db()->prepare('
            INSERT INTO order_items (order_id, product_id, product_name, size_ml, price, quantity)
            VALUES (?, ?, ?, ?, ?, ?)
        ');
        $deductStmt = db()->prepare('UPDATE products SET stock = stock - ? WHERE id = ?');

        foreach ($items as $item) {
            $product = $item['product'] ?? [];
            $size = $item['size'] ?? [];
            $pid = (int) ($product['id'] ?? 0);
            $qty = max(1, (int) ($item['quantity'] ?? 1));

            $itemStmt->execute([
                $orderId,
                $pid,
                sanitize_input((string)($product['name'] ?? '')),
                (int) ($size['ml'] ?? 0),
                (int) ($size['price'] ?? 0),
                $qty,
            ]);

            $deductStmt->execute([$qty, $pid]);
        }

        // Increment coupon usage count if applied
        if ($couponId !== null) {
            $uStmt = db()->prepare('UPDATE coupons SET used_count = used_count + 1 WHERE id = ?');
            $uStmt->execute([$couponId]);
        }

        db()->commit();
        respond([
            'success' => true, 
            'orderId' => $orderCode, 
            'total' => $total, 
            'couponDiscount' => $couponDiscount
        ]);
    }

    respond(['success' => false, 'message' => 'Method not supported.'], 405);
} catch (Throwable $e) {
    if (db()->inTransaction()) {
        db()->rollBack();
    }
    trigger_error("Order creation failed: " . $e->getMessage() . " in " . $e->getFile() . " on line " . $e->getLine());
    respond(['success' => false, 'message' => 'Failed to place order: ' . $e->getMessage()], 500);
}
