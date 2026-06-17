<?php
$message = "✦ ALFARAS ORDER

Customer Name:
Thiyanesh

Phone:
9940074546

Address:
6943, T N H B, CHENNAI 600077, Tamil Nadu - 600077

Products:
1. Anbar Al Dhabab
Size: 50 ml
Quantity: 1
Unit Price: KWD 16.500
Line Total: KWD 16.500

2. Anbar Al Dhabab
Size: 100 ml
Quantity: 1
Unit Price: KWD 30.000
Line Total: KWD 30.000

Coupon Applied:
None

Discount:
KWD 0.000

Subtotal:
KWD 46.500

Shipping:
KWD 0.000

Total:
KWD 46.500

Order ID:
#ALF72579262

Verification Token:
ALFARAS12345";

// Normalizations from admin.php
$message = str_replace(["\xc2\xa0", "\xe2\x80\xaf", "\u{00A0}", "\u{202F}"], ' ', $message);
$message = preg_replace('/(?:KWD|KD|د\.ك\.)\s*/ui', 'KWD ', $message);

$extract = static function (string $label) use ($message): ?string {
    // Try same-line match first: e.g. "Total: KWD 28.000"
    $patternSameLine = '/^\s*' . preg_quote($label, '/') . '\s*:\s*([^\s\r\n][^\r\n]*)/imu';
    if (preg_match($patternSameLine, $message, $match)) {
        return trim($match[1]);
    }
    // Try newline match: e.g. "Total:\nKWD 28.000"
    $patternNewLine = '/^\s*' . preg_quote($label, '/') . '\s*:\s*\R\s*([^\r\n]+)/imu';
    if (preg_match($patternNewLine, $message, $match)) {
        return trim($match[1]);
    }
    return null;
};

echo "Subtotal: " . var_export($extract('Subtotal'), true) . "\n";
echo "Shipping: " . var_export($extract('Shipping'), true) . "\n";
echo "Total: " . var_export($extract('Total'), true) . "\n";
echo "Discount: " . var_export($extract('Discount'), true) . "\n";
echo "Coupon Applied: " . var_export($extract('Coupon Applied'), true) . "\n";
