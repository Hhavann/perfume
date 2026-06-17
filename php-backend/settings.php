<?php
declare(strict_types=1);

/**
 * ALFARAS Perfumes — Settings Endpoint
 *
 * GET  /settings.php          → returns all settings as {key: value} object  (public read)
 * POST /settings.php          → update one or many settings (admin only)
 *
 * Payload for POST: { "company_name": "ALFARAS", "support_email": "..." }
 */

require __DIR__ . '/config.php';

// ── Helper: fetch a single setting ───────────────────────────────────────────
if (!function_exists('get_setting')) {
    function get_setting(string $key, string $default = ''): string
    {
        try {
            $stmt = db()->prepare('SELECT setting_value FROM settings WHERE setting_key = ? LIMIT 1');
            $stmt->execute([$key]);
            $row = $stmt->fetch();
            if ($row !== false && $row['setting_value'] !== null) {
                return (string) $row['setting_value'];
            }
        } catch (Throwable $e) {
            // Table may not exist yet — fall through to default
        }
        return $default;
    }
}

// ── Helper: fetch all settings as key→value map ───────────────────────────────
if (!function_exists('get_all_settings')) {
    function get_all_settings(): array
    {
        try {
            $stmt = db()->query('SELECT setting_key, setting_value FROM settings ORDER BY setting_key ASC');
            $rows = $stmt->fetchAll();
            $map  = [];
            foreach ($rows as $row) {
                $map[$row['setting_key']] = (string) ($row['setting_value'] ?? '');
            }
            return $map;
        } catch (Throwable $e) {
            return [];
        }
    }
}

// ── Router ────────────────────────────────────────────────────────────────────
$method = $_SERVER['REQUEST_METHOD'];

try {
    // ── GET: return all settings ──────────────────────────────────────────────
    if ($method === 'GET') {
        $settings = get_all_settings();
        respond(['success' => true, 'settings' => $settings]);
    }

    // ── POST: update settings (admin only) ────────────────────────────────────
    if ($method === 'POST') {
        verify_admin_session();
        verify_csrf_token();

        $data = request_json();

        if (empty($data) || !is_array($data)) {
            respond(['success' => false, 'message' => 'No settings provided.'], 400);
        }

        // Whitelist of allowed setting keys (prevents arbitrary key injection)
        $allowed_keys = [
            'store_name',
            'store_contact_phone',
            'support_email',
            'company_name',
            'company_address',
            'gst_number',
            'currency',
            'shipping_fee_default',
            'free_shipping_threshold',
            'cod_fee',
            'payment_methods_enabled',
            'verification_token_salt',
            'verification_log_max_age',
            'strict_tampering_level',
            'auto_archive_logs',
            'brevo_sender_email',
            'brevo_sender_name',
            'retry_interval_minutes',
            'max_retry_attempts',
            'otp_email_template_id',
            'welcome_email_template_id',
            'password_reset_template_id',
            'invoice_email_template_id',
            'order_confirm_template_id',
            'invoice_footer',
            'razorpay_key_id',
            'razorpay_key_secret',
            'notify_new_order',
            'notify_order_shipped',
            'notify_low_stock',
            'notify_contact_form',
        ];

        $upsert = db()->prepare("
            INSERT INTO settings (setting_key, setting_value)
            VALUES (:k, :v)
            ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)
        ");

        $updated = [];
        $skipped = [];

        foreach ($data as $key => $value) {
            $key = (string) $key;
            if (!in_array($key, $allowed_keys, true)) {
                $skipped[] = $key;
                continue;
            }
            $upsert->execute([
                ':k' => $key,
                ':v' => (string) $value,
            ]);
            $updated[] = $key;
        }

        respond([
            'success'  => true,
            'message'  => count($updated) . ' setting(s) updated.',
            'updated'  => $updated,
            'skipped'  => $skipped,
            'settings' => get_all_settings(),
        ]);
    }

    respond(['success' => false, 'message' => 'Method not supported.'], 405);

} catch (PDOException $e) {
    trigger_error('Settings DB error: ' . $e->getMessage());
    respond(['success' => false, 'message' => 'Database error while saving settings.'], 500);
}
