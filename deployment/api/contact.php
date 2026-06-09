<?php
declare(strict_types=1);

require __DIR__ . '/config.php';

$data = request_json();
$name = trim((string) ($data['name'] ?? ''));
$email = strtolower(trim((string) ($data['email'] ?? '')));
$subject = trim((string) ($data['subject'] ?? 'Other'));
$message = trim((string) ($data['message'] ?? ''));

if ($name === '' || !filter_var($email, FILTER_VALIDATE_EMAIL) || $message === '') {
    respond(['success' => false, 'message' => 'Name, email, and message are required.'], 422);
}

$stmt = db()->prepare('INSERT INTO contact_messages (name, email, subject, message) VALUES (?, ?, ?, ?)');
$stmt->execute([$name, $email, $subject, $message]);

respond(['success' => true]);

