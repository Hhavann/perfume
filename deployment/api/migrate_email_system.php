<?php
declare(strict_types=1);

/**
 * ALFARAS Perfumes — Email System Migration
 * Run via CLI:     php migrate_email_system.php
 * Run via browser: http://your-domain/php-backend/migrate_email_system.php
 *
 * This script is idempotent — safe to run multiple times.
 */

// ── Bootstrap ────────────────────────────────────────────────────────────────
$isCLI = (PHP_SAPI === 'cli');

if (!$isCLI) {
    header('Content-Type: text/plain; charset=utf-8');
}

function print_line(string $msg): void
{
    echo $msg . (PHP_SAPI === 'cli' ? PHP_EOL : "<br>\n");
    if (PHP_SAPI !== 'cli') {
        ob_flush();
        flush();
    }
}

// ── Load config (gives us db() helper) ───────────────────────────────────────
require __DIR__ . '/config.php';

print_line('');
print_line('=== ALFARAS Email System Migration ===');
print_line('');

$pdo = db();

// ── 1. settings table ────────────────────────────────────────────────────────
print_line('[1/6] Creating `settings` table...');

$pdo->exec("
CREATE TABLE IF NOT EXISTS settings (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  setting_key   VARCHAR(100) NOT NULL UNIQUE,
  setting_value TEXT         NULL,
  updated_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
");

print_line('      OK: `settings` table ready.');

// ── 2. Seed default settings ─────────────────────────────────────────────────
print_line('[2/6] Seeding default settings...');

$defaults = [
    'brevo_sender_email'         => getenv('BREVO_SENDER_EMAIL') ?: 'treasury@alfaras.in',
    'brevo_sender_name'          => getenv('BREVO_SENDER_NAME')  ?: 'ALFARAS Perfumes',
    'support_email'              => 'support@alfaras.in',
    'company_name'               => 'ALFARAS Perfumes',
    'company_address'            => 'Kuwait City, Kuwait',
    'gst_number'                 => '',
    'invoice_footer'             => 'Thank you for choosing ALFARAS. For support, contact support@alfaras.in',
    'retry_interval_minutes'     => '15',
    'max_retry_attempts'         => '5',
    'otp_email_template_id'      => '',
    'welcome_email_template_id'  => '',
    'password_reset_template_id' => '',
    'invoice_email_template_id'  => '',
    'order_confirm_template_id'  => '',
];

$upsert = $pdo->prepare("
    INSERT INTO settings (setting_key, setting_value)
    VALUES (:k, :v)
    ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)
");

foreach ($defaults as $key => $value) {
    $upsert->execute([':k' => $key, ':v' => $value]);
    print_line('      OK: ' . $key . ' = ' . ($value !== '' ? $value : '(empty)'));
}

// ── 3. otp_verifications table ───────────────────────────────────────────────
print_line('[3/6] Creating `otp_verifications` table...');

$pdo->exec("
CREATE TABLE IF NOT EXISTS otp_verifications (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  email      VARCHAR(160) NOT NULL,
  otp_hash   VARCHAR(64)  NOT NULL,
  purpose    ENUM('register','login','forgot_password') NOT NULL DEFAULT 'register',
  expires_at DATETIME     NOT NULL,
  verified   TINYINT(1)   NOT NULL DEFAULT 0,
  attempts   INT          NOT NULL DEFAULT 0,
  created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_otp_email   (email),
  INDEX idx_otp_expires (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
");

print_line('      OK: `otp_verifications` table ready.');

// ── 4. email_queue table ─────────────────────────────────────────────────────
print_line('[4/6] Creating `email_queue` table...');

$pdo->exec("
CREATE TABLE IF NOT EXISTS email_queue (
  id                INT AUTO_INCREMENT PRIMARY KEY,
  user_id           INT          NULL,
  order_id          INT          NULL,
  email             VARCHAR(160) NOT NULL,
  to_name           VARCHAR(120) NOT NULL DEFAULT '',
  subject           VARCHAR(255) NOT NULL,
  html_body         LONGTEXT     NOT NULL,
  attachment_path   VARCHAR(500) NULL,
  status            ENUM('PENDING','SENT','FAILED','RETRYING') NOT NULL DEFAULT 'PENDING',
  retry_count       INT          NOT NULL DEFAULT 0,
  last_attempt_at   DATETIME     NULL,
  failure_reason    TEXT         NULL,
  created_at        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_eq_status (status),
  INDEX idx_eq_order  (order_id),
  FOREIGN KEY (user_id)  REFERENCES users(id)   ON DELETE SET NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id)  ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
");

print_line('      OK: `email_queue` table ready.');

// ── 5. ALTER TABLE orders — add email columns ─────────────────────────────────
print_line('[5/6] Altering `orders` table (adding email columns)...');

$orderAlterations = [
    [
        'column' => 'customer_email',
        'sql'    => "ALTER TABLE orders ADD COLUMN customer_email VARCHAR(160) NULL AFTER phone",
    ],
    [
        'column' => 'email_status',
        'sql'    => "ALTER TABLE orders ADD COLUMN email_status ENUM('NOT_SENT','PENDING','SENT','FAILED') NOT NULL DEFAULT 'NOT_SENT' AFTER status",
    ],
    [
        'column' => 'email_sent_at',
        'sql'    => "ALTER TABLE orders ADD COLUMN email_sent_at DATETIME NULL",
    ],
    [
        'column' => 'email_failure_reason',
        'sql'    => "ALTER TABLE orders ADD COLUMN email_failure_reason TEXT NULL",
    ],
];

foreach ($orderAlterations as $alt) {
    try {
        $pdo->exec($alt['sql']);
        print_line('      ADDED: orders.' . $alt['column']);
    } catch (PDOException $e) {
        // MySQL error 1060: Duplicate column name
        if (
            str_contains($e->getMessage(), 'Duplicate column') ||
            $e->getCode() === '42S21' ||
            (int) $e->getCode() === 1060
        ) {
            print_line('      SKIP:  orders.' . $alt['column'] . ' already exists.');
        } else {
            print_line('      ERROR: orders.' . $alt['column'] . ' — ' . $e->getMessage());
        }
    }
}

// ── 6. ALTER TABLE users — add verification columns ──────────────────────────
print_line('[6/6] Altering `users` table (adding email verification columns)...');

$userAlterations = [
    [
        'column' => 'email_verified',
        'sql'    => "ALTER TABLE users ADD COLUMN email_verified TINYINT(1) NOT NULL DEFAULT 0",
    ],
    [
        'column' => 'email_verified_at',
        'sql'    => "ALTER TABLE users ADD COLUMN email_verified_at DATETIME NULL",
    ],
];

foreach ($userAlterations as $alt) {
    try {
        $pdo->exec($alt['sql']);
        print_line('      ADDED: users.' . $alt['column']);
    } catch (PDOException $e) {
        if (
            str_contains($e->getMessage(), 'Duplicate column') ||
            $e->getCode() === '42S21' ||
            (int) $e->getCode() === 1060
        ) {
            print_line('      SKIP:  users.' . $alt['column'] . ' already exists.');
        } else {
            print_line('      ERROR: users.' . $alt['column'] . ' — ' . $e->getMessage());
        }
    }
}

// ── Done ─────────────────────────────────────────────────────────────────────
print_line('');
print_line('Migration complete!');
print_line('');
