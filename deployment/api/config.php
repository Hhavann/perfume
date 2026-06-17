<?php
declare(strict_types=1);

// Polyfill for getallheaders in CGI environments
if (!function_exists('getallheaders')) {
    function getallheaders(): array
    {
        $headers = [];
        foreach ($_SERVER as $name => $value) {
            if (str_starts_with($name, 'HTTP_')) {
                $key = str_replace(' ', '-', ucwords(strtolower(str_replace('_', ' ', substr($name, 5)))));
                $headers[$key] = $value;
            }
        }
        return $headers;
    }
}

// Custom .env loader
function load_env(): void
{
    $path = dirname(__DIR__) . '/.env';
    if (!file_exists($path)) {
        return;
    }
    $lines = file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    foreach ($lines as $line) {
        $line = trim($line);
        if (empty($line) || str_starts_with($line, '#')) {
            continue;
        }
        if (str_contains($line, '=')) {
            list($name, $value) = explode('=', $line, 2);
            $name = trim($name);
            $value = trim($value);
            // Handle quotes in value
            if (str_starts_with($value, '"') && str_ends_with($value, '"')) {
                $value = substr($value, 1, -1);
            } elseif (str_starts_with($value, "'") && str_ends_with($value, "'")) {
                $value = substr($value, 1, -1);
            }
            if (!array_key_exists($name, $_SERVER) && !array_key_exists($name, $_ENV)) {
                putenv("{$name}={$value}");
                $_ENV[$name] = $value;
                $_SERVER[$name] = $value;
            }
        }
    }
}
load_env();

// Database credentials constants
define('DB_HOST', getenv('DB_HOST') ?: '127.0.0.1');
define('DB_NAME', getenv('DB_NAME') ?: 'essencia');
define('DB_USER', getenv('DB_USER') ?: 'root');
define('DB_PASS', getenv('DB_PASS') !== false ? getenv('DB_PASS') : 'drowssap@333');

// Production-grade Security Headers
header("Content-Security-Policy: default-src 'self' https: data: 'unsafe-inline' 'unsafe-eval'; img-src 'self' https: data: blob:; connect-src 'self' https:;");
header("X-Frame-Options: SAMEORIGIN");
header("X-Content-Type-Options: nosniff");
header("Referrer-Policy: strict-origin-when-cross-origin");
if (getenv('FORCE_HTTPS') === 'true') {
    header("Strict-Transport-Security: max-age=31536000; includeSubDomains; preload");
}

// Session Security Configuration
if (session_status() === PHP_SESSION_NONE) {
    ini_set('session.cookie_httponly', '1');
    ini_set('session.cookie_secure', getenv('FORCE_HTTPS') === 'true' ? '1' : '0');
    ini_set('session.cookie_samesite', 'Lax');
    session_start();
}

// CSRF Token Generation
if (empty($_SESSION['csrf_token'])) {
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
}

// Expose CSRF Token in Header
header('X-CSRF-Token: ' . $_SESSION['csrf_token']);
header('Access-Control-Expose-Headers: X-CSRF-Token');

// CSRF verification check (applies to POST, PUT, DELETE)
function verify_csrf_token(): void
{
    $headers = getallheaders();
    $token = $headers['X-CSRF-Token'] ?? $headers['x-csrf-token'] ?? '';
    if (empty($token) || $token !== ($_SESSION['csrf_token'] ?? '')) {
        respond(['success' => false, 'message' => 'CSRF verification failed. Request untrusted.'], 403);
    }
}

// Error logging handler
function custom_error_handler(int $errno, string $errstr, string $errfile, int $errline): bool
{
    $log_dir = __DIR__ . '/logs';
    if (!is_dir($log_dir)) {
        mkdir($log_dir, 0755, true);
    }
    $message = "[" . date('Y-m-d H:i:s') . "] Error ($errno): $errstr in $errfile on line $errline" . PHP_EOL;
    file_put_contents($log_dir . '/app_error.log', $message, FILE_APPEND);
    return false; // bubble up standard handler if in dev mode
}
set_error_handler('custom_error_handler');

// Global Exception Handler
function custom_exception_handler(Throwable $e): void
{
    $log_dir = __DIR__ . '/logs';
    if (!is_dir($log_dir)) {
        mkdir($log_dir, 0755, true);
    }
    $message = "[" . date('Y-m-d H:i:s') . "] Exception: " . $e->getMessage() . PHP_EOL . $e->getTraceAsString() . PHP_EOL;
    file_put_contents($log_dir . '/app_error.log', $message, FILE_APPEND);
    respond(['success' => false, 'message' => 'Internal server error occurred.'], 500);
}
set_exception_handler('custom_exception_handler');

// Database PDO initializer
function db(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }
    $dsn = 'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4';
    $pdo = new PDO($dsn, DB_USER, DB_PASS, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);
    return $pdo;
}

// Currency helpers — amounts stored as fils (1 KWD = 1000 fils; 1 KWD ≈ 310 INR)
define('FILS_PER_KWD', 1000);
define('INR_PER_KWD', 310);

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

function parse_fils_setting(string $value, int $defaultFils): int
{
    $val = trim($value);
    if ($val === '') {
        return $defaultFils;
    }
    $num = (float) $val;
    if ($num <= 0) {
        return $defaultFils;
    }
    // Legacy KWD decimal values (e.g. "2.000") vs fils (e.g. "2000")
    if ($num < 1000) {
        return (int) round($num * FILS_PER_KWD);
    }
    return (int) round($num);
}

function format_kwd(int|float $fils): string
{
    return 'KWD ' . number_format(((int) $fils) / FILS_PER_KWD, 3);
}

function compute_shipping_fils(int $subtotal): int
{
    $threshold = parse_fils_setting(get_setting('free_shipping_threshold', '15000'), 15000);
    $fee = parse_fils_setting(get_setting('shipping_fee_default', '2000'), 2000);
    return $subtotal >= $threshold ? 0 : $fee;
}

// Response helper
if (!function_exists('respond')) {
    function respond(array $payload, int $status = 200): void
    {
        http_response_code($status);
        header('Content-Type: application/json; charset=utf-8');
        header('Access-Control-Allow-Origin: *');
        header('Access-Control-Allow-Headers: Content-Type, X-CSRF-Token');
        header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
        echo json_encode($payload, JSON_UNESCAPED_SLASHES);
        exit;
    }
}

// Parse request payload
function request_json(): array
{
    if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
        respond(['ok' => true]);
    }
    $raw = file_get_contents('php://input');
    $data = json_decode($raw ?: '{}', true);
    return is_array($data) ? $data : [];
}

// Sanitize inputs
function sanitize_input(string $data): string
{
    return htmlspecialchars(trim($data), ENT_QUOTES, 'UTF-8');
}

// Format public user structure
function public_user(array $user): array
{
    return [
        'id' => (int) $user['id'],
        'name' => $user['name'],
        'email' => $user['email'],
        'phone' => $user['phone'],
        'isAdmin' => (bool) $user['is_admin'],
        'quizAnswers' => !empty($user['quiz_answers']) ? json_decode((string)$user['quiz_answers'], true) : null,
    ];
}

// Verify user admin session
function verify_admin_session(): void
{
    if (empty($_SESSION['user']) || !$_SESSION['user']['isAdmin']) {
        respond(['success' => false, 'message' => 'Unauthorized access. Administrators only.'], 403);
    }
}

// Rate Limiter
function check_rate_limit(string $endpoint, int $limit = 30, int $seconds = 60): void
{
    $ip = $_SERVER['REMOTE_ADDR'] ?? '127.0.0.1';
    $now = time();
    
    // Use session-based tracking for simple distributed execution
    if (empty($_SESSION['rate_limits'][$endpoint])) {
        $_SESSION['rate_limits'][$endpoint] = [];
    }
    
    $_SESSION['rate_limits'][$endpoint] = array_filter(
        $_SESSION['rate_limits'][$endpoint],
        fn($ts) => $ts > ($now - $seconds)
    );
    
    if (count($_SESSION['rate_limits'][$endpoint]) >= $limit) {
        respond(['success' => false, 'message' => 'Too many requests. Please try again later.'], 429);
    }
    
    $_SESSION['rate_limits'][$endpoint][] = $now;
}

// Session inactivity timeout handler
if (!empty($_SESSION['last_activity']) && (time() - $_SESSION['last_activity'] > 1800)) {
    session_unset();
    session_destroy();
}
$_SESSION['last_activity'] = time();
