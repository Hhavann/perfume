<?php
declare(strict_types=1);
// Run via cPanel cron: */15 * * * * php /path/to/cron_retry_emails.php

// -----------------------------------------------------------------------
// cron_retry_emails.php  –  Background email retry & OTP cleanup cron
// -----------------------------------------------------------------------

// HTTP secret key protection (skip for CLI)
$isCli = (php_sapi_name() === 'cli');
if (!$isCli) {
    $expectedKey = getenv('CRON_SECRET_KEY') ?: 'change_me_in_env';
    $providedKey = $_GET['secret'] ?? $_SERVER['HTTP_X_CRON_SECRET'] ?? '';
    if ($providedKey !== $expectedKey) {
        http_response_code(403);
        exit("Forbidden: invalid cron secret key.\n");
    }
}

require __DIR__ . '/config.php';
require __DIR__ . '/email_service.php';
require __DIR__ . '/invoice.php';

// -----------------------------------------------------------------------
// Log helper with 5 MB rotation
// -----------------------------------------------------------------------
function cron_log(string $message): void
{
    $logDir  = __DIR__ . '/logs';
    $logFile = $logDir . '/email_retry.log';
    $bakFile = $logDir . '/email_retry.log.bak';

    if (!is_dir($logDir)) {
        mkdir($logDir, 0755, true);
    }

    // Rotate if > 5 MB
    if (file_exists($logFile) && filesize($logFile) > 5 * 1024 * 1024) {
        if (file_exists($bakFile)) {
            @unlink($bakFile);
        }
        @rename($logFile, $bakFile);
    }

    $line = '[' . date('Y-m-d H:i:s') . '] ' . $message . PHP_EOL;
    file_put_contents($logFile, $line, FILE_APPEND | LOCK_EX);

    if ($isCli ?? false) {
        echo $line;
    }
}

// -----------------------------------------------------------------------
// 1. CLEANUP: expired OTP rows
// -----------------------------------------------------------------------
try {
    $del1 = db()->exec("DELETE FROM otp_verifications WHERE expires_at < NOW()");
    cron_log("OTP cleanup: removed {$del1} expired rows.");
} catch (Throwable $e) {
    cron_log("OTP cleanup (expired) error: " . $e->getMessage());
}

// -----------------------------------------------------------------------
// 2. CLEANUP: verified OTP rows older than 24 hours
// -----------------------------------------------------------------------
try {
    $del2 = db()->exec(
        "DELETE FROM otp_verifications WHERE verified = 1 AND created_at < DATE_SUB(NOW(), INTERVAL 24 HOUR)"
    );
    cron_log("OTP cleanup: removed {$del2} stale verified rows.");
} catch (Throwable $e) {
    cron_log("OTP cleanup (verified) error: " . $e->getMessage());
}

// -----------------------------------------------------------------------
// 3. Get max_retry from settings (default 5)
// -----------------------------------------------------------------------
$maxRetry = 5;
try {
    $sStmt = db()->prepare("SELECT setting_value FROM settings WHERE setting_key = 'email_max_retry' LIMIT 1");
    $sStmt->execute();
    $sRow = $sStmt->fetch();
    if ($sRow && is_numeric($sRow['setting_value'])) {
        $maxRetry = max(1, (int)$sRow['setting_value']);
    }
} catch (Throwable $e) {
    cron_log("Could not read max_retry from settings, using default {$maxRetry}: " . $e->getMessage());
}

cron_log("Starting email retry run. max_retry={$maxRetry}");

// ── 300 Daily email limit check ─────────────────────────────────────
$sentToday = 0;
try {
    $stmt = db()->query("
        SELECT COUNT(*) FROM email_queue 
        WHERE status = 'SENT' 
          AND last_attempt_at >= DATE_SUB(NOW(), INTERVAL 24 HOUR)
    ");
    $sentToday = (int)$stmt->fetchColumn();
} catch (Throwable $e) {
    cron_log("Error counting sent emails today: " . $e->getMessage());
}

if ($sentToday >= 300) {
    cron_log("Daily limit of 300 emails reached. Postponing email retry processing.");
    exit(0);
}

// -----------------------------------------------------------------------
// 4. Fetch PENDING and FAILED rows where retry_count < max_retry (FIFO)
// -----------------------------------------------------------------------
try {
    $fetchStmt = db()->prepare(
        "SELECT * FROM email_queue
         WHERE status IN ('PENDING', 'FAILED')
           AND retry_count < ?
         ORDER BY created_at ASC"
    );
    $fetchStmt->execute([$maxRetry]);
    $rows = $fetchStmt->fetchAll();
} catch (Throwable $e) {
    cron_log("FATAL: Could not fetch email queue rows: " . $e->getMessage());
    exit(1);
}

$totalCount   = count($rows);
$successCount = 0;
$failCount    = 0;

cron_log("Fetched {$totalCount} rows to process.");

// -----------------------------------------------------------------------
// 5. Process each row
// -----------------------------------------------------------------------
foreach ($rows as $row) {
    if ($sentToday >= 300) {
        cron_log("Daily limit of 300 emails reached during loop. Postponing remaining email queue retries.");
        break;
    }
    $id       = (int)$row['id'];
    $email    = $row['email'];
    $subject  = $row['subject'];
    $toName   = $row['to_name'] ?? '';
    $orderId  = !empty($row['order_id']) ? (int)$row['order_id'] : null;
    $payload  = json_decode($row['payload'] ?? '{}', true) ?: [];
    $htmlBody = $payload['html_body']   ?? $row['html_body']   ?? '';
    $attachPath = $payload['attach_path'] ?? $row['attachment_path'] ?? null;

    cron_log("Processing queue id={$id}, email={$email}, subject=\"{$subject}\", retry_count={$row['retry_count']}");

    // (a) Mark as RETRYING
    try {
        db()->prepare(
            "UPDATE email_queue SET status = 'RETRYING', last_attempt_at = NOW() WHERE id = ?"
        )->execute([$id]);
    } catch (Throwable $e) {
        cron_log("  ERROR marking RETRYING for id={$id}: " . $e->getMessage());
        continue;
    }

    // (b) Attempt send
    try {
        $sendRes = send_brevo_email($email, $toName, $subject, $htmlBody, $attachPath);
        if (!$sendRes['success']) {
            throw new Exception($sendRes['error'] ?: 'Unknown send error');
        }

        // (c) SUCCESS: mark SENT
        db()->prepare(
            "UPDATE email_queue
             SET status = 'SENT', last_attempt_at = NOW(), failure_reason = NULL
             WHERE id = ?"
        )->execute([$id]);

        // (e) Sync order email_status
        if ($orderId !== null) {
            try {
                db()->prepare(
                    "UPDATE orders SET email_status = 'SENT', email_sent_at = NOW() WHERE id = ?"
                )->execute([$orderId]);
            } catch (Throwable $oe) {
                cron_log("  WARN: Could not update orders.email_status for order_id={$orderId}: " . $oe->getMessage());
            }
        }

        cron_log("  SUCCESS: email id={$id} sent to {$email}.");
        $successCount++;
        $sentToday++;
    } catch (Throwable $e) {
        $reason   = $e->getMessage();
        $isQuota  = (
            stripos($reason, 'quota') !== false ||
            stripos($reason, 'rate limit') !== false ||
            stripos($reason, '429') !== false
        );

        // (d) FAIL: quota exceeded → back to PENDING; other → FAILED
        $newStatus = $isQuota ? 'PENDING' : 'FAILED';

        try {
            db()->prepare(
                "UPDATE email_queue
                 SET status = ?, retry_count = retry_count + 1,
                     failure_reason = ?, last_attempt_at = NOW()
                 WHERE id = ?"
            )->execute([$newStatus, substr($reason, 0, 500), $id]);
        } catch (Throwable $ue) {
            cron_log("  ERROR updating status to {$newStatus} for id={$id}: " . $ue->getMessage());
        }

        // Sync order email_status
        if ($orderId !== null) {
            try {
                db()->prepare(
                    "UPDATE orders SET email_status = ? WHERE id = ?"
                )->execute([$isQuota ? 'PENDING' : 'FAILED', $orderId]);
            } catch (Throwable $oe) {
                cron_log("  WARN: Could not update orders.email_status for order_id={$orderId}: " . $oe->getMessage());
            }
        }

        cron_log("  FAILED [{$newStatus}]: email id={$id} to {$email}. Reason: " . substr($reason, 0, 200));
        $failCount++;
    }
}

// -----------------------------------------------------------------------
// 6. Summary
// -----------------------------------------------------------------------
$summary = "Processed {$totalCount} emails: {$successCount} sent, {$failCount} failed.";
cron_log($summary);

if ($isCli) {
    echo $summary . PHP_EOL;
} else {
    header('Content-Type: text/plain; charset=utf-8');
    echo $summary . PHP_EOL;
}
