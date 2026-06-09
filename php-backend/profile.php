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

$name = trim((string) ($data['name'] ?? ''));
$email = strtolower(trim((string) ($data['email'] ?? '')));
$phone = trim((string) ($data['phone'] ?? ''));

if ($name === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    respond(['success' => false, 'message' => 'Please enter a valid name and email address.'], 422);
}

$stmt = db()->prepare('UPDATE users SET name = ?, email = ?, phone = ? WHERE id = ?');
$stmt->execute([
    sanitize_input($name),
    $email,
    sanitize_input($phone),
    $userId,
]);

$stmt = db()->prepare('SELECT id, name, email, phone, is_admin FROM users WHERE id = ?');
$stmt->execute([$userId]);
$user = $stmt->fetch();

if ($user) {
    $_SESSION['user'] = public_user($user);
}

respond(['success' => true, 'user' => public_user($user)]);
