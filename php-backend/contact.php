<?php
declare(strict_types=1);

require __DIR__ . '/config.php';

// Rate Limiting & CSRF Validation for public contact submissions
check_rate_limit('contact_submission', 5, 60);
verify_csrf_token();

$data = request_json();
$name = trim((string) ($data['name'] ?? ''));
$email = strtolower(trim((string) ($data['email'] ?? '')));
$subject = trim((string) ($data['subject'] ?? 'Other'));
$message = trim((string) ($data['message'] ?? ''));

if ($name === '' || !filter_var($email, FILTER_VALIDATE_EMAIL) || $message === '') {
    respond(['success' => false, 'message' => 'Please fill in all required fields with a valid email.'], 422);
}

$stmt = db()->prepare('INSERT INTO contact_messages (name, email, subject, message) VALUES (?, ?, ?, ?)');
$stmt->execute([
    sanitize_input($name),
    $email,
    sanitize_input($subject),
    sanitize_input($message)
]);

respond(['success' => true, 'message' => 'Your message was delivered to the Royal Scribes.']);
