<?php
declare(strict_types=1);

require __DIR__ . '/config.php';
// Chatbot active

// Rate Limiting: 10 queries per minute per session
check_rate_limit('chatbot', 10, 60);

$method = $_SERVER['REQUEST_METHOD'];

// Handle OPTIONS preflight request
if ($method === 'OPTIONS') {
    respond(['ok' => true]);
}

if ($method !== 'POST') {
    respond(['success' => false, 'message' => 'Method not allowed.'], 405);
}

// CSRF Verification
verify_csrf_token();

$data = request_json();
$messages = $data['messages'] ?? [];

if (!is_array($messages) || empty($messages)) {
    respond(['success' => false, 'message' => 'Invalid messages data.'], 400);
}

$last_msg = end($messages);
if (!is_array($last_msg) || ($last_msg['role'] ?? '') !== 'user' || empty($last_msg['content'])) {
    respond(['success' => false, 'message' => 'Last message must be a user query.'], 400);
}

$user_query = trim((string)$last_msg['content']);
if (mb_strlen($user_query) > 1000) {
    respond(['success' => false, 'message' => 'Message length cannot exceed 1000 characters.'], 400);
}

$sanitized_query = sanitize_input($user_query);

// Check if AI is enabled
$ai_enabled_env = getenv('AI_CHATBOT_ENABLED');
$ai_enabled = ($ai_enabled_env === false || strtolower(trim((string)$ai_enabled_env)) === 'true');

// Local FAQ/Cache Check
$local_response = null;

$query_lower = mb_strtolower($sanitized_query);

// 1. Shipping Keywords
if (preg_match('/\b(ship|delivery|shipping|deliver|how long|cost|courier|postage|dispatch)\b/i', $query_lower)) {
    $local_response = "We offer premium courier shipping across Kuwait (1-2 business days) for a flat rate of KWD 2.000, and free shipping for orders above KWD 15.000. International shipping to GCC countries takes 3-5 business days and costs KWD 5.000.";
}
// 2. Returns/Exchange Keywords
elseif (preg_match('/\b(return|refund|exchange|policy|replace|send back)\b/i', $query_lower)) {
    $local_response = "ALFARAS offers a 14-day return and exchange policy for unused, sealed products in their original packaging. Please contact our Royal Scribe customer support via WhatsApp at +965 1234 5678 to initiate a return.";
}
// 3. Coupons/Discounts
elseif (preg_match('/\b(coupon|discount|promo|code|offer|sale|promotion|reduction)\b/i', $query_lower)) {
    try {
        $stmt = db()->query('SELECT code, discount_type, discount_value, min_cart_amount FROM coupons WHERE is_active = 1 LIMIT 5');
        $coupons = $stmt->fetchAll();
        if (!empty($coupons)) {
            $c_list = [];
            foreach ($coupons as $c) {
                $val = $c['discount_type'] === 'percentage'
                    ? ((int)$c['discount_value']) . '%'
                    : format_kwd((int)$c['discount_value']);
                $min = (float)$c['min_cart_amount'] > 0
                    ? ' (Min purchase: ' . format_kwd((int)$c['min_cart_amount']) . ')'
                    : '';
                $c_list[] = "'" . $c['code'] . "' (" . $val . " off" . $min . ")";
            }
            $local_response = "You can use the following active coupon codes at checkout: " . implode(', ', $c_list) . ". Simply enter the code in your cart to apply the discount!";
        } else {
            $local_response = "We don't have any active coupon codes at this moment. Please keep an eye on our collections and social media for upcoming promotions!";
        }
    } catch (Throwable $e) {
        $local_response = "Try coupon code 'ROYAL10' for 10% off your order! Simply enter the code in your cart to apply the discount.";
    }
}
// 4. Contact/Support
elseif (preg_match('/\b(contact|support|whatsapp|phone|number|help|scribe|reach|email|chat|address|location|store)\b/i', $query_lower)) {
    $local_response = "You can reach the ALFARAS Royal Scribes via WhatsApp at +965 1234 5678, email us at support@alfarasperfumes.com, or submit a message through our Contact Us page. Our digital storefront is open 24/7!";
}
// 5. Collections
elseif (preg_match('/\b(collection|range|line|set)\b/i', $query_lower) && !preg_match('/\b(oud|musk|amber|floral|woody|citrus)\b/i', $query_lower)) {
    try {
        $stmt = db()->query('SELECT name, description FROM collections LIMIT 5');
        $collections = $stmt->fetchAll();
        if (!empty($collections)) {
            $col_list = [];
            foreach ($collections as $col) {
                $col_list[] = "**" . $col['name'] . "**: " . $col['description'];
            }
            $local_response = "ALFARAS features luxury collections including:\n" . implode("\n", $col_list) . "\nExplore them via our Collections menu!";
        } else {
            $local_response = "ALFARAS offers exquisite ranges including the Gold Collection (Oud & Amber), the Silver Collection (Musk & Floral), and our Signature Collection. Explore them via our Collections menu!";
        }
    } catch (Throwable $e) {
        $local_response = "ALFARAS offers exquisite ranges including the Gold Collection (Oud & Amber), the Silver Collection (Musk & Floral), and our Signature Collection. Explore them via our Collections menu!";
    }
}
// 6. Check single product exact/substring match
else {
    try {
        $stmt = db()->query('SELECT name, price, scent_family, topNotes, heartNotes, baseNotes, description FROM products WHERE is_active = 1');
        $products = $stmt->fetchAll();
        $matched = [];
        foreach ($products as $p) {
            if (mb_strpos($query_lower, mb_strtolower($p['name'])) !== false) {
                $matched[] = $p;
            }
        }
        if (count($matched) === 1) {
            $p = $matched[0];
            $top = implode(', ', json_decode($p['topNotes'] ?: '[]', true));
            $heart = implode(', ', json_decode($p['heartNotes'] ?: '[]', true));
            $base = implode(', ', json_decode($p['baseNotes'] ?: '[]', true));
            
            $notes_str = "";
            if ($top) $notes_str .= "Top: " . $top . ". ";
            if ($heart) $notes_str .= "Heart: " . $heart . ". ";
            if ($base) $notes_str .= "Base: " . $base . ". ";
            
            $local_response = "Let me share details about our **" . $p['name'] . "**:\n" .
                "- **Scent Family**: " . ($p['scent_family'] ?: 'Signature Blend') . "\n" .
                "- **Price**: KWD " . number_format((float)($p['price'] / 1000), 3) . "\n" .
                "- **Notes**: " . ($notes_str ?: 'Exquisite formulation') . "\n" .
                "- **Description**: " . $p['description'] . "\n" .
                "You can view and order it directly under our perfumes tab!";
        }
    } catch (Throwable $e) {
        // Suppress and continue to Gemini or general fallback
    }
}

if ($local_response !== null) {
    // Save log
    save_chat_log($sanitized_query, $local_response);
    respond(['success' => true, 'response' => $local_response]);
}

// If AI is disabled or API Key is missing, use FAQ/WhatsApp fallback
$api_key = getenv('GEMINI_API_KEY');
if (!$ai_enabled || empty($api_key)) {
    $fallback_response = "The ALFARAS Fragrance Advisor is currently operating in offline mode. For custom fragrance recommendations or order inquiries, please connect with our Royal Scribe via WhatsApp at +965 1234 5678.";
    save_chat_log($sanitized_query, $fallback_response);
    respond(['success' => true, 'response' => $fallback_response]);
}

// Build dynamic optimized product catalog context
$catalog_context = "";
try {
    $stmt = db()->query('SELECT name, price, scent_family, topNotes, heartNotes, baseNotes, description, stock FROM products WHERE is_active = 1');
    $all_products = $stmt->fetchAll();
    
    $summarized = [];
    foreach ($all_products as $p) {
        $mentions_prod = (mb_strpos($query_lower, mb_strtolower($p['name'])) !== false);
        $mentions_fam = (!empty($p['scent_family']) && mb_strpos($query_lower, mb_strtolower($p['scent_family'])) !== false);
        
        $family_kws = ['oud', 'musk', 'amber', 'floral', 'woody', 'citrus', 'rose', 'jasmine', 'sandalwood', 'vanilla'];
        $mentions_fam_kw = false;
        foreach ($family_kws as $kw) {
            if (mb_strpos($query_lower, $kw) !== false && !empty($p['scent_family']) && mb_strpos(mb_strtolower($p['scent_family']), $kw) !== false) {
                $mentions_fam_kw = true;
                break;
            }
        }
        
        if ($mentions_prod || $mentions_fam || $mentions_fam_kw) {
            // Full details for matched products
            $top = implode(', ', json_decode($p['topNotes'] ?: '[]', true));
            $heart = implode(', ', json_decode($p['heartNotes'] ?: '[]', true));
            $base = implode(', ', json_decode($p['baseNotes'] ?: '[]', true));
            $summarized[] = "- Product: {$p['name']}\n  Price: KWD " . number_format((float)($p['price'] / 1000), 3) . "\n  Scent Family: {$p['scent_family']}\n  Notes: Top: {$top}, Heart: {$heart}, Base: {$base}\n  Description: {$p['description']}\n  Status: " . ((int)$p['stock'] > 0 ? 'In Stock' : 'Out of Stock');
        } else {
            // Summary for unmatched products
            $summarized[] = "- Product: {$p['name']} (Price: KWD " . number_format((float)($p['price'] / 1000), 3) . ", Scent Family: " . ($p['scent_family'] ?: 'Signature') . ", Status: " . ((int)$p['stock'] > 0 ? 'In Stock' : 'Out of Stock') . ")";
        }
    }
    $catalog_context = implode("\n\n", $summarized);
} catch (Throwable $e) {
    // Continue with empty catalog context
}

// Build system instruction with boundaries
$system_instruction = "You are the ALFARAS AI Fragrance Advisor, a premium, luxury brand assistant.
Your style matches ALFARAS luxury branding: royal, sophisticated, and helpful.
You can ONLY answer questions related to: ALFARAS products, fragrance recommendations, collections, scent families (Oud, Musk, Amber, Floral, Woody, Citrus, etc.), shipping, delivery, returns, coupons, store policies, and product availability.
For unrelated questions, you must politely decline to answer, indicating that you are only qualified to assist with ALFARAS perfumes and store policies.
If the user asks about their specific account details, order status, or tracking a specific order, you must provide the WhatsApp redirection contact details: +965 1234 5678.
Do NOT make up facts. Answer based on the catalog context below.

Here is the current catalog context:
{$catalog_context}

Here are some store details:
- Shipping: KWD 2.000 flat rate across Kuwait, free for orders above KWD 15.000 (1-2 business days). GCC shipping is KWD 5.000 (3-5 business days).
- Returns: 14-day return and exchange policy for unused, sealed items in original packaging. Contact WhatsApp +965 1234 5678.
- Contact: WhatsApp +965 1234 5678, email: support@alfarasperfumes.com.";

// Prepare messages for Gemini format
$contents = [];
// Slice the last 6 messages to keep context window clean and cheap
$recent_messages = array_slice($messages, -6);
foreach ($recent_messages as $msg) {
    $role = $msg['role'] ?? 'user';
    if ($role === 'assistant' || $role === 'bot') {
        $role = 'model';
    }
    $contents[] = [
        'role' => $role,
        'parts' => [
            ['text' => sanitize_input($msg['content'] ?? '')]
        ]
    ];
}

$payload = [
    'contents' => $contents,
    'systemInstruction' => [
        'parts' => [
            ['text' => $system_instruction]
        ]
    ],
    'generationConfig' => [
        'temperature' => 0.3,
        'maxOutputTokens' => 800
    ]
];

$url = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=' . urlencode($api_key);

$ch = curl_init($url);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_POST, true);
curl_setopt($ch, CURLOPT_HTTPHEADER, [
    'Content-Type: application/json'
]);
curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($payload));
curl_setopt($ch, CURLOPT_TIMEOUT, 10);

$res = curl_exec($ch);
$http_code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

$gemini_response = "";
if ($http_code === 200 && $res) {
    $res_data = json_decode($res, true);
    $gemini_response = $res_data['candidates'][0]['content']['parts'][0]['text'] ?? '';
}

if (empty($gemini_response)) {
    $response = "The ALFARAS Fragrance Advisor is temporarily unavailable. For immediate assistance with your fragrance selection or order, please contact our Royal Scribes on WhatsApp at +965 1234 5678.";
} else {
    $response = $gemini_response;
}

save_chat_log($sanitized_query, $response);
respond(['success' => true, 'response' => $response]);

/**
 * Log chat interaction to database
 */
function save_chat_log(string $question, string $response): void
{
    try {
        $session_id = session_id();
        $user_id = $_SESSION['user']['id'] ?? null;
        $stmt = db()->prepare('INSERT INTO chatbot_logs (session_id, user_id, question, response) VALUES (?, ?, ?, ?)');
        $stmt->execute([$session_id, $user_id, $question, $response]);
    } catch (Throwable $e) {
        // Fail silently to prevent database errors from blocking response
    }
}
