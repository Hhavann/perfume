<?php
declare(strict_types=1);

require __DIR__ . '/config.php';

$data = request_json();
$userId = (int) ($data['id'] ?? 0);

if ($userId <= 0) {
    respond(['success' => false, 'message' => 'Missing user id.'], 422);
}

$stmt = db()->prepare('UPDATE users SET name = ?, email = ?, phone = ? WHERE id = ?');
$stmt->execute([
    trim((string) ($data['name'] ?? '')),
    strtolower(trim((string) ($data['email'] ?? ''))),
    trim((string) ($data['phone'] ?? '')),
    $userId,
]);

$stmt = db()->prepare('SELECT id, name, email, phone, is_admin FROM users WHERE id = ?');
$stmt->execute([$userId]);
$user = $stmt->fetch();

respond(['success' => true, 'user' => public_user($user)]);

