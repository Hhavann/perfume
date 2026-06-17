<?php
declare(strict_types=1);

/**
 * ALFARAS Perfumes — OTP Endpoint
 *
 * Actions (via ?action= query param or POST body):
 *   send_otp        — generate & send a 6-digit OTP
 *   verify_otp      — verify a submitted OTP
 *   reset_password  — set a new password after OTP verification
 *   check_verified  — check if OTP was already verified (GET only)
 */

require __DIR__ . '/config.php';
require __DIR__ . '/email_service.php';

$method = $_SERVER['REQUEST_METHOD'];
$data   = ($method === 'GET') ? $_GET : request_json();
$action = trim((string) ($_GET['action'] ?? $data['action'] ?? ''));

// ─────────────────────────────────────────────────────────────────────────────
// Action: send_otp
// ─────────────────────────────────────────────────────────────────────────────
if ($action === 'send_otp') {
    if ($method !== 'POST') {
        respond(['success' => false, 'message' => 'POST method required.'], 405);
    }

    // verify_csrf_token(); // Disabled for guest actions
    check_rate_limit('otp_send', 5, 60);

    $email   = strtolower(trim((string) ($data['email']   ?? '')));
    $purpose = trim((string) ($data['purpose'] ?? 'register'));

    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        respond(['success' => false, 'message' => 'A valid email address is required.'], 422);
    }

    $validPurposes = ['register', 'login', 'forgot_password'];
    if (!in_array($purpose, $validPurposes, true)) {
        respond(['success' => false, 'message' => 'Invalid OTP purpose.'], 422);
    }

    // ── Rate limit: max 3 OTP requests per email per hour ────────────────────
    $rateStmt = db()->prepare("
        SELECT COUNT(*) AS cnt
        FROM otp_verifications
        WHERE email = ? AND purpose = ? AND created_at >= DATE_SUB(NOW(), INTERVAL 60 MINUTE)
    ");
    $rateStmt->execute([$email, $purpose]);
    $rateRow = $rateStmt->fetch();
    if ((int) ($rateRow['cnt'] ?? 0) >= 3) {
        respond([
            'success' => false,
            'message' => 'Too many OTP requests. Please wait before requesting again.',
        ], 429);
    }

    // ── For login / forgot_password: verify user exists ──────────────────────
    if ($purpose === 'login' || $purpose === 'forgot_password') {
        $userStmt = db()->prepare('SELECT id, name FROM users WHERE email = ? LIMIT 1');
        $userStmt->execute([$email]);
        $existingUser = $userStmt->fetch();
        if (!$existingUser) {
            respond([
                'success' => false,
                'message' => 'No account found with this email address.',
            ], 404);
        }
        $recipientName = (string) $existingUser['name'];
    } else {
        // For register: accept any email
        $recipientName = explode('@', $email)[0];
        // Capitalise first char
        $recipientName = ucfirst($recipientName);
    }

    // ── Cleanup expired OTPs ─────────────────────────────────────────────────
    try {
        db()->exec("DELETE FROM otp_verifications WHERE expires_at < NOW()");
    } catch (Throwable $e) {
        // Non-fatal
    }

    // ── Generate 6-digit OTP ─────────────────────────────────────────────────
    $otp     = (string) str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
    $otpHash = hash('sha256', $otp);

    // ── Insert into otp_verifications ─────────────────────────────────────────
    $insertStmt = db()->prepare("
        INSERT INTO otp_verifications (email, otp_hash, purpose, expires_at)
        VALUES (?, ?, ?, DATE_ADD(NOW(), INTERVAL 5 MINUTE))
    ");
    $insertStmt->execute([$email, $otpHash, $purpose]);

    // ── Send email based on purpose ───────────────────────────────────────────
    if ($purpose === 'forgot_password') {
        $sendResult = send_password_reset_email($email, $recipientName, $otp);
    } else {
        $sendResult = send_otp_email($email, $recipientName, $otp, $purpose);
    }

    if (!$sendResult['success']) {
        // Email send failed — return appropriate error
        $errorMsg = 'OTP service is currently unavailable. Please login using your password or try again later.';
        if (!empty($sendResult['error'])) {
            $errorMsg .= ' Details: ' . $sendResult['error'];
        }
        respond([
            'success'        => false,
            'quota_exceeded' => $sendResult['quota_exceeded'] ?? false,
            'message'        => $errorMsg,
        ], 503);
    }

    respond([
        'success'    => true,
        'message'    => 'OTP sent to your email. Valid for 5 minutes.',
        'expires_in' => 300,
    ]);
}

// ─────────────────────────────────────────────────────────────────────────────
// Action: verify_otp
// ─────────────────────────────────────────────────────────────────────────────
if ($action === 'verify_otp') {
    $email   = strtolower(trim((string) ($data['email']   ?? '')));
    $otp     = trim((string) ($data['otp']     ?? ''));
    $purpose = trim((string) ($data['purpose'] ?? 'register'));

    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        respond(['success' => false, 'message' => 'A valid email address is required.'], 422);
    }
    if (!preg_match('/^\d{6}$/', $otp)) {
        respond(['success' => false, 'message' => 'OTP must be a 6-digit number.'], 422);
    }
    $validPurposes = ['register', 'login', 'forgot_password'];
    if (!in_array($purpose, $validPurposes, true)) {
        respond(['success' => false, 'message' => 'Invalid OTP purpose.'], 422);
    }

    // ── Fetch the latest non-expired, unverified OTP ──────────────────────────
    $fetchStmt = db()->prepare("
        SELECT id, otp_hash, attempts
        FROM otp_verifications
        WHERE email = ? AND purpose = ? AND verified = 0 AND expires_at > NOW()
        ORDER BY created_at DESC
        LIMIT 1
    ");
    $fetchStmt->execute([$email, $purpose]);
    $record = $fetchStmt->fetch();

    if (!$record) {
        respond(['success' => false, 'message' => 'Invalid or expired OTP.'], 401);
    }

    $recordId = (int) $record['id'];
    $attempts = (int) $record['attempts'];

    // ── Check attempt limit ───────────────────────────────────────────────────
    if ($attempts >= 5) {
        // Expire this OTP immediately
        $expireStmt = db()->prepare("UPDATE otp_verifications SET expires_at = NOW() WHERE id = ?");
        $expireStmt->execute([$recordId]);
        respond([
            'success' => false,
            'message' => 'Too many wrong attempts. Please request a new OTP.',
        ], 401);
    }

    // ── Compare hash ──────────────────────────────────────────────────────────
    $submittedHash = hash('sha256', $otp);
    if (!hash_equals($record['otp_hash'], $submittedHash)) {
        // Increment attempts
        $incStmt = db()->prepare("UPDATE otp_verifications SET attempts = attempts + 1 WHERE id = ?");
        $incStmt->execute([$recordId]);
        $remaining = 5 - ($attempts + 1);
        respond([
            'success' => false,
            'message' => 'Invalid OTP. ' . $remaining . ' attempt(s) remaining.',
        ], 401);
    }

    // ── OTP correct — mark as verified ───────────────────────────────────────
    $verifyStmt = db()->prepare("UPDATE otp_verifications SET verified = 1 WHERE id = ?");
    $verifyStmt->execute([$recordId]);

    // ── Cleanup old verified records older than 24 hours ─────────────────────
    try {
        db()->exec("DELETE FROM otp_verifications WHERE verified = 1 AND created_at < DATE_SUB(NOW(), INTERVAL 24 HOUR)");
    } catch (Throwable $e) {
        // Non-fatal
    }

    respond([
        'success' => true,
        'message' => 'OTP verified successfully.',
    ]);
}

// ─────────────────────────────────────────────────────────────────────────────
// Action: reset_password
// ─────────────────────────────────────────────────────────────────────────────
if ($action === 'reset_password') {
    if ($method !== 'POST') {
        respond(['success' => false, 'message' => 'POST method required.'], 405);
    }

    // verify_csrf_token(); // Disabled for guest actions

    $email       = strtolower(trim((string) ($data['email']       ?? '')));
    $otp         = trim((string) ($data['otp']         ?? ''));
    $newPassword = (string) ($data['newPassword'] ?? '');

    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        respond(['success' => false, 'message' => 'A valid email address is required.'], 422);
    }
    if (!preg_match('/^\d{6}$/', $otp)) {
        respond(['success' => false, 'message' => 'OTP must be a 6-digit number.'], 422);
    }
    if (strlen($newPassword) < 6) {
        respond(['success' => false, 'message' => 'New password must be at least 6 characters.'], 422);
    }

    // ── Find a verified OTP for forgot_password within last 10 minutes ────────
    $verifiedStmt = db()->prepare("
        SELECT id
        FROM otp_verifications
        WHERE email   = ?
          AND purpose = 'forgot_password'
          AND verified = 1
          AND created_at >= DATE_SUB(NOW(), INTERVAL 10 MINUTE)
        ORDER BY created_at DESC
        LIMIT 1
    ");
    $verifiedStmt->execute([$email]);
    $verifiedRecord = $verifiedStmt->fetch();

    if (!$verifiedRecord) {
        respond([
            'success' => false,
            'message' => 'OTP not verified. Please verify your OTP first.',
        ], 401);
    }

    $verifiedId = (int) $verifiedRecord['id'];

    // ── Update password ───────────────────────────────────────────────────────
    $passwordHash = password_hash($newPassword, PASSWORD_DEFAULT);
    $updateStmt   = db()->prepare("UPDATE users SET password_hash = ? WHERE email = ?");
    $updateStmt->execute([$passwordHash, $email]);

    if ($updateStmt->rowCount() === 0) {
        respond(['success' => false, 'message' => 'Account not found.'], 404);
    }

    // ── Delete the used OTP record ────────────────────────────────────────────
    $deleteStmt = db()->prepare("DELETE FROM otp_verifications WHERE id = ?");
    $deleteStmt->execute([$verifiedId]);

    respond([
        'success' => true,
        'message' => 'Password reset successfully. You can now log in with your new password.',
    ]);
}

// ─────────────────────────────────────────────────────────────────────────────
// Action: login_with_otp
// ─────────────────────────────────────────────────────────────────────────────
if ($action === 'login_with_otp') {
    if ($method !== 'POST') {
        respond(['success' => false, 'message' => 'POST method required.'], 405);
    }

    // verify_csrf_token(); // Disabled for guest actions
    check_rate_limit('otp_login', 10, 60);

    $email = strtolower(trim((string) ($data['email'] ?? '')));
    $otp   = trim((string) ($data['otp']     ?? ''));

    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        respond(['success' => false, 'message' => 'A valid email address is required.'], 422);
    }
    if (!preg_match('/^\d{6}$/', $otp)) {
        respond(['success' => false, 'message' => 'OTP must be a 6-digit number.'], 422);
    }

    // ── Verify user exists ───────────────────────────────────────────────────
    $userStmt = db()->prepare('SELECT * FROM users WHERE email = ? LIMIT 1');
    $userStmt->execute([$email]);
    $user = $userStmt->fetch();
    if (!$user) {
        respond(['success' => false, 'message' => 'No account found with this email address.'], 404);
    }

    // ── Fetch the latest non-expired, unverified OTP for login ──────────────
    $fetchStmt = db()->prepare("
        SELECT id, otp_hash, attempts
        FROM otp_verifications
        WHERE email = ? AND purpose = 'login' AND verified = 0 AND expires_at > NOW()
        ORDER BY created_at DESC
        LIMIT 1
    ");
    $fetchStmt->execute([$email]);
    $record = $fetchStmt->fetch();

    if (!$record) {
        respond(['success' => false, 'message' => 'Invalid or expired OTP.'], 401);
    }

    $recordId = (int) $record['id'];
    $attempts = (int) $record['attempts'];

    // ── Check attempt limit ───────────────────────────────────────────────────
    if ($attempts >= 5) {
        $expireStmt = db()->prepare("UPDATE otp_verifications SET expires_at = NOW() WHERE id = ?");
        $expireStmt->execute([$recordId]);
        respond([
            'success' => false,
            'message' => 'Too many wrong attempts. Please request a new OTP.',
        ], 401);
    }

    // ── Compare hash ──────────────────────────────────────────────────────────
    $submittedHash = hash('sha256', $otp);
    if (!hash_equals($record['otp_hash'], $submittedHash)) {
        $incStmt = db()->prepare("UPDATE otp_verifications SET attempts = attempts + 1 WHERE id = ?");
        $incStmt->execute([$recordId]);
        $remaining = 5 - ($attempts + 1);
        respond([
            'success' => false,
            'message' => 'Invalid OTP. ' . $remaining . ' attempt(s) remaining.',
        ], 401);
    }

    // ── OTP correct — mark as verified ───────────────────────────────────────
    $verifyStmt = db()->prepare("UPDATE otp_verifications SET verified = 1 WHERE id = ?");
    $verifyStmt->execute([$recordId]);

    // Establish session
    session_regenerate_id(true);
    $_SESSION['user'] = public_user($user);

    respond([
        'success' => true,
        'message' => 'Logged in successfully.',
        'user'    => public_user($user)
    ]);
}

// ─────────────────────────────────────────────────────────────────────────────
// Action: check_verified
// ─────────────────────────────────────────────────────────────────────────────
if ($action === 'check_verified') {
    if ($method !== 'GET') {
        respond(['success' => false, 'message' => 'GET method required.'], 405);
    }

    $email   = strtolower(trim((string) ($_GET['email']   ?? '')));
    $purpose = trim((string) ($_GET['purpose'] ?? 'register'));

    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        respond(['success' => false, 'message' => 'A valid email address is required.'], 422);
    }
    $validPurposes = ['register', 'login', 'forgot_password'];
    if (!in_array($purpose, $validPurposes, true)) {
        respond(['success' => false, 'message' => 'Invalid OTP purpose.'], 422);
    }

    // Check for a verified OTP within the last 10 minutes
    $checkStmt = db()->prepare("
        SELECT COUNT(*) AS cnt
        FROM otp_verifications
        WHERE email    = ?
          AND purpose  = ?
          AND verified = 1
          AND created_at >= DATE_SUB(NOW(), INTERVAL 10 MINUTE)
    ");
    $checkStmt->execute([$email, $purpose]);
    $checkRow = $checkStmt->fetch();

    respond([
        'success'  => true,
        'verified' => ((int) ($checkRow['cnt'] ?? 0)) > 0,
    ]);
}

// ─────────────────────────────────────────────────────────────────────────────
// Fallback — unknown action
// ─────────────────────────────────────────────────────────────────────────────
respond(['success' => false, 'message' => 'Unknown action: ' . htmlspecialchars($action)], 400);
