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
                       coupon_code, coupon_discount, sales_channel, bill_reference, created_at 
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

            $stmt = db()->prepare('SELECT sales_channel FROM orders WHERE order_code = ?');
            $stmt->execute([$orderCode]);
            $orderChannel = $stmt->fetchColumn();

            if ($orderChannel === 'offline') {
                respond(['success' => false, 'message' => 'Status of offline orders is permanent and cannot be modified.'], 400);
            }

            $stmt = db()->prepare('UPDATE orders SET status = ? WHERE order_code = ?');
            $stmt->execute([$newStatus, $orderCode]);
            respond(['success' => true, 'message' => 'Order status updated to ' . $newStatus]);
        }

        // RECORD OFFLINE SALE ACTION (ADMIN ONLY)
        if ($action === 'create_offline') {
            verify_admin_session();
            verify_csrf_token();

            $customerName = sanitize_input((string)($data['customerName'] ?? ''));
            $phone = sanitize_input((string)($data['phone'] ?? ''));
            $customerEmail = sanitize_input((string)($data['customerEmail'] ?? ''));
            $billReference = sanitize_input((string)($data['billReference'] ?? ''));
            $paymentMethod = sanitize_input((string)($data['paymentMethod'] ?? 'Cash'));
            $saleDateStr = sanitize_input((string)($data['saleDate'] ?? ''));
            $items = $data['items'] ?? [];
            $totalKwd = (float)($data['total'] ?? 0);
            $totalFils = (int)round($totalKwd * 1000);

            if ($customerName === '' || empty($items)) {
                respond(['success' => false, 'message' => 'Customer name and items are required.'], 422);
            }

            $subtotal = 0;
            $itemCount = 0;

            db()->beginTransaction();

            // Validate and deduct size-level stock
            foreach ($items as $item) {
                $pid = (int) ($item['productId'] ?? 0);
                $qty = max(1, (int) ($item['quantity'] ?? 1));
                $sizeMl = (int) ($item['sizeMl'] ?? 0);

                $stmt = db()->prepare('SELECT stock, sizes, name, is_active FROM products WHERE id = ? FOR UPDATE');
                $stmt->execute([$pid]);
                $prod = $stmt->fetch();

                if (!$prod) {
                    db()->rollBack();
                    respond(['success' => false, 'message' => 'One of the selected products does not exist.'], 422);
                }

                $sizesArr = json_decode($prod['sizes'], true) ?: [];
                $sizeFound = false;
                $updatedSizes = [];
                $itemPrice = 0;

                foreach ($sizesArr as $sz) {
                    if ((int)$sz['ml'] === $sizeMl) {
                        $sizeFound = true;
                        $itemPrice = (int)($sz['price'] ?? 0);
                        $sizeStock = isset($sz['stock']) ? (int)$sz['stock'] : 0;
                        
                        if ($sizeStock < $qty) {
                            db()->rollBack();
                            respond([
                                'success' => false,
                                'message' => "Insufficient stock: " . $prod['name'] . " (" . $sizeMl . "ml) only has " . $sizeStock . " left."
                            ], 422);
                        }
                        
                        $sz['stock'] = $sizeStock - $qty;
                        $sz['outOfStock'] = ($sz['stock'] <= 0);
                    }
                    $updatedSizes[] = $sz;
                }

                if (!$sizeFound) {
                    db()->rollBack();
                    respond(['success' => false, 'message' => 'Selected size ' . $sizeMl . 'ml is not available for ' . $prod['name']], 422);
                }

                // Calculate new total stock
                $newTotalStock = 0;
                foreach ($updatedSizes as $sz) {
                    $newTotalStock += (int)($sz['stock'] ?? 0);
                }

                // Update product stock & sizes JSON
                $upStmt = db()->prepare('UPDATE products SET sizes = ?, stock = ? WHERE id = ?');
                $upStmt->execute([json_encode($updatedSizes), $newTotalStock, $pid]);

                $subtotal += $itemPrice * $qty;
                $itemCount += $qty;
            }

            // Generate OFL order code
            $orderCode = 'OFL' . date('ymdHis') . random_int(10, 99);
            $saleDate = $saleDateStr !== '' ? date('Y-m-d H:i:s', strtotime($saleDateStr)) : date('Y-m-d H:i:s');

            $verificationToken = strtoupper(bin2hex(random_bytes(6)));
            $verificationTokenHash = password_hash($verificationToken, PASSWORD_DEFAULT);

            $stmt = db()->prepare('
                INSERT INTO orders
                    (order_code, customer_name, phone, customer_email, address, city, state, pincode,
                     payment_method, subtotal, shipping, cod_fee, total, item_count, status,
                     sales_channel, bill_reference, sale_date, email_status, verification_token_hash)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ');
            $stmt->execute([
                $orderCode,
                $customerName,
                $phone,
                $customerEmail !== '' ? $customerEmail : null,
                'Offline Store',
                'Offline',
                'Offline',
                '000000',
                $paymentMethod,
                $subtotal,
                0,
                0,
                $totalFils,
                $itemCount,
                'Offline',
                'offline',
                $billReference !== '' ? $billReference : null,
                $saleDate,
                'NOT_SENT',
                $verificationTokenHash
            ]);

            $orderId = (int) db()->lastInsertId();

            // Insert order items
            $itemStmt = db()->prepare('
                INSERT INTO order_items (order_id, product_id, product_name, size_ml, price, quantity)
                VALUES (?, ?, ?, ?, ?, ?)
            ');

            foreach ($items as $item) {
                $pid = (int) ($item['productId'] ?? 0);
                $qty = max(1, (int) ($item['quantity'] ?? 1));
                $sizeMl = (int) ($item['sizeMl'] ?? 0);

                $stmt = db()->prepare('SELECT name, sizes FROM products WHERE id = ?');
                $stmt->execute([$pid]);
                $prod = $stmt->fetch();
                $sizesArr = json_decode($prod['sizes'], true) ?: [];
                $itemPrice = 0;
                foreach ($sizesArr as $sz) {
                    if ((int)$sz['ml'] === $sizeMl) {
                        $itemPrice = (int)($sz['price'] ?? 0);
                    }
                }

                $itemStmt->execute([
                    $orderId,
                    $pid,
                    $prod['name'],
                    $sizeMl,
                    $itemPrice,
                    $qty
                ]);
            }

            db()->commit();

            $invoiceQueued = false;
            if ($customerEmail !== '') {
                require_once __DIR__ . '/email_service.php';
                require_once __DIR__ . '/invoice.php';
                try {
                    $invoiceHtml = generate_invoice_html($orderId);
                    $attachPath = generate_invoice_pdf($orderId);
                    $subject = 'Your ALFARAS Receipt #' . $orderCode;
                    
                    $sendResult = send_or_queue_invoice_email(
                        $customerEmail,
                        $customerName,
                        $subject,
                        $invoiceHtml,
                        $attachPath ?: null,
                        null,
                        $orderId
                    );
                    if ($sendResult['queued']) {
                        $invoiceQueued = true;
                    }
                } catch (Throwable $mailEx) {
                    trigger_error('Failed to trigger email for offline sale ' . $orderCode . ': ' . $mailEx->getMessage());
                }
            }

            respond([
                'success' => true,
                'orderCode' => $orderCode,
                'invoice_queued' => $invoiceQueued
            ]);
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

        // Fetch user email if logged in or supplied
        $customerEmail = trim((string)($data['email'] ?? ''));
        if ($customerEmail === '') {
            $customerEmail = null;
            if ($userId > 0) {
                $userQuery = db()->prepare('SELECT email FROM users WHERE id = ?');
                $userQuery->execute([$userId]);
                $userRow = $userQuery->fetch();
                if ($userRow) {
                    $customerEmail = $userRow['email'];
                }
            }
        }

        $subtotal = 0;
        $itemCount = 0;
        
        db()->beginTransaction();
        
        // Stock validations & deduction
        foreach ($items as $item) {
            $pid = (int) ($item['product']['id'] ?? 0);
            $qty = max(1, (int) ($item['quantity'] ?? 1));
            $sizeMl = (int) ($item['size']['ml'] ?? 0);
            
            // Check if product is active and has stock
            $stmt = db()->prepare('SELECT stock, sizes, name, is_active FROM products WHERE id = ? FOR UPDATE');
            $stmt->execute([$pid]);
            $prod = $stmt->fetch();
            
            if (!$prod || (int)$prod['is_active'] === 0) {
                db()->rollBack();
                respond(['success' => false, 'message' => 'One of the items in your cart is no longer available.'], 422);
            }

            // Size-level stock validation
            $sizesArr = json_decode($prod['sizes'], true) ?: [];
            $sizeFound = false;
            $updatedSizes = [];
            foreach ($sizesArr as $sz) {
                if ((int)$sz['ml'] === $sizeMl) {
                    $sizeFound = true;
                    $sizeStock = isset($sz['stock']) ? (int)$sz['stock'] : 0;
                    if ($sizeStock < $qty) {
                        db()->rollBack();
                        respond([
                            'success' => false,
                            'message' => "Insufficient stock: " . $prod['name'] . " (" . $sizeMl . "ml) only has " . $sizeStock . " left."
                        ], 422);
                    }
                    // Deduct size-level stock
                    $sz['stock'] = $sizeStock - $qty;
                    $sz['outOfStock'] = ($sz['stock'] <= 0);
                }
                $updatedSizes[] = $sz;
            }

            if (!$sizeFound) {
                db()->rollBack();
                respond(['success' => false, 'message' => 'The selected size is not available for ' . $prod['name'] . '.'], 422);
            }

            // Calculate new total stock
            $newTotalStock = 0;
            foreach ($updatedSizes as $sz) {
                $newTotalStock += (int)($sz['stock'] ?? 0);
            }

            // Update product sizes JSON and overall stock
            $upStmt = db()->prepare('UPDATE products SET sizes = ?, stock = ? WHERE id = ?');
            $upStmt->execute([json_encode($updatedSizes), $newTotalStock, $pid]);
            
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
                    } elseif ($coupon['discount_type'] === 'flat' || $coupon['discount_type'] === 'fixed') {
                        $couponDiscount = (int) $coupon['discount_value'];
                    }
                }
            }
        }

        $shipping = compute_shipping_fils($subtotal);
        $total = max(0, $subtotal - $couponDiscount + $shipping);
        $orderCode = new_order_code();

        $verificationToken = strtoupper(bin2hex(random_bytes(6)));
        $verificationTokenHash = password_hash($verificationToken, PASSWORD_DEFAULT);

        $stmt = db()->prepare('
            INSERT INTO orders
                (order_code, user_id, customer_name, phone, customer_email, address, city, state, pincode, 
                 payment_method, subtotal, shipping, cod_fee, total, item_count, status, 
                 coupon_code, coupon_discount, email_status, verification_token_hash)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ');
        
        $stmt->execute([
            $orderCode,
            $userId ?: null,
            sanitize_input((string)($address['name'] ?? '')),
            sanitize_input((string)($address['phone'] ?? '')),
            $customerEmail,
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
            $couponDiscount,
            'NOT_SENT',
            $verificationTokenHash
        ]);

        $orderId = (int) db()->lastInsertId();
        
        // Insert order items
        $itemStmt = db()->prepare('
            INSERT INTO order_items (order_id, product_id, product_name, size_ml, price, quantity)
            VALUES (?, ?, ?, ?, ?, ?)
        ');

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
        }

        // Increment coupon usage count if applied
        if ($couponId !== null) {
            $uStmt = db()->prepare('UPDATE coupons SET used_count = used_count + 1 WHERE id = ?');
            $uStmt->execute([$couponId]);
        }

        db()->commit();

        // Trigger invoice email if email is available
        $invoiceQueued = false;
        if (!empty($customerEmail)) {
            require_once __DIR__ . '/email_service.php';
            require_once __DIR__ . '/invoice.php';
            try {
                $invoiceHtml = generate_invoice_html($orderId);
                $attachPath = generate_invoice_pdf($orderId);
                $subject = 'Your ALFARAS Order #' . $orderCode;
                $custName = sanitize_input((string)($address['name'] ?? ''));

                $sendResult = send_or_queue_invoice_email(
                    $customerEmail,
                    $custName,
                    $subject,
                    $invoiceHtml,
                    $attachPath ?: null,
                    $userId ?: null,
                    $orderId
                );
                if ($sendResult['queued']) {
                    $invoiceQueued = true;
                }
            } catch (Throwable $mailEx) {
                trigger_error('Failed to trigger invoice email for order ' . $orderCode . ': ' . $mailEx->getMessage());
            }
        }

        respond([
            'success' => true, 
            'orderId' => $orderCode, 
            'total' => $total, 
            'couponDiscount' => $couponDiscount,
            'verificationToken' => $verificationToken,
            'invoice_queued' => $invoiceQueued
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
