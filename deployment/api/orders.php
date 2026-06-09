<?php
declare(strict_types=1);

require __DIR__ . '/config.php';

function new_order_code(): string
{
    return 'ESS' . substr((string) time(), -4) . random_int(1000, 9999);
}

$method = $_SERVER['REQUEST_METHOD'];

try {
    if ($method === 'GET') {
        $userId = (int) ($_GET['userId'] ?? 0);
        if ($userId <= 0) {
            respond(['success' => false, 'message' => 'Missing user id.'], 422);
        }

        $stmt = db()->prepare('
            SELECT order_code AS id, DATE_FORMAT(created_at, "%d %b %Y") AS date, status,
                   item_count AS items, total
            FROM orders
            WHERE user_id = ?
            ORDER BY created_at DESC
        ');
        $stmt->execute([$userId]);
        respond(['success' => true, 'orders' => $stmt->fetchAll()]);
    }

    $data = request_json();
    $items = $data['items'] ?? [];
    $address = $data['address'] ?? [];
    $userId = (int) ($data['userId'] ?? 0);
    $paymentMethod = (string) ($data['paymentMethod'] ?? 'razorpay');

    if (!$items || !$address) {
        respond(['success' => false, 'message' => 'Cart and delivery address are required.'], 422);
    }

    $subtotal = 0;
    $itemCount = 0;
    foreach ($items as $item) {
        $quantity = max(1, (int) ($item['quantity'] ?? 1));
        $price = (int) ($item['size']['price'] ?? 0);
        $subtotal += $price * $quantity;
        $itemCount += $quantity;
    }

    $shipping = $subtotal >= 999 ? 0 : 99;
    $codFee = $paymentMethod === 'cod' ? 50 : 0;
    $total = $subtotal + $shipping + $codFee;
    $orderCode = new_order_code();

    db()->beginTransaction();
    $stmt = db()->prepare('
        INSERT INTO orders
            (order_code, user_id, customer_name, phone, address, city, state, pincode, payment_method, subtotal, shipping, cod_fee, total, item_count, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ');
    $stmt->execute([
        $orderCode,
        $userId ?: null,
        trim((string) ($address['name'] ?? '')),
        trim((string) ($address['phone'] ?? '')),
        trim((string) ($address['address'] ?? '')),
        trim((string) ($address['city'] ?? '')),
        trim((string) ($address['state'] ?? '')),
        trim((string) ($address['pincode'] ?? '')),
        $paymentMethod,
        $subtotal,
        $shipping,
        $codFee,
        $total,
        $itemCount,
        $paymentMethod === 'cod' ? 'Pending' : 'Processing',
    ]);

    $orderId = (int) db()->lastInsertId();
    $itemStmt = db()->prepare('
        INSERT INTO order_items (order_id, product_id, product_name, size_ml, price, quantity)
        VALUES (?, ?, ?, ?, ?, ?)
    ');

    foreach ($items as $item) {
        $product = $item['product'] ?? [];
        $size = $item['size'] ?? [];
        $itemStmt->execute([
            $orderId,
            (int) ($product['id'] ?? 0),
            (string) ($product['name'] ?? ''),
            (int) ($size['ml'] ?? 0),
            (int) ($size['price'] ?? 0),
            max(1, (int) ($item['quantity'] ?? 1)),
        ]);
    }

    db()->commit();
    respond(['success' => true, 'orderId' => $orderCode, 'total' => $total]);
} catch (Throwable $e) {
    if (db()->inTransaction()) {
        db()->rollBack();
    }
    respond(['success' => false, 'message' => 'Could not save order.'], 500);
}

