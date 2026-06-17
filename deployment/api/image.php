<?php
declare(strict_types=1);

// Single source of truth root assets directory path
$collectionsDir = realpath(__DIR__ . '/../assets/collections');
if (!$collectionsDir) {
    $collectionsDir = 'C:/Users/sribh/Desktop/perfume/assets/collections';
}
$assetsDir = realpath(__DIR__ . '/../assets');
if (!$assetsDir) {
    $assetsDir = 'C:/Users/sribh/Desktop/perfume/assets';
}

$reqPath = $_GET['path'] ?? '';

if (empty($reqPath)) {
    serve_placeholder();
}

// 1. Try to find in assets/collections
$targetFile = $collectionsDir . DIRECTORY_SEPARATOR . str_replace(['/', '\\'], DIRECTORY_SEPARATOR, $reqPath);
$realTarget = realpath($targetFile);

if (!($realTarget && str_starts_with($realTarget, $collectionsDir) && is_file($realTarget))) {
    // 2. Try to find in assets/ (parent directory)
    $targetFile = $assetsDir . DIRECTORY_SEPARATOR . str_replace(['/', '\\'], DIRECTORY_SEPARATOR, $reqPath);
    $realTarget = realpath($targetFile);
    if (!($realTarget && str_starts_with($realTarget, $assetsDir) && is_file($realTarget))) {
        $realTarget = null;
    }
}

if ($realTarget && is_file($realTarget)) {
    $ext = strtolower(pathinfo($realTarget, PATHINFO_EXTENSION));
    $mime = match($ext) {
        'png' => 'image/png',
        'jpg', 'jpeg' => 'image/jpeg',
        'gif' => 'image/gif',
        'webp' => 'image/webp',
        default => 'application/octet-stream'
    };
    
    header("Content-Type: $mime");
    header("Content-Length: " . (string)filesize($realTarget));
    // Cache headers for better performance
    header("Cache-Control: public, max-age=86400");
    readfile($realTarget);
    exit;
}

serve_placeholder();

function serve_placeholder(): void
{
    // Fallback image path in frontend public directory
    $placeholder = __DIR__ . '/../frontend/public/pink-bottle.png';
    if (file_exists($placeholder)) {
        header("Content-Type: image/png");
        header("Content-Length: " . (string)filesize($placeholder));
        readfile($placeholder);
        exit;
    }
    
    http_response_code(404);
    echo "Image not found.";
    exit;
}
