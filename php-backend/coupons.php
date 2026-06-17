<?php
declare(strict_types=1);

require __DIR__ . '/config.php';

$method = $_SERVER['REQUEST_METHOD'];
$data = request_json();
$action = $_GET['action'] ?? $data['action'] ?? '';

// Handle OPTIONS preflight request
if ($method === 'OPTIONS') {
    respond(['ok' => true]);
}

try {
    // PUBLIC ACTION: Validate Coupon Code
    if ($method === 'POST' && $action === 'validate') {
        check_rate_limit('coupon_validate', 15, 60);

        $code = strtoupper(trim((string)($data['code'] ?? '')));
        $subtotal = (float)($data['subtotal'] ?? 0);

        if ($code === '') {
            respond(['success' => false, 'message' => 'Please enter a coupon code.'], 400);
        }

        $stmt = db()->prepare('
            SELECT * FROM coupons 
            WHERE code = ? AND is_active = 1 
            LIMIT 1
        ');
        $stmt->execute([$code]);
        $coupon = $stmt->fetch();

        if (!$coupon) {
            respond(['success' => false, 'message' => 'Invalid or inactive coupon code.'], 404);
        }

        // Verify minimum cart amount (stored in fils)
        if ($subtotal < (float)$coupon['min_cart_amount']) {
            $minKwd = number_format((float)$coupon['min_cart_amount'] / FILS_PER_KWD, 3);
            respond([
                'success' => false, 
                'message' => 'This coupon requires a minimum purchase of KWD ' . $minKwd . '.'
            ], 422);
        }

        // Verify expiry date
        if (!empty($coupon['expiry_date'])) {
            $expiry = strtotime($coupon['expiry_date']);
            $today = strtotime(date('Y-m-d'));
            if ($expiry < $today) {
                respond(['success' => false, 'message' => 'This coupon code has expired.'], 410);
            }
        }

        // Verify usage limit
        if ($coupon['usage_limit'] !== null) {
            if ((int)$coupon['used_count'] >= (int)$coupon['usage_limit']) {
                respond(['success' => false, 'message' => 'This coupon code has reached its usage limit.'], 410);
            }
        }

        respond([
            'success' => true,
            'coupon' => [
                'code' => $coupon['code'],
                'discount_type' => $coupon['discount_type'],
                'discount_value' => (float)$coupon['discount_value'],
                'min_cart_amount' => (float)$coupon['min_cart_amount']
            ]
        ]);
    }

    // ADMIN-ONLY ACTIONS: Require Admin Session
    verify_admin_session();

    if ($method === 'GET') {
        $stmt = db()->query('SELECT * FROM coupons ORDER BY created_at DESC');
        respond(['success' => true, 'coupons' => $stmt->fetchAll()]);
    }

    if ($method === 'POST' && $action === 'create') {
        verify_csrf_token();

        $code = strtoupper(trim((string)($data['code'] ?? '')));
        $discount_type = trim((string)($data['discount_type'] ?? 'percentage'));
        $discount_value = (float)($data['discount_value'] ?? 0);
        $min_cart_amount = (float)($data['min_cart_amount'] ?? 0);
        $expiry_date = !empty($data['expiry_date']) ? trim((string)$data['expiry_date']) : null;
        $usage_limit = isset($data['usage_limit']) && $data['usage_limit'] !== '' ? (int)$data['usage_limit'] : null;
        $is_active = (int)(!empty($data['is_active']) || isset($data['is_active']) && (bool)$data['is_active']);

        if ($code === '' || $discount_value <= 0) {
            respond(['success' => false, 'message' => 'Code and a positive discount value are required.'], 400);
        }

        if ($discount_type !== 'percentage' && $discount_type !== 'flat' && $discount_type !== 'fixed') {
            respond(['success' => false, 'message' => 'Invalid discount type.'], 400);
        }

        if ($discount_type === 'flat' || $discount_type === 'fixed') {
            $discount_value = round($discount_value * FILS_PER_KWD);
            $discount_type = 'flat';
        }
        $min_cart_amount = round($min_cart_amount * FILS_PER_KWD);

        $stmt = db()->prepare('
            INSERT INTO coupons (code, discount_type, discount_value, min_cart_amount, expiry_date, usage_limit, is_active)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE 
                discount_type = VALUES(discount_type),
                discount_value = VALUES(discount_value),
                min_cart_amount = VALUES(min_cart_amount),
                expiry_date = VALUES(expiry_date),
                usage_limit = VALUES(usage_limit),
                is_active = VALUES(is_active)
        ');
        $stmt->execute([
            $code,
            $discount_type,
            $discount_value,
            $min_cart_amount,
            $expiry_date,
            $usage_limit,
            $is_active
        ]);

        respond(['success' => true, 'message' => 'Coupon registered/updated successfully.']);
    }

    if ($method === 'DELETE') {
        $id = (int)($_GET['id'] ?? $data['id'] ?? 0);
        if ($id <= 0) {
            respond(['success' => false, 'message' => 'Missing coupon ID.'], 400);
        }

        $stmt = db()->prepare('DELETE FROM coupons WHERE id = ?');
        $stmt->execute([$id]);
        respond(['success' => true, 'message' => 'Coupon removed successfully.']);
    }

    respond(['success' => false, 'message' => 'Method or action not supported.'], 405);
} catch (Throwable $e) {
    trigger_error("Coupons API error: " . $e->getMessage() . " in " . $e->getFile() . " on line " . $e->getLine());
    respond(['success' => false, 'message' => 'Internal server error occurred.'], 500);
}
