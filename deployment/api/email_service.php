<?php
declare(strict_types=1);

/**
 * ALFARAS Perfumes — Email Service Library
 *
 * NOT a standalone endpoint. Include this file after config.php has been loaded:
 *   require __DIR__ . '/email_service.php';
 *
 * Provides:
 *   get_email_setting()          — reads from settings table, falls back to env/default
 *   send_brevo_email()           — sends via Brevo API (cURL)
 *   queue_email()                — inserts email into email_queue table
 *   send_or_queue_invoice_email()— tries to send; queues on failure
 *   send_otp_email()             — sends OTP email immediately (never queues)
 *   send_welcome_email()         — sends welcome email, fire-and-forget
 *   send_password_reset_email()  — sends password-reset OTP immediately
 */

// ─────────────────────────────────────────────────────────────────────────────
// get_email_setting
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Reads a setting from the `settings` table.
 * Falls back to environment variable with the same name (uppercase),
 * then to $default.
 */
function get_email_setting(string $key, string $default = ''): string
{
    // 1. Try DB
    try {
        $stmt = db()->prepare('SELECT setting_value FROM settings WHERE setting_key = ? LIMIT 1');
        $stmt->execute([$key]);
        $row = $stmt->fetch();
        if ($row !== false && $row['setting_value'] !== null && $row['setting_value'] !== '') {
            return (string) $row['setting_value'];
        }
    } catch (Throwable $e) {
        // settings table may not exist yet
    }

    // 2. Try env var (uppercase key, dots→underscores)
    $envKey = strtoupper(str_replace(['.', '-'], '_', $key));
    $env    = getenv($envKey);
    if ($env !== false && $env !== '') {
        return $env;
    }

    return $default;
}

// ─────────────────────────────────────────────────────────────────────────────
// send_brevo_email
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Sends an email via the Brevo (Sendinblue) transactional API v3.
 *
 * @param  string      $toEmail        Recipient email address
 * @param  string      $toName         Recipient display name
 * @param  string      $subject        Email subject (used only for inline sends)
 * @param  string      $htmlBody       HTML body (used only for inline sends)
 * @param  string|null $attachmentPath Absolute path to a file to attach (optional)
 * @param  int|null    $templateId     Brevo template ID; if set, uses template mode
 * @param  array       $templateParams Params passed to the template (key→value)
 *
 * @return array{success:bool, error:string|null, quota_exceeded:bool}
 */
function send_brevo_email(
    string  $toEmail,
    string  $toName,
    string  $subject,
    string  $htmlBody,
    ?string $attachmentPath = null,
    ?int    $templateId     = null,
    array   $templateParams = []
): array {
    $apiKey = getenv('BREVO_API_KEY') ?: '';
    if ($apiKey === '') {
        return [
            'success'        => false,
            'error'          => 'Brevo API key not configured (BREVO_API_KEY env var is missing).',
            'quota_exceeded' => false,
        ];
    }

    $senderEmail = get_email_setting('brevo_sender_email', 'treasury@alfaras.in');
    $senderName  = get_email_setting('brevo_sender_name',  'ALFARAS Perfumes');

    // ── Build payload ────────────────────────────────────────────────────────
    $to = [['email' => $toEmail, 'name' => $toName]];

    if ($templateId !== null && $templateId > 0) {
        // Template mode
        $payload = [
            'to'         => $to,
            'templateId' => $templateId,
            'params'     => (object) $templateParams,
        ];
    } else {
        // Inline mode
        $payload = [
            'sender'      => ['email' => $senderEmail, 'name' => $senderName],
            'to'          => $to,
            'subject'     => $subject,
            'htmlContent' => $htmlBody,
        ];
    }

    // ── Attachment ───────────────────────────────────────────────────────────
    if ($attachmentPath !== null && $attachmentPath !== '' && file_exists($attachmentPath)) {
        $fileContent = file_get_contents($attachmentPath);
        if ($fileContent !== false) {
            $payload['attachment'] = [
                [
                    'name'    => basename($attachmentPath),
                    'content' => base64_encode($fileContent),
                ],
            ];
        }
    }

    // ── cURL request ─────────────────────────────────────────────────────────
    $ch = curl_init();
    curl_setopt_array($ch, [
        CURLOPT_URL            => 'https://api.brevo.com/v3/smtp/email',
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POST           => true,
        CURLOPT_POSTFIELDS     => json_encode($payload, JSON_UNESCAPED_UNICODE),
        CURLOPT_HTTPHEADER     => [
            'accept: application/json',
            'api-key: ' . $apiKey,
            'content-type: application/json',
        ],
        CURLOPT_TIMEOUT        => 20,
        CURLOPT_CONNECTTIMEOUT => 10,
    ]);

    $responseBody = curl_exec($ch);
    $httpCode     = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $curlError    = curl_error($ch);
    curl_close($ch);

    if ($curlError !== '') {
        return [
            'success'        => false,
            'error'          => 'cURL error: ' . $curlError,
            'quota_exceeded' => false,
        ];
    }

    // ── Parse response ───────────────────────────────────────────────────────
    $decoded = json_decode((string) $responseBody, true);

    // Success: 2xx
    if ($httpCode >= 200 && $httpCode < 300) {
        return ['success' => true, 'error' => null, 'quota_exceeded' => false];
    }

    // Quota / billing / rate-limit errors
    $quotaExceeded = false;
    if ($httpCode === 402 || $httpCode === 429) {
        $quotaExceeded = true;
    } else {
        $bodyStr = strtolower((string) $responseBody);
        if (
            str_contains($bodyStr, 'quota') ||
            str_contains($bodyStr, 'limit exceeded') ||
            str_contains($bodyStr, 'credits') ||
            str_contains($bodyStr, 'payment required')
        ) {
            $quotaExceeded = true;
        }
    }

    $errorMsg = $decoded['message'] ?? ('HTTP ' . $httpCode . ': ' . $responseBody);

    return [
        'success'        => false,
        'error'          => (string) $errorMsg,
        'quota_exceeded' => $quotaExceeded,
    ];
}

// ─────────────────────────────────────────────────────────────────────────────
// queue_email
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Inserts an email job into the `email_queue` table for later delivery.
 *
 * @return int Inserted queue row ID (0 on failure)
 */
function queue_email(
    string  $email,
    string  $toName,
    string  $subject,
    string  $htmlBody,
    ?string $attachmentPath = null,
    ?int    $userId         = null,
    ?int    $orderId        = null,
    string  $failureReason  = '',
    string  $status         = 'PENDING'
): int {
    try {
        $stmt = db()->prepare("
            INSERT INTO email_queue
                (user_id, order_id, email, to_name, subject, html_body, attachment_path, status, failure_reason, last_attempt_at)
            VALUES
                (:user_id, :order_id, :email, :to_name, :subject, :html_body, :attachment_path, :status, :failure_reason, :last_attempt)
        ");
        $stmt->execute([
            ':user_id'         => $userId,
            ':order_id'        => $orderId,
            ':email'           => $email,
            ':to_name'         => $toName,
            ':subject'         => $subject,
            ':html_body'       => $htmlBody,
            ':attachment_path' => $attachmentPath,
            ':status'          => $status,
            ':failure_reason'  => $status === 'SENT' ? null : $failureReason,
            ':last_attempt'    => $status === 'SENT' ? date('Y-m-d H:i:s') : null,
        ]);
        return (int) db()->lastInsertId();
    } catch (Throwable $e) {
        trigger_error('queue_email failed: ' . $e->getMessage());
        return 0;
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// send_or_queue_invoice_email
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Attempts to send an invoice/order-confirmation email immediately.
 * On failure, queues the email for retry and updates orders.email_status.
 *
 * @return array{success:bool, queued:bool, queue_id?:int}
 */
function send_or_queue_invoice_email(
    string  $email,
    string  $toName,
    string  $subject,
    string  $htmlBody,
    ?string $attachmentPath = null,
    ?int    $userId         = null,
    ?int    $orderId        = null
): array {
    try {
        // ── 300 Daily email limit check ─────────────────────────────────────
        $sentToday = 0;
        try {
            $limitStmt = db()->query("
                SELECT COUNT(*) FROM email_queue 
                WHERE status = 'SENT' 
                  AND last_attempt_at >= DATE_SUB(NOW(), INTERVAL 24 HOUR)
            ");
            $sentToday = (int) $limitStmt->fetchColumn();
        } catch (Throwable $e) {
            // Non-fatal
        }

        if ($sentToday >= 300) {
            $queueId = queue_email(
                $email,
                $toName,
                $subject,
                $htmlBody,
                $attachmentPath,
                $userId,
                $orderId,
                'Daily limit of 300 emails reached. Deferring to tomorrow.',
                'PENDING'
            );
            if ($orderId !== null) {
                try {
                    db()->prepare("
                        UPDATE orders
                        SET email_status = 'PENDING',
                            email_failure_reason = 'Daily limit of 300 emails reached. Deferring to tomorrow.'
                        WHERE id = ?
                    ")->execute([$orderId]);
                } catch (Throwable $e) {}
            }
            return ['success' => false, 'queued' => true, 'queue_id' => $queueId];
        }

        // Attempt immediate send
        $result = send_brevo_email($email, $toName, $subject, $htmlBody, $attachmentPath);

        if ($result['success']) {
            // Log immediate successful email to queue table
            queue_email($email, $toName, $subject, $htmlBody, $attachmentPath, $userId, $orderId, '', 'SENT');

            // Update order email_status to SENT
            if ($orderId !== null) {
                try {
                    $stmt = db()->prepare("
                        UPDATE orders
                        SET email_status = 'SENT', email_sent_at = NOW()
                        WHERE id = ?
                    ");
                    $stmt->execute([$orderId]);
                } catch (Throwable $e) {
                    trigger_error('Failed to update order email_status to SENT: ' . $e->getMessage());
                }
            }
            return ['success' => true, 'queued' => false];
        }

        // Send failed — queue for retry
        $queueId = queue_email(
            $email,
            $toName,
            $subject,
            $htmlBody,
            $attachmentPath,
            $userId,
            $orderId,
            (string) ($result['error'] ?? 'Unknown send error')
        );

        // Update order email_status to PENDING (will be retried by cron)
        if ($orderId !== null) {
            try {
                $stmt = db()->prepare("
                    UPDATE orders
                    SET email_status = 'PENDING',
                        email_failure_reason = ?
                    WHERE id = ?
                ");
                $stmt->execute([$result['error'] ?? 'Queued for retry', $orderId]);
            } catch (Throwable $e) {
                trigger_error('Failed to update order email_status to PENDING: ' . $e->getMessage());
            }
        }

        return ['success' => false, 'queued' => true, 'queue_id' => $queueId];

    } catch (Throwable $e) {
        trigger_error('send_or_queue_invoice_email exception: ' . $e->getMessage());
        // Last-resort: try to queue without updating order
        $queueId = queue_email($email, $toName, $subject, $htmlBody, $attachmentPath, $userId, $orderId, $e->getMessage());
        return ['success' => false, 'queued' => true, 'queue_id' => $queueId];
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// Logo Helper
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Loads the ALFARAS logo image from assets and returns it as a base64 HTML img tag.
 */
function _get_logo_html(int $maxHeight = 80): string
{
    $host = $_SERVER['HTTP_HOST'] ?? '';
    if ($host !== '' && !str_contains($host, 'localhost') && !str_contains($host, '127.0.0.1')) {
        $scheme = (isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] === 'on' || getenv('FORCE_HTTPS') === 'true') ? 'https' : 'http';
        return '<img src="' . $scheme . '://' . $host . '/php-backend/image.php?path=logo.png" alt="ALFARAS" style="max-height:' . $maxHeight . 'px;margin-bottom:16px;display:inline-block;" /><br/>';
    }

    $logo_path = __DIR__ . '/../assets/logo.png';
    if (file_exists($logo_path)) {
        $logo_base64 = 'data:image/png;base64,' . base64_encode(file_get_contents($logo_path));
        return '<img src="' . $logo_base64 . '" alt="ALFARAS" style="max-height:' . $maxHeight . 'px;margin-bottom:16px;display:inline-block;" /><br/>';
    }
    return '';
}

// ─────────────────────────────────────────────────────────────────────────────
// OTP Email HTML builder (inline fallback)
// ─────────────────────────────────────────────────────────────────────────────

function _build_otp_html(string $toName, string $otp, string $purpose): string
{
    $purposeLabel = match ($purpose) {
        'login'           => 'sign in',
        'forgot_password' => 'reset your password',
        default           => 'verify your email',
    };

    $safeOtp  = htmlspecialchars($otp,    ENT_QUOTES, 'UTF-8');
    $safeName = htmlspecialchars($toName, ENT_QUOTES, 'UTF-8');
    $logoHtml = _get_logo_html(80);

    return <<<HTML
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Your ALFARAS OTP</title>
</head>
<body style="margin:0;padding:0;background:#0a0805;font-family:Georgia,'Times New Roman',serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0a0805;padding:40px 20px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#111009;border:1px solid #2a2010;border-radius:8px;overflow:hidden;">
        <!-- Header -->
        <tr>
          <td style="background:linear-gradient(135deg,#2a1a00,#1a0f00);padding:32px 40px;text-align:center;border-bottom:2px solid #C49B3A;">
            {$logoHtml}
            <p style="margin:0;font-size:11px;letter-spacing:6px;color:#C49B3A;text-transform:uppercase;">Al-Faras</p>
            <h1 style="margin:8px 0 0;font-size:28px;color:#e8d5a3;letter-spacing:3px;font-weight:normal;">ALFARAS</h1>
            <p style="margin:4px 0 0;font-size:10px;letter-spacing:4px;color:#8a7040;text-transform:uppercase;">Perfumes</p>
          </td>
        </tr>
        <!-- Body -->
        <tr>
          <td style="padding:40px;">
            <p style="margin:0 0 16px;font-size:15px;color:#c8b87a;">Dear {$safeName},</p>
            <p style="margin:0 0 24px;font-size:14px;color:#8a7a50;line-height:1.6;">
              You requested a one-time passcode to {$purposeLabel}. Enter the code below within <strong style="color:#C49B3A;">5 minutes</strong>.
            </p>
            <!-- OTP Code Block -->
            <table width="100%" cellpadding="0" cellspacing="0">
              <tr><td align="center" style="padding:8px 0 32px;">
                <div style="display:inline-block;background:#1e1508;border:2px solid #C49B3A;border-radius:6px;padding:20px 40px;">
                  <span style="font-size:38px;letter-spacing:12px;color:#C49B3A;font-family:'Courier New',monospace;font-weight:bold;">{$safeOtp}</span>
                </div>
              </td></tr>
            </table>
            <p style="margin:0 0 8px;font-size:13px;color:#6a5a30;">
              This code expires in <strong>5 minutes</strong> and can only be used once.
            </p>
            <p style="margin:0;font-size:13px;color:#6a5a30;">
              If you did not request this, you can safely ignore this email.
            </p>
          </td>
        </tr>
        <!-- Footer -->
        <tr>
          <td style="background:#0d0c06;padding:20px 40px;border-top:1px solid #2a2010;text-align:center;">
            <p style="margin:0;font-size:11px;color:#5a4a20;">
              &copy; ALFARAS Perfumes &nbsp;&bull;&nbsp; Kuwait City, Kuwait<br>
              <a href="mailto:support@alfaras.in" style="color:#8a6a30;text-decoration:none;">support@alfaras.in</a>
            </p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>
HTML;
}

// ─────────────────────────────────────────────────────────────────────────────
// send_otp_email
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Sends an OTP verification email immediately. Never queues.
 *
 * @return array{success:bool, quota_exceeded:bool, error:string|null}
 */
function send_otp_email(string $email, string $toName, string $otp, string $purpose): array
{
    $templateIdStr = get_email_setting('otp_email_template_id', '');
    $templateId    = ($templateIdStr !== '') ? (int) $templateIdStr : null;

    $subject  = 'Your ALFARAS OTP Code';
    $htmlBody = _build_otp_html($toName, $otp, $purpose);

    $templateParams = [];
    if ($templateId !== null) {
        $templateParams = [
            'NAME'    => $toName,
            'OTP'     => $otp,
            'PURPOSE' => $purpose,
        ];
    }

    return send_brevo_email($email, $toName, $subject, $htmlBody, null, $templateId, $templateParams);
}

// ─────────────────────────────────────────────────────────────────────────────
// Welcome Email HTML builder
// ─────────────────────────────────────────────────────────────────────────────

function _build_welcome_html(string $toName): string
{
    $safeName    = htmlspecialchars($toName,    ENT_QUOTES, 'UTF-8');
    $companyName = htmlspecialchars(get_email_setting('company_name', 'ALFARAS Perfumes'), ENT_QUOTES, 'UTF-8');
    $support     = htmlspecialchars(get_email_setting('support_email', 'support@alfaras.in'), ENT_QUOTES, 'UTF-8');
    $logoHtml    = _get_logo_html(80);

    return <<<HTML
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Welcome to ALFARAS</title>
</head>
<body style="margin:0;padding:0;background:#0a0805;font-family:Georgia,'Times New Roman',serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0a0805;padding:40px 20px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#111009;border:1px solid #2a2010;border-radius:8px;overflow:hidden;">
        <!-- Header -->
        <tr>
          <td style="background:linear-gradient(135deg,#2a1a00,#1a0f00);padding:36px 40px;text-align:center;border-bottom:2px solid #C49B3A;">
            {$logoHtml}
            <p style="margin:0;font-size:11px;letter-spacing:6px;color:#C49B3A;text-transform:uppercase;">Welcome to</p>
            <h1 style="margin:8px 0 0;font-size:32px;color:#e8d5a3;letter-spacing:4px;font-weight:normal;">{$companyName}</h1>
            <p style="margin:6px 0 0;font-size:12px;letter-spacing:3px;color:#8a7040;text-transform:uppercase;font-style:italic;">Ancient Fragrances, Royal Legacy</p>
          </td>
        </tr>
        <!-- Body -->
        <tr>
          <td style="padding:40px;">
            <p style="margin:0 0 16px;font-size:16px;color:#c8b87a;">Greetings, {$safeName},</p>
            <p style="margin:0 0 20px;font-size:14px;color:#8a7a50;line-height:1.8;">
              Welcome to the house of <strong style="color:#C49B3A;">ALFARAS Perfumes</strong>. You have joined a lineage of discerning souls who seek fragrances born of ancient trade routes, royal courts, and centuries of perfumery mastery.
            </p>
            <p style="margin:0 0 20px;font-size:14px;color:#8a7a50;line-height:1.8;">
              Your account is ready. Explore our curated chambers of Oud, Rose, Amber, Musk, and Bakhoor — each a testament to heritage preserved in every drop.
            </p>
            <table width="100%" cellpadding="0" cellspacing="0">
              <tr><td align="center" style="padding:24px 0;">
                <a href="#" style="display:inline-block;background:#C49B3A;color:#0a0805;padding:14px 36px;text-decoration:none;letter-spacing:3px;font-size:12px;text-transform:uppercase;border-radius:4px;">Explore Collections</a>
              </td></tr>
            </table>
            <p style="margin:0;font-size:13px;color:#6a5a30;">
              For any assistance, our artisans are at your service:<br>
              <a href="mailto:{$support}" style="color:#C49B3A;text-decoration:none;">{$support}</a>
            </p>
          </td>
        </tr>
        <!-- Footer -->
        <tr>
          <td style="background:#0d0c06;padding:20px 40px;border-top:1px solid #2a2010;text-align:center;">
            <p style="margin:0;font-size:11px;color:#5a4a20;">
              &copy; {$companyName} &nbsp;&bull;&nbsp; Kuwait City, Kuwait<br>
              <a href="mailto:{$support}" style="color:#8a6a30;text-decoration:none;">{$support}</a>
            </p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>
HTML;
}

// ─────────────────────────────────────────────────────────────────────────────
// send_welcome_email
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Sends a welcome email. Fire-and-forget — quota failures are silently ignored.
 * Never queues.
 *
 * @return array{success:bool, quota_exceeded:bool, error:string|null}
 */
function send_welcome_email(string $email, string $toName): array
{
    try {
        $templateIdStr = get_email_setting('welcome_email_template_id', '');
        $templateId    = ($templateIdStr !== '') ? (int) $templateIdStr : null;

        $subject  = 'Welcome to ALFARAS Perfumes';
        $htmlBody = _build_welcome_html($toName);

        $templateParams = [];
        if ($templateId !== null) {
            $templateParams = ['NAME' => $toName];
        }

        $result = send_brevo_email($email, $toName, $subject, $htmlBody, null, $templateId, $templateParams);

        // Silently ignore quota failures — welcome email is non-critical
        return $result;

    } catch (Throwable $e) {
        trigger_error('send_welcome_email failed: ' . $e->getMessage());
        return ['success' => false, 'quota_exceeded' => false, 'error' => $e->getMessage()];
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// Password Reset Email HTML builder
// ─────────────────────────────────────────────────────────────────────────────

function _build_password_reset_html(string $toName, string $otp): string
{
    $safeOtp  = htmlspecialchars($otp,    ENT_QUOTES, 'UTF-8');
    $safeName = htmlspecialchars($toName, ENT_QUOTES, 'UTF-8');
    $support  = htmlspecialchars(get_email_setting('support_email', 'support@alfaras.in'), ENT_QUOTES, 'UTF-8');
    $logoHtml = _get_logo_html(80);

    return <<<HTML
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Reset Your ALFARAS Password</title>
</head>
<body style="margin:0;padding:0;background:#0a0805;font-family:Georgia,'Times New Roman',serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0a0805;padding:40px 20px;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#111009;border:1px solid #2a2010;border-radius:8px;overflow:hidden;">
        <!-- Header -->
        <tr>
          <td style="background:linear-gradient(135deg,#1a0a0a,#2a0a0a);padding:32px 40px;text-align:center;border-bottom:2px solid #C49B3A;">
            {$logoHtml}
            <p style="margin:0;font-size:11px;letter-spacing:6px;color:#C49B3A;text-transform:uppercase;">ALFARAS</p>
            <h1 style="margin:8px 0 0;font-size:22px;color:#e8d5a3;letter-spacing:2px;font-weight:normal;">Password Reset Request</h1>
          </td>
        </tr>
        <!-- Body -->
        <tr>
          <td style="padding:40px;">
            <p style="margin:0 0 16px;font-size:15px;color:#c8b87a;">Dear {$safeName},</p>
            <p style="margin:0 0 24px;font-size:14px;color:#8a7a50;line-height:1.6;">
              We received a request to reset your ALFARAS account password. Use the code below — it is valid for <strong style="color:#C49B3A;">5 minutes</strong> only.
            </p>
            <!-- OTP Code Block -->
            <table width="100%" cellpadding="0" cellspacing="0">
              <tr><td align="center" style="padding:8px 0 32px;">
                <div style="display:inline-block;background:#1e0808;border:2px solid #C49B3A;border-radius:6px;padding:20px 40px;">
                  <span style="font-size:38px;letter-spacing:12px;color:#C49B3A;font-family:'Courier New',monospace;font-weight:bold;">{$safeOtp}</span>
                </div>
              </td></tr>
            </table>
            <p style="margin:0 0 8px;font-size:13px;color:#6a5a30;">
              Enter this code on the password reset page to set your new password.
            </p>
            <p style="margin:0;font-size:13px;color:#6a5a30;">
              If you did not request a password reset, please contact us immediately at
              <a href="mailto:{$support}" style="color:#C49B3A;text-decoration:none;">{$support}</a>.
            </p>
          </td>
        </tr>
        <!-- Footer -->
        <tr>
          <td style="background:#0d0c06;padding:20px 40px;border-top:1px solid #2a2010;text-align:center;">
            <p style="margin:0;font-size:11px;color:#5a4a20;">
              &copy; ALFARAS Perfumes &nbsp;&bull;&nbsp; Kuwait City, Kuwait<br>
              <a href="mailto:{$support}" style="color:#8a6a30;text-decoration:none;">{$support}</a>
            </p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>
HTML;
}

// ─────────────────────────────────────────────────────────────────────────────
// send_password_reset_email
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Sends a password-reset OTP email immediately. Never queues.
 *
 * @return array{success:bool, quota_exceeded:bool, error:string|null}
 */
function send_password_reset_email(string $email, string $toName, string $otp): array
{
    try {
        $templateIdStr = get_email_setting('password_reset_template_id', '');
        $templateId    = ($templateIdStr !== '') ? (int) $templateIdStr : null;

        $subject  = 'Reset Your ALFARAS Password';
        $htmlBody = _build_password_reset_html($toName, $otp);

        $templateParams = [];
        if ($templateId !== null) {
            $templateParams = [
                'NAME' => $toName,
                'OTP'  => $otp,
            ];
        }

        return send_brevo_email($email, $toName, $subject, $htmlBody, null, $templateId, $templateParams);

    } catch (Throwable $e) {
        trigger_error('send_password_reset_email failed: ' . $e->getMessage());
        return ['success' => false, 'quota_exceeded' => false, 'error' => $e->getMessage()];
    }
}
