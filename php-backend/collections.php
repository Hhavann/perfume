<?php
declare(strict_types=1);

require __DIR__ . '/config.php';

$method = $_SERVER['REQUEST_METHOD'];
$data = request_json();
$action = $_GET['action'] ?? $data['action'] ?? '';

// Handle OPTIONS preflight request
if ($method === 'OPTIONS') {
    respond(['ok' => true]);
}

try {
    // PUBLIC ACTION: Retrieve all collections
    if ($method === 'GET') {
        $id = $_GET['id'] ?? null;
        if ($id) {
            $stmt = db()->prepare('SELECT * FROM collections WHERE slug = ? LIMIT 1');
            $stmt->execute([(string)$id]);
            $col = $stmt->fetch();
            respond(['success' => (bool)$col, 'collection' => $col], $col ? 200 : 404);
        }

        $stmt = db()->query('SELECT * FROM collections ORDER BY id');
        respond(['success' => true, 'collections' => $stmt->fetchAll()]);
    }

    // WRITE OPERATIONS: Enforce Admin privileges
    verify_admin_session();

    if ($method === 'POST') {
        verify_csrf_token();

        $slug = trim((string)($data['slug'] ?? ''));
        $name = trim((string)($data['name'] ?? ''));
        $description = trim((string)($data['description'] ?? ''));
        $banner = trim((string)($data['banner'] ?? ''));

        if ($slug === '' || $name === '') {
            respond(['success' => false, 'message' => 'Slug and Name are required.'], 400);
        }

        // Standardize slug
        $slug = strtolower(preg_replace('/[^a-zA-Z0-9\-]/', '-', $slug));

        $stmt = db()->prepare('
            INSERT INTO collections (slug, name, description, banner)
            VALUES (?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE
                name = VALUES(name),
                description = VALUES(description),
                banner = VALUES(banner)
        ');
        $stmt->execute([$slug, $name, $description, $banner]);

        respond(['success' => true, 'message' => 'Collection saved successfully.', 'slug' => $slug]);
    }

    respond(['success' => false, 'message' => 'Method not supported.'], 405);
} catch (Throwable $e) {
    trigger_error("Collections API error: " . $e->getMessage() . " in " . $e->getFile() . " on line " . $e->getLine());
    respond(['success' => false, 'message' => 'Internal server error occurred.'], 500);
}
