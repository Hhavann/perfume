<?php
declare(strict_types=1);
require __DIR__ . '/config.php';

// -----------------------------------------------------------------------
// email_queue.php  –  Admin-only email queue management
// -----------------------------------------------------------------------

$method = $_SERVER['REQUEST_METHOD'];

// All requests require an admin session
verify_admin_session();

// -----------------------------------------------------------------------
// GET  – List queue rows with optional status filter + pagination + stats
// -----------------------------------------------------------------------
if ($method === 'GET') {
    $validStatuses = ['PENDING', 'SENT', 'FAILED', 'RETRYING'];
    $statusFilter  = strtoupper(trim((string)($_GET['status'] ?? '')));
    $page          = max(1, (int)($_GET['page'] ?? 1));
    $perPage       = 20;
    $offset        = ($page - 1) * $perPage;

    $whereClauses = [];
    $queryParams  = [];

    if ($statusFilter !== '' && in_array($statusFilter, $validStatuses, true)) {
        $whereClauses[] = 'eq.status = :status';
        $queryParams['status'] = $statusFilter;
    }

    $where = $whereClauses ? ('WHERE ' . implode(' AND ', $whereClauses)) : '';

    $countStmt = db()->prepare("SELECT COUNT(*) FROM email_queue eq $where");
    foreach ($queryParams as $k => $v) {
        $countStmt->bindValue(':' . $k, $v, PDO::PARAM_STR);
    }
    $countStmt->execute();
    $totalCount = (int)$countStmt->fetchColumn();
    $totalPages = max(1, (int)ceil($totalCount / $perPage));

    $limitVal  = (int)$perPage;
    $offsetVal = (int)$offset;
    $listStmt = db()->prepare(
        "SELECT eq.id, eq.email, eq.to_name, eq.subject, eq.status, eq.retry_count, eq.last_attempt_at,
                eq.failure_reason, eq.created_at, eq.order_id,
                o.order_code, o.sales_channel
         FROM email_queue eq
         LEFT JOIN orders o ON eq.order_id = o.id
         $where
         ORDER BY eq.created_at DESC
         LIMIT $limitVal OFFSET $offsetVal"
    );
    foreach ($queryParams as $k => $v) {
        $listStmt->bindValue(':' . $k, $v, PDO::PARAM_STR);
    }
    $listStmt->execute();
    $emails = $listStmt->fetchAll();

    $statsStmt = db()->query(
        "SELECT
            SUM(status = 'PENDING')  AS pending,
            SUM(status = 'SENT')     AS sent,
            SUM(status = 'FAILED')   AS failed,
            SUM(status = 'RETRYING') AS retrying,
            COUNT(*)                 AS total
         FROM email_queue"
    );
    $stats = $statsStmt->fetch();
    foreach ($stats as &$v) {
        $v = (int)$v;
    }
    unset($v);

    $failedWarning = $stats['failed'] > 0;

    respond([
        'success'        => true,
        'emails'         => $emails,
        'stats'          => $stats,
        'failed_warning' => $failedWarning,
        'pagination'     => [
            'page'        => $page,
            'total_pages' => $totalPages,
            'total_count' => $totalCount,
        ],
    ]);
}

// -----------------------------------------------------------------------
// POST actions
// -----------------------------------------------------------------------
if ($method === 'POST') {
    verify_csrf_token();

    $data   = request_json();
    $action = trim((string)($_GET['action'] ?? $data['action'] ?? ''));

    // -------------------------------------------------------------------
    // ?action=retry  –  retry a single queue row by ID
    // -------------------------------------------------------------------
    if ($action === 'retry') {
        $id = (int)($data['id'] ?? 0);
        if ($id <= 0) {
            respond(['success' => false, 'message' => 'A valid queue row ID is required.'], 422);
        }

        require_once __DIR__ . '/email_service.php';

        $rowStmt = db()->prepare('SELECT * FROM email_queue WHERE id = ? LIMIT 1');
        $rowStmt->execute([$id]);
        $row = $rowStmt->fetch();

        if (!$row) {
            respond(['success' => false, 'message' => 'Email queue row not found.'], 404);
        }

        db()->prepare(
            "UPDATE email_queue SET status = 'RETRYING', last_attempt_at = NOW() WHERE id = ?"
        )->execute([$id]);

        $payload = json_decode($row['payload'] ?? '{}', true) ?: [];

        try {
            $result = send_brevo_email(
                $row['email'],
                $row['to_name'] ?? '',
                $row['subject'],
                $payload['html_body']   ?? $row['html_body']   ?? '',
                $payload['attach_path'] ?? null
            );

            db()->prepare(
                "UPDATE email_queue SET status = 'SENT', last_attempt_at = NOW(), failure_reason = NULL WHERE id = ?"
            )->execute([$id]);

            if (!empty($row['order_id'])) {
                db()->prepare(
                    "UPDATE orders SET email_status = 'sent' WHERE id = ?"
                )->execute([$row['order_id']]);
            }

            respond(['success' => true, 'message' => 'Email sent successfully.', 'result' => $result]);
        } catch (Throwable $e) {
            $reason = substr($e->getMessage(), 0, 500);
            db()->prepare(
                "UPDATE email_queue
                 SET status = 'FAILED', retry_count = retry_count + 1,
                     failure_reason = ?, last_attempt_at = NOW()
                 WHERE id = ?"
            )->execute([$reason, $id]);

            if (!empty($row['order_id'])) {
                db()->prepare(
                    "UPDATE orders SET email_status = 'failed' WHERE id = ?"
                )->execute([$row['order_id']]);
            }

            respond(['success' => false, 'message' => 'Email send failed: ' . $reason], 500);
        }
    }

    // -------------------------------------------------------------------
    // ?action=retry_all  –  retry all PENDING / FAILED rows under max retries
    // -------------------------------------------------------------------
    if ($action === 'retry_all') {
        require_once __DIR__ . '/email_service.php';

        $maxRetry = 5;
        try {
            $sStmt = db()->prepare("SELECT setting_value FROM settings WHERE setting_key = 'email_max_retry' LIMIT 1");
            $sStmt->execute();
            $sRow = $sStmt->fetch();
            if ($sRow) {
                $maxRetry = max(1, (int)$sRow['setting_value']);
            }
        } catch (Throwable $ignored) {}

        $fetchStmt = db()->prepare(
            "SELECT * FROM email_queue
             WHERE status IN ('PENDING', 'FAILED')
               AND retry_count < ?
             ORDER BY created_at ASC"
        );
        $fetchStmt->execute([$maxRetry]);
        $rows = $fetchStmt->fetchAll();

        $successCount = 0;
        $failCount    = 0;

        foreach ($rows as $row) {
            $id      = (int)$row['id'];
            $payload = json_decode($row['payload'] ?? '{}', true) ?: [];

            db()->prepare(
                "UPDATE email_queue SET status = 'RETRYING', last_attempt_at = NOW() WHERE id = ?"
            )->execute([$id]);

            try {
                send_brevo_email(
                    $row['email'],
                    $row['to_name'] ?? '',
                    $row['subject'],
                    $payload['html_body']   ?? $row['html_body']   ?? '',
                    $payload['attach_path'] ?? null
                );

                db()->prepare(
                    "UPDATE email_queue SET status = 'SENT', last_attempt_at = NOW(), failure_reason = NULL WHERE id = ?"
                )->execute([$id]);

                if (!empty($row['order_id'])) {
                    db()->prepare(
                        "UPDATE orders SET email_status = 'sent' WHERE id = ?"
                    )->execute([$row['order_id']]);
                }

                $successCount++;
            } catch (Throwable $e) {
                $reason = substr($e->getMessage(), 0, 500);
                db()->prepare(
                    "UPDATE email_queue
                     SET status = 'FAILED', retry_count = retry_count + 1,
                         failure_reason = ?, last_attempt_at = NOW()
                     WHERE id = ?"
                )->execute([$reason, $id]);

                if (!empty($row['order_id'])) {
                    db()->prepare(
                        "UPDATE orders SET email_status = 'failed' WHERE id = ?"
                    )->execute([$row['order_id']]);
                }

                $failCount++;
            }
        }

        respond([
            'success'          => true,
            'message'          => "Retry all complete. Sent: {$successCount}, Failed: {$failCount}.",
            'sent_count'       => $successCount,
            'failed_count'     => $failCount,
            'total_processed'  => count($rows),
        ]);
    }

    // -------------------------------------------------------------------
    // ?action=resend_invoice  –  regenerate and resend invoice for an order
    // -------------------------------------------------------------------
    if ($action === 'resend_invoice') {
        require_once __DIR__ . '/invoice.php';
        require_once __DIR__ . '/email_service.php';

        $orderId   = (int)($data['order_id'] ?? 0);
        $orderCode = trim((string)($data['order_code'] ?? ''));

        if ($orderId <= 0 && $orderCode === '') {
            respond(['success' => false, 'message' => 'Provide order_id or order_code.'], 422);
        }

        if ($orderId > 0) {
            $oStmt = db()->prepare('SELECT * FROM orders WHERE id = ? LIMIT 1');
            $oStmt->execute([$orderId]);
        } else {
            $oStmt = db()->prepare('SELECT * FROM orders WHERE order_code = ? LIMIT 1');
            $oStmt->execute([$orderCode]);
        }
        $order = $oStmt->fetch();

        if (!$order) {
            respond(['success' => false, 'message' => 'Order not found.'], 404);
        }

        $dbOrderId     = (int)$order['id'];
        $customerEmail = trim((string)($order['customer_email'] ?? ''));

        if ($customerEmail === '' || !filter_var($customerEmail, FILTER_VALIDATE_EMAIL)) {
            respond(['success' => false, 'message' => 'No valid customer email on file for this order.'], 422);
        }

        $invoiceHtml = generate_invoice_html($dbOrderId);
        $attachPath  = generate_invoice_pdf($dbOrderId);
        $subject     = 'Your ALFARAS Order #' . $order['order_code'];
        $toName      = $order['customer_name'] ?? '';

        // If a queue row already exists, reset it to PENDING
        $qStmt = db()->prepare(
            "SELECT id FROM email_queue WHERE order_id = ? AND subject LIKE ? LIMIT 1"
        );
        $qStmt->execute([$dbOrderId, '%' . $order['order_code'] . '%']);
        $existingQueue = $qStmt->fetch();

        if ($existingQueue) {
            $payloadJson = json_encode([
                'html_body'   => $invoiceHtml,
                'attach_path' => $attachPath ?: null,
            ]);
            db()->prepare(
                "UPDATE email_queue
                 SET status = 'PENDING', retry_count = 0, failure_reason = NULL,
                     last_attempt_at = NULL, to_name = ?, subject = ?,
                     payload = ?, updated_at = NOW()
                 WHERE id = ?"
            )->execute([$toName, $subject, $payloadJson, $existingQueue['id']]);
        }

        $userId     = !empty($order['user_id']) ? (int)$order['user_id'] : null;
        $sendResult = send_or_queue_invoice_email(
            $customerEmail,
            $toName,
            $subject,
            $invoiceHtml,
            $attachPath ?: null,
            $userId,
            $dbOrderId
        );

        respond([
            'success' => true,
            'message' => 'Invoice resend initiated for order ' . $order['order_code'] . '.',
            'email'   => $customerEmail,
            'result'  => $sendResult,
        ]);
    }

    respond(['success' => false, 'message' => 'Unknown action.'], 400);
}

respond(['success' => false, 'message' => 'Method not allowed.'], 405);
