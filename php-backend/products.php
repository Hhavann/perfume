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
    $row['mrp'] = (int) ($row['mrp'] ?? $row['price']);
    $row['stock'] = (int) ($row['stock'] ?? 10);
    $row['is_active'] = (bool) ($row['is_active'] ?? true);
    $row['rating'] = (float) $row['rating'];
    $row['reviews'] = (int) $row['reviews'];
    $row['isNew'] = (bool) $row['isNew'];
    $row['isLimited'] = (bool) ($row['isLimited'] ?? false);
    
    $row['collection_id'] = $row['collection_id'] ?? null;
    $row['scent_family'] = $row['scent_family'] ?? null;
    $row['folder_name'] = $row['folder_name'] ?? null;
    $row['gallery'] = json_decode($row['gallery'] ?: '[]', true);
    
    return $row;
}

$method = $_SERVER['REQUEST_METHOD'];
$isAdmin = !empty($_SESSION['user']) && $_SESSION['user']['isAdmin'];

// Handle preflight OPTIONS request
if ($method === 'OPTIONS') {
    respond(['ok' => true]);
}

if ($method === 'GET') {
    $id = $_GET['id'] ?? null;
    if ($id) {
        // Hide inactive products from public visitors
        $sql = $isAdmin 
            ? 'SELECT * FROM products WHERE id = ? LIMIT 1' 
            : 'SELECT * FROM products WHERE id = ? AND is_active = 1 LIMIT 1';
        $stmt = db()->prepare($sql);
        $stmt->execute([(int) $id]);
        $product = $stmt->fetch();
        respond([
            'success' => (bool) $product, 
            'product' => $product ? decode_product($product) : null
        ], $product ? 200 : 404);
    }

    $brandId = $_GET['brandId'] ?? null;
    $collectionId = $_GET['collectionId'] ?? null;
    $scentFamily = $_GET['scentFamily'] ?? null;

    $sql = $isAdmin 
        ? 'SELECT * FROM products WHERE 1=1' 
        : 'SELECT * FROM products WHERE is_active = 1';
    $params = [];

    if ($brandId) {
        $sql .= ' AND brandId = ?';
        $params[] = $brandId;
    }
    if ($collectionId) {
        $sql .= ' AND collection_id = ?';
        $params[] = $collectionId;
    }
    if ($scentFamily) {
        $sql .= ' AND scent_family LIKE ?';
        $params[] = '%' . $scentFamily . '%';
    }

    $sql .= ' ORDER BY id';
    $stmt = db()->prepare($sql);
    $stmt->execute($params);
    
    respond(['success' => true, 'products' => array_map('decode_product', $stmt->fetchAll())]);
}

// Write Operations Require Admin privileges
verify_admin_session();

if ($method === 'POST') {
    $data = request_json();
    $action = $_GET['action'] ?? $data['action'] ?? '';

    // Action: Restore soft-deleted product
    if ($action === 'restore') {
        $id = (int)$data['id'] ?? 0;
        if ($id <= 0) {
            respond(['success' => false, 'message' => 'Missing product ID.'], 400);
        }
        $stmt = db()->prepare('UPDATE products SET is_active = 1 WHERE id = ?');
        $stmt->execute([$id]);
        respond(['success' => true, 'message' => 'Product restored successfully.']);
    }

    if (empty($data['name']) || empty($data['chamber']) || empty($data['artifactCode'])) {
        respond(['success' => false, 'message' => 'Missing required fields (name, chamber, artifactCode)'], 400);
    }

    $name = $data['name'];
    $arabicName = $data['arabicName'] ?? '';
    $subtitle = $data['subtitle'] ?? '';
    $chamber = $data['chamber'];
    $brand = $data['brand'] ?? 'ALFARAS';
    $brandId = $data['brandId'] ?? 'alfaras';
    $artifactCode = $data['artifactCode'];
    $heritageYear = $data['heritageYear'] ?? '743 AH';
    $originRegion = $data['originRegion'] ?? '';
    
    $price = (int) ($data['price'] ?? 0);
    $mrp = (int) ($data['mrp'] ?? $price);
    $stock = (int) ($data['stock'] ?? 10);
    $is_active = (int) (!isset($data['is_active']) || (bool)$data['is_active']);
    
    $collection_id = !empty($data['collection_id']) ? trim((string)$data['collection_id']) : null;
    $scent_family = !empty($data['scent_family']) ? trim((string)$data['scent_family']) : null;
    $folder_name = !empty($data['folder_name']) ? trim((string)$data['folder_name']) : null;

    // Default fallbacks
    $image = $data['image'] ?? '/api/image.php?path=placeholder.png';
    $galleryArr = [];

    // Scan folder structure to validate and cache image URLs on save/update
    if (!empty($collection_id) && !empty($folder_name)) {
        // Standardize directory identifiers
        $collection_id = strtolower(preg_replace('/[^a-zA-Z0-9\-]/', '-', $collection_id));
        $folder_name = strtolower(preg_replace('/[^a-zA-Z0-9\-]/', '-', $folder_name));
        
        $prodDir = __DIR__ . '/../assets/collections/' . $collection_id . '/' . $folder_name;
        if (is_dir($prodDir)) {
            $files = scandir($prodDir);
            $discoveredGallery = [];
            
            foreach ($files as $file) {
                if ($file === '.' || $file === '..') continue;
                $ext = strtolower(pathinfo($file, PATHINFO_EXTENSION));
                $base = strtolower(pathinfo($file, PATHINFO_FILENAME));
                
                // Cover file
                if (str_starts_with($base, 'cover')) {
                    $normalName = 'cover.' . $ext;
                    if ($file !== $normalName) {
                        @rename($prodDir . '/' . $file, $prodDir . '/' . $normalName);
                        $file = $normalName;
                    }
                    $image = '/api/image.php?path=' . $collection_id . '/' . $folder_name . '/' . $file;
                }
                
                // Gallery files
                if (str_starts_with($base, 'gallery')) {
                    preg_match('/\d+/', $base, $nums);
                    $num = !empty($nums) ? $nums[0] : '1';
                    $normalName = 'gallery-' . $num . '.' . $ext;
                    if ($file !== $normalName) {
                        @rename($prodDir . '/' . $file, $prodDir . '/' . $normalName);
                        $file = $normalName;
                    }
                    $discoveredGallery[] = '/api/image.php?path=' . $collection_id . '/' . $folder_name . '/' . $file;
                }
            }
            sort($discoveredGallery);
            $galleryArr = $discoveredGallery;
        }
    }
    
    $gallery = json_encode($galleryArr);
    
    // Ensure sizes is JSON-encoded
    $sizesArray = $data['sizes'] ?? [];
    if (empty($sizesArray)) {
        $sizesArray = [['ml' => 50, 'mrp' => $mrp, 'price' => $price]];
    } else {
        foreach ($sizesArray as &$sz) {
            $sz['price'] = (int)($sz['price'] ?? 0);
            $sz['mrp'] = (int)($sz['mrp'] ?? $sz['price'] ?: $mrp);
        }
    }
    $sizes = json_encode($sizesArray);
    
    $concentration = $data['concentration'] ?? 'Pure Attar';
    $rating = (float) ($data['rating'] ?? 5.0);
    $reviews = (int) ($data['reviews'] ?? 0);
    $isNew = (int) (!empty($data['isNew']));
    $isLimited = (int) (!empty($data['isLimited']));
    $fragranceType = $data['fragranceType'] ?? $chamber;
    
    $topNotes = json_encode(is_array($data['topNotes'] ?? null) ? $data['topNotes'] : array_filter(array_map('trim', explode(',', (string)$data['topNotes'] ?? ''))));
    $heartNotes = json_encode(is_array($data['heartNotes'] ?? null) ? $data['heartNotes'] : array_filter(array_map('trim', explode(',', (string)$data['heartNotes'] ?? ''))));
    $baseNotes = json_encode(is_array($data['baseNotes'] ?? null) ? $data['baseNotes'] : array_filter(array_map('trim', explode(',', (string)$data['baseNotes'] ?? ''))));
    
    $description = $data['description'] ?? '';
    $perfumersChronicle = $data['perfumersChronicle'] ?? '';
    $arabicStory = $data['arabicStory'] ?? '';
    
    $sealColor = $data['sealColor'] ?? '';
    if (empty($sealColor)) {
        $colors = ['oud' => '#C49B3A', 'rose' => '#8B2252', 'amber' => '#C49B3A', 'musk' => '#7B7BAA', 'bakhoor' => '#6B5A2D'];
        $sealColor = $colors[$chamber] ?? '#C49B3A';
    }

    $id = isset($data['id']) ? (int) $data['id'] : null;

    if ($id) {
        verify_csrf_token();
        // Update product
        $stmt = db()->prepare('
            UPDATE products SET
                name = ?, arabicName = ?, subtitle = ?, chamber = ?, brand = ?, brandId = ?,
                artifactCode = ?, heritageYear = ?, originRegion = ?, price = ?, mrp = ?, stock = ?, sizes = ?,
                concentration = ?, rating = ?, reviews = ?, isNew = ?, isLimited = ?,
                fragranceType = ?, topNotes = ?, heartNotes = ?, baseNotes = ?, description = ?,
                perfumersChronicle = ?, arabicStory = ?, image = ?, sealColor = ?, is_active = ?,
                collection_id = ?, scent_family = ?, folder_name = ?, gallery = ?
            WHERE id = ?
        ');
        $stmt->execute([
            $name, $arabicName, $subtitle, $chamber, $brand, $brandId,
            $artifactCode, $heritageYear, $originRegion, $price, $mrp, $stock, $sizes,
            $concentration, $rating, $reviews, $isNew, $isLimited,
            $fragranceType, $topNotes, $heartNotes, $baseNotes, $description,
            $perfumersChronicle, $arabicStory, $image, $sealColor, $is_active,
            $collection_id, $scent_family, $folder_name, $gallery, $id
        ]);
        respond(['success' => true, 'message' => 'Artifact updated successfully']);
    } else {
        verify_csrf_token();
        // Insert product
        $stmt = db()->prepare('
            INSERT INTO products (
                name, arabicName, subtitle, chamber, brand, brandId,
                artifactCode, heritageYear, originRegion, price, mrp, stock, sizes,
                concentration, rating, reviews, isNew, isLimited,
                fragranceType, topNotes, heartNotes, baseNotes, description,
                perfumersChronicle, arabicStory, image, sealColor, is_active,
                collection_id, scent_family, folder_name, gallery
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ');
        $stmt->execute([
            $name, $arabicName, $subtitle, $chamber, $brand, $brandId,
            $artifactCode, $heritageYear, $originRegion, $price, $mrp, $stock, $sizes,
            $concentration, $rating, $reviews, $isNew, $isLimited,
            $fragranceType, $topNotes, $heartNotes, $baseNotes, $description,
            $perfumersChronicle, $arabicStory, $image, $sealColor, $is_active,
            $collection_id, $scent_family, $folder_name, $gallery
        ]);
        respond(['success' => true, 'message' => 'Artifact registered successfully', 'id' => db()->lastInsertId()]);
    }
}

if ($method === 'DELETE') {
    verify_csrf_token();
    $id = $_GET['id'] ?? null;
    if (!$id) {
        $id = $data['id'] ?? null;
    }

    if (!$id) {
        respond(['success' => false, 'message' => 'Missing artifact ID'], 400);
    }

    $stmt = db()->prepare('UPDATE products SET is_active = 0 WHERE id = ?');
    $stmt->execute([(int) $id]);
    respond(['success' => true, 'message' => 'Artifact hidden successfully']);
}

respond(['success' => false, 'message' => 'Method not supported.'], 405);
