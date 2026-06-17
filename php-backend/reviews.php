<?php
declare(strict_types=1);

require __DIR__ . '/config.php';

$method = $_SERVER['REQUEST_METHOD'];

// Handle preflight OPTIONS request
if ($method === 'OPTIONS') {
    respond(['ok' => true]);
}

if ($method === 'GET') {
    $productId = $_GET['productId'] ?? null;
    $action = $_GET['action'] ?? '';

    if ($action === 'check_eligibility') {
        $pid = (int) ($productId ?? 0);
        $userId = (int) ($_GET['userId'] ?? 0);

        if ($pid <= 0 || $userId <= 0) {
            respond(['success' => true, 'eligible' => false]);
        }
        if (empty($_SESSION['user']) || (int)$_SESSION['user']['id'] !== $userId) {
            respond(['success' => true, 'eligible' => false]);
        }

        $stmt = db()->prepare('
            SELECT COUNT(*) FROM orders o
            JOIN order_items oi ON o.id = oi.order_id
            WHERE o.user_id = ? AND oi.product_id = ? AND o.status = "Delivered"
        ');
        $stmt->execute([$userId, $pid]);
        $count = (int) $stmt->fetchColumn();

        $reviewStmt = db()->prepare('SELECT COUNT(*) FROM reviews WHERE user_id = ? AND product_id = ?');
        $reviewStmt->execute([$userId, $pid]);
        respond(['success' => true, 'eligible' => $count > 0 && (int)$reviewStmt->fetchColumn() === 0]);
    }

    if (!$productId) {
        respond(['success' => false, 'message' => 'Missing product ID.'], 400);
    }
    
    $stmt = db()->prepare('SELECT * FROM reviews WHERE product_id = ? ORDER BY created_at DESC');
    $stmt->execute([(int) $productId]);
    $reviews = $stmt->fetchAll();
    
    respond([
        'success' => true,
        'reviews' => $reviews
    ]);
}

if ($method === 'POST') {
    $data = request_json();
    $action = $_GET['action'] ?? $data['action'] ?? '';
    
    if ($action === 'check_eligibility') {
        $productId = (int) ($data['productId'] ?? $_GET['productId'] ?? 0);
        $userId = (int) ($data['userId'] ?? $_GET['userId'] ?? 0);
        
        if ($productId <= 0 || $userId <= 0) {
            respond(['success' => true, 'eligible' => false]);
        }
        
        // Check if user has a delivered order with this product
        $stmt = db()->prepare('
            SELECT COUNT(*) FROM orders o
            JOIN order_items oi ON o.id = oi.order_id
            WHERE o.user_id = ? AND oi.product_id = ? AND o.status = "Delivered"
        ');
        $stmt->execute([$userId, $productId]);
        $count = (int) $stmt->fetchColumn();
        
        respond([
            'success' => true,
            'eligible' => $count > 0
        ]);
    }
    
    if ($action === 'create') {
        verify_csrf_token();
        
        $productId = (int) ($data['productId'] ?? 0);
        $userId = (int) ($data['userId'] ?? 0);
        $customerName = trim((string) ($data['customerName'] ?? ''));
        $rating = (int) ($data['rating'] ?? 0);
        $text = trim((string) ($data['text'] ?? ''));
        
        if ($productId <= 0 || $userId <= 0 || empty($customerName) || $rating < 1 || $rating > 5 || empty($text)) {
            respond(['success' => false, 'message' => 'Missing or invalid review fields.'], 400);
        }
        if (empty($_SESSION['user']) || (int)$_SESSION['user']['id'] !== $userId || !empty($_SESSION['user']['isAdmin'])) {
            respond(['success' => false, 'message' => 'Please sign in with the customer account that placed the order.'], 403);
        }
        
        // Verify eligibility again before inserting
        $stmt = db()->prepare('
            SELECT COUNT(*) FROM orders o
            JOIN order_items oi ON o.id = oi.order_id
            WHERE o.user_id = ? AND oi.product_id = ? AND o.status = "Delivered"
        ');
        $stmt->execute([$userId, $productId]);
        $count = (int) $stmt->fetchColumn();
        
        if ($count <= 0) {
            respond(['success' => false, 'message' => 'You can only review products that have been delivered to you.'], 403);
        }

        $stmt = db()->prepare('SELECT COUNT(*) FROM reviews WHERE user_id = ? AND product_id = ?');
        $stmt->execute([$userId, $productId]);
        if ((int)$stmt->fetchColumn() > 0) {
            respond(['success' => false, 'message' => 'You have already reviewed this product.'], 409);
        }
        
        // Insert review
        $stmt = db()->prepare('
            INSERT INTO reviews (product_id, user_id, customer_name, rating, text)
            VALUES (?, ?, ?, ?, ?)
        ');
        $stmt->execute([$productId, $userId, $customerName, $rating, $text]);
        
        // Re-calculate average rating and reviews count for the product
        $stmt = db()->prepare('
            SELECT COUNT(*) as count, AVG(rating) as average FROM reviews WHERE product_id = ?
        ');
        $stmt->execute([$productId]);
        $stats = $stmt->fetch();
        
        $reviewsCount = (int) ($stats['count'] ?? 0);
        $avgRating = (float) ($stats['average'] ?? 5.0);
        $avgRating = round($avgRating, 1);
        
        // Update product table
        $stmt = db()->prepare('
            UPDATE products SET rating = ?, reviews = ? WHERE id = ?
        ');
        $stmt->execute([$avgRating, $reviewsCount, $productId]);
        
        respond([
            'success' => true,
            'message' => 'Review submitted successfully.',
            'reviewsCount' => $reviewsCount,
            'rating' => $avgRating
        ]);
    }
}

respond(['success' => false, 'message' => 'Method not supported.'], 405);
