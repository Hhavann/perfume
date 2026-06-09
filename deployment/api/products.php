<?php
declare(strict_types=1);

require __DIR__ . '/config.php';

function decode_product(array $row): array
{
    foreach (['sizes', 'topNotes', 'heartNotes', 'baseNotes'] as $field) {
        $row[$field] = json_decode($row[$field] ?: '[]', true);
    }
    $row['id'] = (int) $row['id'];
    $row['price'] = (int) $row['price'];
    $row['rating'] = (float) $row['rating'];
    $row['reviews'] = (int) $row['reviews'];
    $row['isNew'] = (bool) $row['isNew'];
    return $row;
}

$brandId = $_GET['brandId'] ?? null;
$id = $_GET['id'] ?? null;

if ($id) {
    $stmt = db()->prepare('SELECT * FROM products WHERE id = ? LIMIT 1');
    $stmt->execute([(int) $id]);
    $product = $stmt->fetch();
    respond(['success' => (bool) $product, 'product' => $product ? decode_product($product) : null], $product ? 200 : 404);
}

if ($brandId) {
    $stmt = db()->prepare('SELECT * FROM products WHERE brandId = ? ORDER BY id');
    $stmt->execute([$brandId]);
} else {
    $stmt = db()->query('SELECT * FROM products ORDER BY id');
}

respond(['success' => true, 'products' => array_map('decode_product', $stmt->fetchAll())]);

