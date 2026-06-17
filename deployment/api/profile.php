<?php
declare(strict_types=1);

require __DIR__ . '/config.php';

verify_csrf_token();

$data = request_json();
$userId = (int) ($data['id'] ?? 0);

if ($userId <= 0) {
    respond(['success' => false, 'message' => 'Missing user id.'], 422);
}

// Session security check: ensure user is editing their own profile
if (empty($_SESSION['user']) || (int)$_SESSION['user']['id'] !== $userId) {
    respond(['success' => false, 'message' => 'Unauthorized profile access.'], 403);
}

$action = trim((string)($data['action'] ?? $_GET['action'] ?? ''));
if ($action === 'save_quiz') {
    $answers = $data['answers'] ?? null;
    $stmt = db()->prepare('UPDATE users SET quiz_answers = ? WHERE id = ?');
    $stmt->execute([$answers !== null ? json_encode($answers) : null, $userId]);
    
    // Fetch updated user row
    $stmt = db()->prepare('SELECT id, name, email, phone, is_admin, quiz_answers FROM users WHERE id = ?');
    $stmt->execute([$userId]);
    $user = $stmt->fetch();
    
    if ($user) {
        $_SESSION['user'] = public_user($user);
    }
    respond(['success' => true, 'user' => public_user($user)]);
}

$name = trim((string) ($data['name'] ?? ''));
$email = strtolower(trim((string) ($data['email'] ?? '')));
$phone = trim((string) ($data['phone'] ?? ''));
$currentPassword = (string) ($data['currentPassword'] ?? '');
$newPassword = (string) ($data['newPassword'] ?? '');

if ($name === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    respond(['success' => false, 'message' => 'Please enter a valid name and email address.'], 422);
}

// Ensure unique email check
$emailCheck = db()->prepare('SELECT id FROM users WHERE email = ? AND id != ?');
$emailCheck->execute([$email, $userId]);
if ($emailCheck->fetch()) {
    respond(['success' => false, 'message' => 'This email address is already in use.'], 422);
}

$updatePassword = false;
$newPasswordHash = '';
if ($currentPassword !== '' || $newPassword !== '') {
    if ($currentPassword === '' || $newPassword === '') {
        respond(['success' => false, 'message' => 'Both current and new passwords are required to change password.'], 422);
    }

    $pwStmt = db()->prepare('SELECT password_hash FROM users WHERE id = ?');
    $pwStmt->execute([$userId]);
    $userRow = $pwStmt->fetch();

    if (!$userRow || !password_verify($currentPassword, $userRow['password_hash'])) {
        respond(['success' => false, 'message' => 'Incorrect current password.'], 422);
    }

    if (strlen($newPassword) < 6) {
        respond(['success' => false, 'message' => 'New password must be at least 6 characters long.'], 422);
    }

    $newPasswordHash = password_hash($newPassword, PASSWORD_DEFAULT);
    $updatePassword = true;
}

if ($updatePassword) {
    $stmt = db()->prepare('UPDATE users SET name = ?, email = ?, phone = ?, password_hash = ? WHERE id = ?');
    $stmt->execute([
        sanitize_input($name),
        $email,
        sanitize_input($phone),
        $newPasswordHash,
        $userId,
    ]);
} else {
    $stmt = db()->prepare('UPDATE users SET name = ?, email = ?, phone = ? WHERE id = ?');
    $stmt->execute([
        sanitize_input($name),
        $email,
        sanitize_input($phone),
        $userId,
    ]);
}

$stmt = db()->prepare('SELECT id, name, email, phone, is_admin, quiz_answers FROM users WHERE id = ?');
$stmt->execute([$userId]);
$user = $stmt->fetch();

if ($user) {
    $_SESSION['user'] = public_user($user);
}

respond(['success' => true, 'user' => public_user($user)]);
