<?php
declare(strict_types=1);

require __DIR__ . '/config.php';

echo "ALFARAS Asset Synchronization & Normalization Script\n";
echo "====================================================\n";

try {
    $db = db();
    
    // Explicit mappings for folder names that differ on disk vs initial seeds
    $folderOverrides = [
        2 => 'black-oud',
        3 => 'royal-oud',
        7 => 'desert-amber',
        8 => 'mystic-musk'
    ];

    foreach ($folderOverrides as $id => $newFolder) {
        $stmt = $db->prepare('UPDATE products SET folder_name = ? WHERE id = ?');
        $stmt->execute([$newFolder, $id]);
        echo "Applied folder override for product ID $id: folder_name = '$newFolder'\n";
    }

    // Retrieve all products
    $stmt = $db->query('SELECT id, name, collection_id, folder_name, image FROM products');
    $products = $stmt->fetchAll();

    $baseDir = __DIR__ . '/../assets/collections';

    // Database collection ID to disk folder name mapping
    $colDiskNames = [
        'oud' => 'royal-oud-collection',
        'amber' => 'desert-legacy-collection',
        'musk' => 'mystic-musk-collection',
        'rose' => 'rose-collection',
        'bakhoor' => 'bakhoor-collection'
    ];

    foreach ($products as $product) {
        $id = (int)$product['id'];
        $name = $product['name'];
        $collectionId = $product['collection_id'];
        $folderName = $product['folder_name'];

        if (empty($collectionId) || empty($folderName)) {
            echo "[-] Product ID {$id} ({$name}): Skipped (No collection or folder assigned)\n";
            continue;
        }

        // Slugify collection and folder names
        $colSlug = strtolower(preg_replace('/[^a-zA-Z0-9\-]/', '-', $collectionId));
        $folderSlug = strtolower(preg_replace('/[^a-zA-Z0-9\-]/', '-', $folderName));

        // Update database with normalized slug values if changed
        if ($colSlug !== $collectionId || $folderSlug !== $folderName) {
            $updateStmt = $db->prepare('UPDATE products SET collection_id = ?, folder_name = ? WHERE id = ?');
            $updateStmt->execute([$colSlug, $folderSlug, $id]);
            $collectionId = $colSlug;
            $folderName = $folderSlug;
        }

        // Map collection ID to actual disk folder name
        $colDisk = $colDiskNames[$collectionId] ?? $collectionId;
        $prodDir = $baseDir . '/' . $colDisk . '/' . $folderName;

        if (!is_dir($prodDir)) {
            echo "[!] Product ID {$id} ({$name}): Directory not found: 'assets/collections/{$colDisk}/{$folderName}' (Falling back to default placeholder)\n";
            
            // Fall back to default placeholder image
            $fallbackImage = '/api/image.php?path=placeholder.png';
            $updateStmt = $db->prepare('UPDATE products SET image = ?, gallery = ? WHERE id = ?');
            $updateStmt->execute([$fallbackImage, json_encode([]), $id]);
            continue;
        }

        echo "[+] Product ID {$id} ({$name}): Directory found. Scanning...\n";

        // Read and normalize files
        $files = scandir($prodDir);
        $coverFile = null;
        $galleryFiles = [];

        foreach ($files as $file) {
            if ($file === '.' || $file === '..') continue;
            
            $filePath = $prodDir . '/' . $file;
            if (!is_file($filePath)) continue;

            $ext = strtolower(pathinfo($file, PATHINFO_EXTENSION));
            $base = strtolower(pathinfo($file, PATHINFO_FILENAME));

            // Normalize cover image
            if (str_starts_with($base, 'cover')) {
                $normalName = 'cover.' . $ext;
                if ($file !== $normalName) {
                    if (@rename($filePath, $prodDir . '/' . $normalName)) {
                        echo "    Renamed '{$file}' -> '{$normalName}'\n";
                        $file = $normalName;
                    } else {
                        echo "    [Warning] Failed to rename '{$file}' to '{$normalName}'\n";
                    }
                }
                $coverFile = $file;
            }

            // Normalize gallery images
            if (str_starts_with($base, 'gallery')) {
                // Extract digit
                preg_match('/\d+/', $base, $matches);
                $num = !empty($matches) ? $matches[0] : '1';
                $normalName = 'gallery-' . $num . '.' . $ext;
                if ($file !== $normalName) {
                    if (@rename($filePath, $prodDir . '/' . $normalName)) {
                        echo "    Renamed '{$file}' -> '{$normalName}'\n";
                        $file = $normalName;
                    } else {
                        echo "    [Warning] Failed to rename '{$file}' to '{$normalName}'\n";
                    }
                }
                $galleryFiles[] = $file;
            }
        }

        // Cache URLs in DB
        $dbCoverUrl = '/api/image.php?path=placeholder.png';
        if ($coverFile) {
            $dbCoverUrl = '/api/image.php?path=' . $colDisk . '/' . $folderName . '/' . $coverFile;
        }

        $dbGalleryUrls = [];
        sort($galleryFiles);
        foreach ($galleryFiles as $gFile) {
            $dbGalleryUrls[] = '/api/image.php?path=' . $colDisk . '/' . $folderName . '/' . $gFile;
        }

        $updateStmt = $db->prepare('UPDATE products SET image = ?, gallery = ? WHERE id = ?');
        $updateStmt->execute([$dbCoverUrl, json_encode($dbGalleryUrls), $id]);

        echo "    Cached cover: {$dbCoverUrl}\n";
        echo "    Cached gallery (" . count($dbGalleryUrls) . " images)\n";
    }

    echo "====================================================\n";
    echo "Normalization and synchronization completed successfully.\n";

} catch (Throwable $e) {
    echo "Error: " . $e->getMessage() . "\n";
    exit(1);
}
