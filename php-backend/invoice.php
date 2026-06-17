<?php
declare(strict_types=1);

/**
 * ALFARAS Perfumes — Invoice Library
 *
 * NOT a standalone endpoint. Include after config.php:
 *   require __DIR__ . '/invoice.php';
 *
 * Provides:
 *   generate_invoice_pdf(int $orderId): ?string   — returns file path or null
 *   generate_invoice_html(int $orderId): string   — returns HTML string
 *
 * Also provides a self-contained MinimalPDF class (no external libs required).
 */

// =============================================================================
//  MinimalPDF — Pure-PHP PDF 1.4 Generator
//  Uses Helvetica (built-in PDF font, no embedding needed)
//  Supports basic Latin characters
// =============================================================================

class MinimalPDF
{
    // ── Configuration ─────────────────────────────────────────────────────────
    private float $pageWidth;
    private float $pageHeight;
    private float $unitPt;          // unit-to-points multiplier

    // ── State ─────────────────────────────────────────────────────────────────
    private float $x       = 0.0;
    private float $y       = 0.0;
    private int   $pageNum = 0;

    // ── Font state ────────────────────────────────────────────────────────────
    private string $fontFamily = 'Helvetica';
    private string $fontStyle  = '';    // '', 'B', 'I', 'BI'
    private int    $fontSize   = 10;

    // ── Color state (0–255) ───────────────────────────────────────────────────
    private string $fillColor = '1 1 1 rg';       // white fill
    private string $textColor = '0 0 0 rg';       // black text
    private string $drawColor = '0 0 0 RG';       // black stroke

    // ── Internal PDF building blocks ──────────────────────────────────────────
    /** @var string[] Raw PDF object strings, indexed 1-based */
    private array $objects = [];
    /** @var int[] Cross-reference table: object index → byte offset */
    private array $offsets = [];
    /** @var int[] Per-page content stream object IDs */
    private array $pageContentIds = [];
    /** @var int[] Page object IDs */
    private array $pageObjIds = [];
    /** @var string[] Per-page accumulated stream data */
    private array $pageStreams = [];
    /** @var int[] Font object IDs */
    private array $fontObjIds = [];

    private int $nextObjId = 1;

    // Font name → PDF resource name map
    private array $fontResourceNames = [
        'Helvetica'            => 'F1',
        'Helvetica-Bold'       => 'F2',
        'Helvetica-Oblique'    => 'F3',
        'Helvetica-BoldOblique'=> 'F4',
    ];

    // ── Margins ───────────────────────────────────────────────────────────────
    private float $marginLeft   = 15.0;
    private float $marginTop    = 15.0;
    private float $marginRight  = 15.0;
    private float $marginBottom = 15.0;

    /**
     * @param string $orientation 'P' (portrait) or 'L' (landscape)
     * @param string $unit        'mm' | 'pt' | 'cm' | 'in'
     * @param string $size        'A4' | 'Letter'
     */
    public function __construct(
        string $orientation = 'P',
        string $unit        = 'mm',
        string $size        = 'A4'
    ) {
        // Unit conversion to points
        $this->unitPt = match (strtolower($unit)) {
            'pt'    => 1.0,
            'cm'    => 72.0 / 2.54,
            'in'    => 72.0,
            default => 72.0 / 25.4, // mm
        };

        // Page size in user units
        [$w, $h] = match (strtoupper($size)) {
            'LETTER' => [215.9, 279.4],
            default  => [210.0, 297.0], // A4
        };

        if (strtoupper($orientation) === 'L') {
            [$w, $h] = [$h, $w];
        }

        $this->pageWidth  = $w;
        $this->pageHeight = $h;

        // Register the 4 Helvetica variants as font objects
        foreach ($this->fontResourceNames as $pdfName => $resName) {
            $id = $this->newObjId();
            $this->fontObjIds[$resName] = $id;
            $this->objects[$id]         = "<<\n/Type /Font\n/Subtype /Type1\n/BaseFont /{$pdfName}\n/Encoding /WinAnsiEncoding\n>>";
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Public API
    // ─────────────────────────────────────────────────────────────────────────

    public function AddPage(): void
    {
        // Save any previous page's stream
        if ($this->pageNum > 0) {
            $this->closePage();
        }

        $this->pageNum++;
        $this->pageStreams[$this->pageNum] = '';
        $this->x = $this->marginLeft;
        $this->y = $this->marginTop;

        // Reset colors & font in new page stream
        $this->emitColor();
    }

    public function SetFont(string $family, string $style = '', int $size = 10): void
    {
        $this->fontFamily = ($family !== '') ? $family : 'Helvetica';
        $this->fontStyle  = strtoupper($style);
        $this->fontSize   = $size;
        $this->emitFont();
    }

    public function SetFillColor(int $r, int $g, int $b): void
    {
        $this->fillColor = sprintf('%.4f %.4f %.4f rg', $r / 255, $g / 255, $b / 255);
        $this->emitColor();
    }

    public function SetTextColor(int $r, int $g, int $b): void
    {
        $this->textColor = sprintf('%.4f %.4f %.4f rg', $r / 255, $g / 255, $b / 255);
        $this->emitColor();
    }

    public function SetDrawColor(int $r, int $g, int $b): void
    {
        $this->drawColor = sprintf('%.4f %.4f %.4f RG', $r / 255, $g / 255, $b / 255);
        $this->emitColor();
    }

    public function SetLineWidth(float $width): void
    {
        $this->emit(sprintf('%.4f w', $this->u2pt($width)));
    }

    public function SetXY(float $x, float $y): void
    {
        $this->x = $x;
        $this->y = $y;
    }

    public function SetX(float $x): void
    {
        $this->x = $x;
    }

    public function SetY(float $y): void
    {
        $this->y = $y;
    }

    public function GetX(): float
    {
        return $this->x;
    }

    public function GetY(): float
    {
        return $this->y;
    }

    /**
     * Draw a single-line cell.
     *
     * @param float  $w      Cell width (0 = to right margin)
     * @param float  $h      Cell height
     * @param string $txt    Text to render
     * @param int    $border 0=none, 1=box, or string flags 'LRTB'
     * @param int    $ln     0=right, 1=newline, 2=below
     * @param string $align  'L'|'C'|'R'
     * @param bool   $fill   Fill background
     */
    public function Cell(
        float  $w,
        float  $h      = 0.0,
        string $txt     = '',
        int    $border  = 0,
        int    $ln      = 0,
        string $align   = 'L',
        bool   $fill    = false
    ): void {
        if ($w <= 0) {
            $w = $this->pageWidth - $this->marginRight - $this->x;
        }
        if ($h <= 0) {
            $h = $this->fontSize * 0.3528 * 1.4; // rough line height in mm
        }

        $xPt = $this->u2pt($this->x);
        $yPt = $this->u2pt($this->pageHeight - $this->y - $h);
        $wPt = $this->u2pt($w);
        $hPt = $this->u2pt($h);

        // ── Fill ──────────────────────────────────────────────────────────────
        if ($fill) {
            $this->emit($this->fillColor);
            $this->emit(sprintf('%.4f %.4f %.4f %.4f re f', $xPt, $yPt, $wPt, $hPt));
        }

        // ── Border ────────────────────────────────────────────────────────────
        if ($border === 1) {
            $this->emit($this->drawColor);
            $this->emit(sprintf('%.4f %.4f %.4f %.4f re S', $xPt, $yPt, $wPt, $hPt));
        }

        // ── Text ──────────────────────────────────────────────────────────────
        if ($txt !== '') {
            $txt    = $this->sanitizeText($txt);
            $txtPt  = $this->u2pt(strlen($txt) * $this->fontSize * 0.5);
            $lineH  = $this->u2pt($h);
            $fontSz = (float) $this->fontSize;

            // Horizontal alignment
            $textXPt = match (strtoupper($align)) {
                'C'     => $xPt + ($wPt - $txtPt) / 2,
                'R'     => $xPt + $wPt - $txtPt - $this->u2pt(1),
                default => $xPt + $this->u2pt(1),
            };

            // Baseline: ascender ≈ 0.8 × font size in pt
            $baselinePt = $yPt + ($lineH - $fontSz) / 2 + $fontSz * 0.2;

            $this->emit($this->textColor);
            $this->emit('BT');
            $this->emitFont();
            $this->emit(sprintf('%.4f %.4f Td', $textXPt, $baselinePt));
            $this->emit(sprintf('(%s) Tj', $this->escapePdfString($txt)));
            $this->emit('ET');
        }

        // ── Advance cursor ────────────────────────────────────────────────────
        if ($ln === 1) {
            $this->x  = $this->marginLeft;
            $this->y += $h;
        } elseif ($ln === 2) {
            $this->y += $h;
        } else {
            $this->x += $w;
        }
    }

    /**
     * Multi-line cell with automatic word-wrap.
     */
    public function MultiCell(
        float  $w,
        float  $h,
        string $txt,
        int    $border = 0,
        string $align  = 'J',
        bool   $fill   = false
    ): void {
        if ($w <= 0) {
            $w = $this->pageWidth - $this->marginRight - $this->x;
        }

        $lines = $this->wrapText($txt, $w);
        foreach ($lines as $line) {
            $this->Cell($w, $h, $line, 0, 1, $align, $fill);
        }
    }

    public function Ln(float $h = 0.0): void
    {
        $this->x  = $this->marginLeft;
        $this->y += ($h > 0 ? $h : ($this->fontSize * 0.3528 * 1.4));
    }

    public function Line(float $x1, float $y1, float $x2, float $y2): void
    {
        $this->emit($this->drawColor);
        $this->emit(sprintf(
            '%.4f %.4f m %.4f %.4f l S',
            $this->u2pt($x1),
            $this->u2pt($this->pageHeight - $y1),
            $this->u2pt($x2),
            $this->u2pt($this->pageHeight - $y2)
        ));
    }

    /**
     * Draw a rectangle.
     *
     * @param string $style 'F'=fill, 'S'=stroke, 'DF'=fill+stroke, ''=stroke
     */
    public function Rect(float $x, float $y, float $w, float $h, string $style = ''): void
    {
        $xPt = $this->u2pt($x);
        $yPt = $this->u2pt($this->pageHeight - $y - $h);
        $wPt = $this->u2pt($w);
        $hPt = $this->u2pt($h);

        $op = match (strtoupper($style)) {
            'F'     => 'f',
            'DF', 'FD' => 'B',
            default => 'S',
        };

        if (str_contains(strtoupper($style), 'F')) {
            $this->emit($this->fillColor);
        } else {
            $this->emit($this->drawColor);
        }
        $this->emit(sprintf('%.4f %.4f %.4f %.4f re %s', $xPt, $yPt, $wPt, $hPt, $op));
    }

    /**
     * Finalize and return the binary PDF string.
     */
    public function Output(): string
    {
        if ($this->pageNum === 0) {
            return '';
        }
        // Close the last open page
        $this->closePage();

        // ── Build catalog, page tree, content objects ─────────────────────────
        $pageObjIds    = [];
        $contentObjIds = [];

        foreach ($this->pageStreams as $pNum => $stream) {
            $contentId = $this->newObjId();
            $contentObjIds[$pNum] = $contentId;
            $this->objects[$contentId] = "<<\n/Length " . strlen($stream) . "\n>>\nstream\n" . $stream . "endstream";
        }

        foreach ($this->pageStreams as $pNum => $stream) {
            $pageId = $this->newObjId();
            $pageObjIds[$pNum] = $pageId;
        }

        // Pages (parent) object
        $pagesId = $this->newObjId();

        // Fill in page objects (need pagesId first)
        $wPt = $this->u2pt($this->pageWidth);
        $hPt = $this->u2pt($this->pageHeight);

        // Build font resources string
        $fontResources = '';
        foreach ($this->fontObjIds as $resName => $fObjId) {
            $fontResources .= "/{$resName} {$fObjId} 0 R\n";
        }

        foreach ($this->pageStreams as $pNum => $stream) {
            $pageId    = $pageObjIds[$pNum];
            $contentId = $contentObjIds[$pNum];
            $this->objects[$pageId] = "<<\n"
                . "/Type /Page\n"
                . "/Parent {$pagesId} 0 R\n"
                . "/MediaBox [0 0 {$wPt} {$hPt}]\n"
                . "/Resources <<\n"
                . "  /Font <<\n"
                . "    {$fontResources}  >>\n"
                . ">>\n"
                . "/Contents {$contentId} 0 R\n"
                . ">>";
        }

        // Pages object
        $kidsStr = implode(' 0 R ', array_values($pageObjIds)) . ' 0 R';
        $this->objects[$pagesId] = "<<\n"
            . "/Type /Pages\n"
            . "/Kids [{$kidsStr}]\n"
            . "/Count " . count($this->pageStreams) . "\n"
            . ">>";

        // Catalog object
        $catalogId = $this->newObjId();
        $this->objects[$catalogId] = "<<\n/Type /Catalog\n/Pages {$pagesId} 0 R\n>>";

        // ── Assemble PDF ──────────────────────────────────────────────────────
        $pdf = "%PDF-1.4\n";
        $pdf .= "%\xe2\xe3\xcf\xd3\n"; // binary comment (marks file as binary)

        $maxId = max(array_keys($this->objects));
        for ($i = 1; $i <= $maxId; $i++) {
            if (!isset($this->objects[$i])) {
                continue;
            }
            $this->offsets[$i] = strlen($pdf);
            $pdf .= "{$i} 0 obj\n" . $this->objects[$i] . "\nendobj\n";
        }

        $xrefOffset = strlen($pdf);

        // Cross-reference table
        $pdf .= "xref\n0 " . ($maxId + 1) . "\n";
        $pdf .= "0000000000 65535 f \n";
        for ($i = 1; $i <= $maxId; $i++) {
            if (isset($this->offsets[$i])) {
                $pdf .= sprintf("%010d 00000 n \n", $this->offsets[$i]);
            } else {
                $pdf .= "0000000000 65535 f \n";
            }
        }

        $pdf .= "trailer\n<<\n/Size " . ($maxId + 1) . "\n/Root {$catalogId} 0 R\n>>\n";
        $pdf .= "startxref\n{$xrefOffset}\n%%EOF\n";

        return $pdf;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Private helpers
    // ─────────────────────────────────────────────────────────────────────────

    private function newObjId(): int
    {
        return $this->nextObjId++;
    }

    /** Convert user units → PDF points */
    private function u2pt(float $v): float
    {
        return round($v * $this->unitPt, 4);
    }

    private function emitFont(): void
    {
        $variant = match ($this->fontStyle) {
            'B'     => 'Helvetica-Bold',
            'I'     => 'Helvetica-Oblique',
            'BI','IB'=> 'Helvetica-BoldOblique',
            default => 'Helvetica',
        };
        $resName = $this->fontResourceNames[$variant] ?? 'F1';
        // Emit only to stream; font objects already registered in constructor
        $this->emit("/{$resName} {$this->fontSize} Tf");
    }

    private function emitColor(): void
    {
        // Colors are emitted lazily inside Cell/Rect; this just primes state.
        // Nothing to emit here — emit is called in-context.
    }

    private function emit(string $op): void
    {
        if ($this->pageNum <= 0) {
            return;
        }
        $this->pageStreams[$this->pageNum] .= $op . "\n";
    }

    private function closePage(): void
    {
        // Nothing special needed; stream already accumulated.
    }

    /** Sanitize text: strip non-Latin chars, convert to WinAnsi-safe bytes */
    private function sanitizeText(string $txt): string
    {
        // Convert UTF-8 to ISO-8859-1 (WinAnsi-ish), replacing unknowns with '?'
        return iconv('UTF-8', 'ISO-8859-1//TRANSLIT//IGNORE', $txt) ?: $txt;
    }

    /** Escape a PDF string (content between parentheses) */
    private function escapePdfString(string $s): string
    {
        return str_replace(
            ['\\', '(', ')', "\r", "\n"],
            ['\\\\', '\(', '\)', '\r', '\n'],
            $s
        );
    }

    /**
     * Naive word-wrap: splits text into lines that fit within $maxWidthMm.
     * Approximation: average char width ≈ fontSize × 0.5 pt → mm.
     */
    private function wrapText(string $txt, float $maxWidthMm): array
    {
        $charWidthMm = $this->fontSize * 0.5 / $this->unitPt;
        $maxChars    = max(1, (int) ($maxWidthMm / $charWidthMm));

        $lines  = [];
        $paragraphs = explode("\n", $txt);
        foreach ($paragraphs as $para) {
            $words = explode(' ', $para);
            $line  = '';
            foreach ($words as $word) {
                $test = $line === '' ? $word : $line . ' ' . $word;
                if (strlen($test) <= $maxChars) {
                    $line = $test;
                } else {
                    if ($line !== '') {
                        $lines[] = $line;
                    }
                    // If single word exceeds max, hard-break it
                    while (strlen($word) > $maxChars) {
                        $lines[] = substr($word, 0, $maxChars);
                        $word    = substr($word, $maxChars);
                    }
                    $line = $word;
                }
            }
            if ($line !== '') {
                $lines[] = $line;
            }
        }

        return $lines ?: [''];
    }
}

// =============================================================================
//  Invoice directory bootstrap
// =============================================================================

function _invoice_dir(): string
{
    $dir = __DIR__ . '/invoices';
    if (!is_dir($dir)) {
        mkdir($dir, 0755, true);
    }
    return $dir;
}

// =============================================================================
//  generate_invoice_pdf
// =============================================================================

/**
 * Generates an invoice PDF for an order, saves it to php-backend/invoices/,
 * and returns the file path. Returns null on failure.
 */
function generate_invoice_pdf(int $orderId): ?string
{
    try {
        // ── Fetch order ───────────────────────────────────────────────────────
        $orderStmt = db()->prepare("
            SELECT o.*,
                   COALESCE(o.sale_date, o.created_at) AS effective_date
            FROM orders o
            WHERE o.id = ?
            LIMIT 1
        ");
        $orderStmt->execute([$orderId]);
        $order = $orderStmt->fetch();

        if (!$order) {
            return null;
        }

        // ── Fetch order items ─────────────────────────────────────────────────
        $itemsStmt = db()->prepare("
            SELECT oi.product_name, oi.size_ml, oi.quantity, oi.price
            FROM order_items oi
            WHERE oi.order_id = ?
            ORDER BY oi.id ASC
        ");
        $itemsStmt->execute([$orderId]);
        $items = $itemsStmt->fetchAll();

        // ── Fetch settings ────────────────────────────────────────────────────
        $companyName    = get_email_setting('company_name',    'ALFARAS Perfumes');
        $companyAddress = get_email_setting('company_address', 'Kuwait City, Kuwait');
        $invoiceFooter  = get_email_setting('invoice_footer',  'Thank you for choosing ALFARAS.');
        $supportEmail   = get_email_setting('support_email',   'support@alfaras.in');

        // ── Derived values ────────────────────────────────────────────────────
        $orderCode   = (string) ($order['order_code']     ?? 'N/A');
        $orderDate   = date('d M Y', strtotime((string) ($order['effective_date'] ?? '')));
        $custName    = (string) ($order['customer_name'] ?? '');
        $custEmail   = (string) ($order['customer_email'] ?? '');
        $custPhone   = (string) ($order['phone']         ?? '');
        $custAddress = trim(implode(', ', array_filter([
            $order['address'] ?? '',
            $order['city']    ?? '',
            $order['state']   ?? '',
            $order['pincode'] ?? '',
        ])));
        $subtotal        = (int) ($order['subtotal']        ?? 0);
        $shipping        = (int) ($order['shipping']        ?? 0);
        $couponDiscount  = (int) ($order['coupon_discount'] ?? 0);
        $total           = (int) ($order['total']           ?? 0);
        $paymentMethod   = (string) ($order['payment_method'] ?? '');

        // Amounts in KWD (stored as fils, 1 KWD = 1000 fils)
        $fmt = fn(int $v): string => number_format($v / 1000, 3) . ' KWD';

        // ── PDF ───────────────────────────────────────────────────────────────
        $pdf = new MinimalPDF('P', 'mm', 'A4');
        $pdf->AddPage();

        $pageW    = 210.0;
        $marginL  = 15.0;
        $marginR  = 15.0;
        $contentW = $pageW - $marginL - $marginR;

        // ── Gold header band ──────────────────────────────────────────────────
        $pdf->SetFillColor(196, 155, 58);  // #C49B3A
        $pdf->Rect($marginL, 10, $contentW, 18, 'F');

        $pdf->SetTextColor(10, 8, 5);      // near-black on gold
        $pdf->SetFont('Helvetica', 'B', 16);
        $pdf->SetXY($marginL, 13);
        $pdf->Cell($contentW, 8, $companyName, 0, 0, 'C', false);

        $pdf->SetFont('Helvetica', '', 8);
        $pdf->SetXY($marginL, 21);
        $pdf->Cell($contentW, 5, $companyAddress . '  |  ' . $supportEmail, 0, 1, 'C', false);

        // ── Invoice title ─────────────────────────────────────────────────────
        $pdf->SetTextColor(0, 0, 0);
        $pdf->SetFont('Helvetica', 'B', 13);
        $pdf->SetXY($marginL, 34);
        $pdf->Cell($contentW, 8, 'INVOICE', 0, 1, 'C', false);

        // ── Invoice metadata ──────────────────────────────────────────────────
        $pdf->SetFont('Helvetica', '', 9);
        $pdf->SetXY($marginL, 44);
        $pdf->Cell(90, 6, 'Invoice #:  ' . $orderCode, 0, 0, 'L', false);
        $pdf->Cell(90, 6, 'Date:  ' . $orderDate, 0, 1, 'R', false);

        $pdf->SetXY($marginL, 50);
        $pdf->Cell(90, 6, 'Payment:  ' . $paymentMethod, 0, 0, 'L', false);
        $pdf->Cell(90, 6, 'Status:  ' . ($order['status'] ?? ''), 0, 1, 'R', false);

        // ── Divider ───────────────────────────────────────────────────────────
        $pdf->SetDrawColor(196, 155, 58);
        $pdf->SetLineWidth(0.5);
        $y = $pdf->GetY() + 4;
        $pdf->Line($marginL, $y, $pageW - $marginR, $y);

        // ── Customer details ──────────────────────────────────────────────────
        $pdf->SetDrawColor(0, 0, 0);
        $pdf->SetFont('Helvetica', 'B', 9);
        $pdf->SetXY($marginL, $y + 4);
        $pdf->Cell($contentW, 6, 'Bill To:', 0, 1, 'L', false);

        $pdf->SetFont('Helvetica', '', 9);
        $pdf->SetXY($marginL, $pdf->GetY());
        $pdf->Cell($contentW, 5, $custName, 0, 1, 'L', false);

        if ($custEmail !== '') {
            $pdf->SetXY($marginL, $pdf->GetY());
            $pdf->Cell($contentW, 5, $custEmail, 0, 1, 'L', false);
        }
        if ($custPhone !== '') {
            $pdf->SetXY($marginL, $pdf->GetY());
            $pdf->Cell($contentW, 5, $custPhone, 0, 1, 'L', false);
        }
        if ($custAddress !== '') {
            $pdf->SetXY($marginL, $pdf->GetY());
            $pdf->MultiCell($contentW, 5, $custAddress, 0, 'L', false);
        }

        // ── Items table header ────────────────────────────────────────────────
        $tableY = $pdf->GetY() + 6;
        $pdf->SetFillColor(30, 21, 8);
        $pdf->SetTextColor(196, 155, 58);
        $pdf->SetFont('Helvetica', 'B', 9);
        $pdf->SetXY($marginL, $tableY);

        // Column widths: Product | Size | Qty | Unit Price | Total
        $colW = [80, 20, 15, 35, 30];
        $headers = ['Product', 'Size', 'Qty', 'Unit Price', 'Total'];
        foreach ($headers as $i => $hdr) {
            $pdf->Cell($colW[$i], 7, $hdr, 0, 0, ($i === 0 ? 'L' : 'C'), true);
        }
        $pdf->Ln(7);

        // ── Items rows ────────────────────────────────────────────────────────
        $pdf->SetTextColor(0, 0, 0);
        $pdf->SetFont('Helvetica', '', 9);
        $rowFill = false;

        foreach ($items as $item) {
            $rowFill = !$rowFill;
            if ($rowFill) {
                $pdf->SetFillColor(245, 240, 228);
            } else {
                $pdf->SetFillColor(255, 255, 255);
            }

            $lineTotal = (int) $item['price'] * (int) $item['quantity'];
            $pdf->SetXY($marginL, $pdf->GetY());
            $pdf->Cell($colW[0], 7, (string) $item['product_name'], 0, 0, 'L', $rowFill);
            $pdf->Cell($colW[1], 7, $item['size_ml'] . ' ml', 0, 0, 'C', $rowFill);
            $pdf->Cell($colW[2], 7, (string) $item['quantity'], 0, 0, 'C', $rowFill);
            $pdf->Cell($colW[3], 7, $fmt((int) $item['price']), 0, 0, 'R', $rowFill);
            $pdf->Cell($colW[4], 7, $fmt($lineTotal), 0, 0, 'R', $rowFill);
            $pdf->Ln(7);
        }

        // ── Totals section ────────────────────────────────────────────────────
        $pdf->SetFillColor(196, 155, 58);
        $pdf->SetTextColor(0, 0, 0);
        $totalsY = $pdf->GetY() + 4;
        $labW    = 130;
        $valW    = $contentW - $labW;

        $pdf->SetFont('Helvetica', '', 9);

        // Subtotal
        $pdf->SetXY($marginL, $totalsY);
        $pdf->Cell($labW, 6, 'Subtotal', 0, 0, 'R', false);
        $pdf->Cell($valW, 6, $fmt($subtotal), 0, 1, 'R', false);

        // Shipping
        $pdf->SetXY($marginL, $pdf->GetY());
        $pdf->Cell($labW, 6, 'Shipping', 0, 0, 'R', false);
        $pdf->Cell($valW, 6, ($shipping === 0 ? 'Free' : $fmt($shipping)), 0, 1, 'R', false);

        // Discount
        if ($couponDiscount > 0) {
            $pdf->SetXY($marginL, $pdf->GetY());
            $pdf->Cell($labW, 6, 'Coupon Discount (' . ($order['coupon_code'] ?? '') . ')', 0, 0, 'R', false);
            $pdf->Cell($valW, 6, '- ' . $fmt($couponDiscount), 0, 1, 'R', false);
        }

        // Total (gold row)
        $pdf->SetFillColor(196, 155, 58);
        $pdf->SetTextColor(10, 8, 5);
        $pdf->SetFont('Helvetica', 'B', 10);
        $totalY = $pdf->GetY() + 2;
        $pdf->SetXY($marginL, $totalY);
        $pdf->Cell($labW, 8, 'TOTAL', 0, 0, 'R', true);
        $pdf->Cell($valW, 8, $fmt($total), 0, 1, 'R', true);

        // ── Footer ────────────────────────────────────────────────────────────
        $footerY = 275.0; // Near bottom of A4
        $pdf->SetDrawColor(196, 155, 58);
        $pdf->Line($marginL, $footerY - 3, $pageW - $marginR, $footerY - 3);

        $pdf->SetTextColor(100, 90, 48);
        $pdf->SetFont('Helvetica', 'I', 8);
        $pdf->SetXY($marginL, $footerY);
        $pdf->Cell($contentW, 5, $invoiceFooter, 0, 1, 'C', false);

        $pdf->SetXY($marginL, $footerY + 5);
        $pdf->SetFont('Helvetica', '', 7);
        $pdf->Cell($contentW, 4, 'Page 1', 0, 0, 'C', false);

        // ── Save file ─────────────────────────────────────────────────────────
        $dir      = _invoice_dir();
        $filename = 'invoice_' . preg_replace('/[^A-Za-z0-9_\-]/', '_', $orderCode) . '.pdf';
        $filePath = $dir . '/' . $filename;

        $pdfData = $pdf->Output();
        if (file_put_contents($filePath, $pdfData) === false) {
            return null;
        }

        return $filePath;

    } catch (Throwable $e) {
        trigger_error('generate_invoice_pdf failed: ' . $e->getMessage());
        return null;
    }
}

// =============================================================================
//  generate_invoice_html
// =============================================================================

/**
 * Generates a clean, ALFARAS-branded HTML invoice string.
 * Used as the email body when no PDF is attached.
 */
function generate_invoice_html(int $orderId): string
{
    try {
        // ── Fetch order ───────────────────────────────────────────────────────
        $orderStmt = db()->prepare("
            SELECT o.*,
                   COALESCE(o.sale_date, o.created_at) AS effective_date
            FROM orders o
            WHERE o.id = ?
            LIMIT 1
        ");
        $orderStmt->execute([$orderId]);
        $order = $orderStmt->fetch();

        if (!$order) {
            return '<p>Order not found.</p>';
        }

        // ── Fetch items ───────────────────────────────────────────────────────
        $itemsStmt = db()->prepare("
            SELECT oi.product_name, oi.size_ml, oi.quantity, oi.price
            FROM order_items oi
            WHERE oi.order_id = ?
            ORDER BY oi.id ASC
        ");
        $itemsStmt->execute([$orderId]);
        $items = $itemsStmt->fetchAll();

        // ── Settings ──────────────────────────────────────────────────────────
        $companyName    = htmlspecialchars(get_email_setting('company_name',    'ALFARAS Perfumes'), ENT_QUOTES, 'UTF-8');
        $companyAddress = htmlspecialchars(get_email_setting('company_address', 'Kuwait City, Kuwait'), ENT_QUOTES, 'UTF-8');
        $invoiceFooter  = htmlspecialchars(get_email_setting('invoice_footer',  'Thank you for choosing ALFARAS.'), ENT_QUOTES, 'UTF-8');
        $supportEmail   = htmlspecialchars(get_email_setting('support_email',   'support@alfaras.in'), ENT_QUOTES, 'UTF-8');

        $host = $_SERVER['HTTP_HOST'] ?? '';
        $logoHtml = '';
        if ($host !== '' && !str_contains($host, 'localhost') && !str_contains($host, '127.0.0.1')) {
            $scheme = (isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] === 'on' || getenv('FORCE_HTTPS') === 'true') ? 'https' : 'http';
            $logoHtml = '<img src="' . $scheme . '://' . $host . '/php-backend/image.php?path=logo.png" alt="ALFARAS" style="max-height:60px;margin-bottom:12px;display:block;" />';
        } else {
            $logoPath = __DIR__ . '/../assets/logo.png';
            if (file_exists($logoPath)) {
                $logoBase64 = 'data:image/png;base64,' . base64_encode(file_get_contents($logoPath));
                $logoHtml = '<img src="' . $logoBase64 . '" alt="ALFARAS" style="max-height:60px;margin-bottom:12px;display:block;" />';
            }
        }

        // ── Derived values ────────────────────────────────────────────────────
        $orderCode    = htmlspecialchars((string) ($order['order_code']     ?? 'N/A'), ENT_QUOTES, 'UTF-8');
        $orderDate    = date('d M Y', strtotime((string) ($order['effective_date'] ?? '')));
        $custName     = htmlspecialchars((string) ($order['customer_name']  ?? ''), ENT_QUOTES, 'UTF-8');
        $custEmail    = htmlspecialchars((string) ($order['customer_email'] ?? ''), ENT_QUOTES, 'UTF-8');
        $custPhone    = htmlspecialchars((string) ($order['phone']          ?? ''), ENT_QUOTES, 'UTF-8');
        $custAddress  = htmlspecialchars(trim(implode(', ', array_filter([
            $order['address'] ?? '',
            $order['city']    ?? '',
            $order['state']   ?? '',
            $order['pincode'] ?? '',
        ]))), ENT_QUOTES, 'UTF-8');
        $status        = htmlspecialchars((string) ($order['status']         ?? ''), ENT_QUOTES, 'UTF-8');
        $paymentMethod = htmlspecialchars((string) ($order['payment_method'] ?? ''), ENT_QUOTES, 'UTF-8');

        $subtotal       = (int) ($order['subtotal']        ?? 0);
        $shipping       = (int) ($order['shipping']        ?? 0);
        $couponDiscount = (int) ($order['coupon_discount'] ?? 0);
        $total          = (int) ($order['total']           ?? 0);
        $couponCode     = htmlspecialchars((string) ($order['coupon_code'] ?? ''), ENT_QUOTES, 'UTF-8');

        $fmt = fn(int $v): string => number_format($v / 1000, 3) . ' KWD';

        // ── Build items rows ──────────────────────────────────────────────────
        $itemsHtml = '';
        $rowIdx    = 0;
        foreach ($items as $item) {
            $rowIdx++;
            $bg         = $rowIdx % 2 === 0 ? '#1a1408' : '#151005';
            $lineTotal  = (int) $item['price'] * (int) $item['quantity'];
            $pName      = htmlspecialchars((string) $item['product_name'], ENT_QUOTES, 'UTF-8');
            $itemsHtml .= "<tr style=\"background:{$bg};\">
              <td style=\"padding:10px 14px;color:#c8b87a;border-bottom:1px solid #2a2010;\">{$pName}</td>
              <td style=\"padding:10px 14px;color:#a09060;border-bottom:1px solid #2a2010;text-align:center;\">{$item['size_ml']} ml</td>
              <td style=\"padding:10px 14px;color:#a09060;border-bottom:1px solid #2a2010;text-align:center;\">{$item['quantity']}</td>
              <td style=\"padding:10px 14px;color:#a09060;border-bottom:1px solid #2a2010;text-align:right;\">{$fmt((int)$item['price'])}</td>
              <td style=\"padding:10px 14px;color:#C49B3A;border-bottom:1px solid #2a2010;text-align:right;font-weight:bold;\">{$fmt($lineTotal)}</td>
            </tr>";
        }

        // ── Discount row (conditional) ────────────────────────────────────────
        $discountRow = '';
        if ($couponDiscount > 0) {
            $discountRow = "
            <tr>
              <td colspan=\"4\" style=\"padding:6px 14px;color:#8a7a50;text-align:right;\">
                Coupon Discount ({$couponCode})
              </td>
              <td style=\"padding:6px 14px;color:#e06060;text-align:right;\">- {$fmt($couponDiscount)}</td>
            </tr>";
        }

        $shippingStr = $shipping === 0 ? 'Free' : $fmt($shipping);

        $custEmailHtml   = $custEmail !== '' ? "<p style=\"margin:0 0 3px;font-size:12px;color:#8a7a50;\">" . htmlspecialchars($custEmail, ENT_QUOTES, 'UTF-8') . "</p>" : '';
        $custPhoneHtml   = $custPhone !== '' ? "<p style=\"margin:0 0 3px;font-size:12px;color:#8a7a50;\">" . htmlspecialchars($custPhone, ENT_QUOTES, 'UTF-8') . "</p>" : '';
        $custAddressHtml = $custAddress !== '' ? "<p style=\"margin:0;font-size:12px;color:#8a7a50;\">" . htmlspecialchars($custAddress, ENT_QUOTES, 'UTF-8') . "</p>" : '';

        // ── Assemble HTML ─────────────────────────────────────────────────────
        return <<<HTML
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Invoice #{$orderCode} — {$companyName}</title>
</head>
<body style="margin:0;padding:0;background:#0a0805;font-family:Georgia,'Times New Roman',serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0a0805;padding:30px 20px;">
    <tr><td align="center">
      <table width="680" cellpadding="0" cellspacing="0" style="max-width:680px;width:100%;background:#111009;border:1px solid #2a2010;border-radius:8px;overflow:hidden;">

        <!-- ── Header ── -->
        <tr>
          <td style="background:linear-gradient(135deg,#2a1a00,#1a0f00);padding:28px 40px;border-bottom:3px solid #C49B3A;">
            <table width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td>
                  {$logoHtml}
                  <p style="margin:0;font-size:10px;letter-spacing:5px;color:#C49B3A;text-transform:uppercase;">{$companyName}</p>
                  <p style="margin:4px 0 0;font-size:11px;color:#8a7040;">{$companyAddress}</p>
                  <p style="margin:2px 0 0;font-size:11px;color:#8a7040;"><a href="mailto:{$supportEmail}" style="color:#8a7040;text-decoration:none;">{$supportEmail}</a></p>
                </td>
                <td align="right">
                  <p style="margin:0;font-size:22px;letter-spacing:4px;color:#e8d5a3;font-weight:normal;">INVOICE</p>
                  <p style="margin:6px 0 0;font-size:13px;color:#C49B3A;letter-spacing:1px;"># {$orderCode}</p>
                  <p style="margin:4px 0 0;font-size:11px;color:#8a7040;">{$orderDate}</p>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- ── Customer Details ── -->
        <tr>
          <td style="padding:24px 40px;border-bottom:1px solid #2a2010;">
            <table width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td width="50%" valign="top">
                  <p style="margin:0 0 6px;font-size:10px;letter-spacing:3px;color:#C49B3A;text-transform:uppercase;">Bill To</p>
                  <p style="margin:0 0 3px;font-size:13px;color:#c8b87a;font-weight:bold;">{$custName}</p>
                  {$custEmailHtml}
                  {$custPhoneHtml}
                  {$custAddressHtml}
                </td>
                <td width="50%" valign="top" align="right">
                  <p style="margin:0 0 6px;font-size:10px;letter-spacing:3px;color:#C49B3A;text-transform:uppercase;">Order Info</p>
                  <p style="margin:0 0 3px;font-size:12px;color:#8a7a50;">Payment: <span style="color:#c8b87a;">{$paymentMethod}</span></p>
                  <p style="margin:0;font-size:12px;color:#8a7a50;">Status: <span style="color:#c8b87a;">{$status}</span></p>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- ── Items Table ── -->
        <tr>
          <td style="padding:0 0 0 0;">
            <table width="100%" cellpadding="0" cellspacing="0">
              <!-- Table Header -->
              <tr style="background:#1e1508;">
                <th style="padding:12px 14px;color:#C49B3A;font-size:11px;letter-spacing:2px;text-align:left;font-weight:normal;text-transform:uppercase;border-bottom:2px solid #C49B3A;">Product</th>
                <th style="padding:12px 14px;color:#C49B3A;font-size:11px;letter-spacing:2px;text-align:center;font-weight:normal;text-transform:uppercase;border-bottom:2px solid #C49B3A;">Size</th>
                <th style="padding:12px 14px;color:#C49B3A;font-size:11px;letter-spacing:2px;text-align:center;font-weight:normal;text-transform:uppercase;border-bottom:2px solid #C49B3A;">Qty</th>
                <th style="padding:12px 14px;color:#C49B3A;font-size:11px;letter-spacing:2px;text-align:right;font-weight:normal;text-transform:uppercase;border-bottom:2px solid #C49B3A;">Unit Price</th>
                <th style="padding:12px 14px;color:#C49B3A;font-size:11px;letter-spacing:2px;text-align:right;font-weight:normal;text-transform:uppercase;border-bottom:2px solid #C49B3A;">Total</th>
              </tr>
              <!-- Item Rows -->
              {$itemsHtml}
              <!-- Totals -->
              <tr>
                <td colspan="4" style="padding:10px 14px;color:#8a7a50;text-align:right;border-top:1px solid #2a2010;">Subtotal</td>
                <td style="padding:10px 14px;color:#c8b87a;text-align:right;border-top:1px solid #2a2010;">{$fmt($subtotal)}</td>
              </tr>
              <tr>
                <td colspan="4" style="padding:6px 14px;color:#8a7a50;text-align:right;">Shipping</td>
                <td style="padding:6px 14px;color:#c8b87a;text-align:right;">{$shippingStr}</td>
              </tr>
              {$discountRow}
              <!-- Grand Total -->
              <tr style="background:#1e1508;border-top:2px solid #C49B3A;">
                <td colspan="4" style="padding:14px;color:#C49B3A;text-align:right;font-size:14px;letter-spacing:2px;text-transform:uppercase;">Total</td>
                <td style="padding:14px;color:#C49B3A;text-align:right;font-size:15px;font-weight:bold;">{$fmt($total)}</td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- ── Footer ── -->
        <tr>
          <td style="background:#0d0c06;padding:20px 40px;border-top:2px solid #C49B3A;text-align:center;">
            <p style="margin:0 0 6px;font-size:12px;color:#8a7040;font-style:italic;">{$invoiceFooter}</p>
            <p style="margin:0;font-size:11px;color:#5a4a20;">
              {$companyName} &nbsp;&bull;&nbsp; {$companyAddress}<br>
              <a href="mailto:{$supportEmail}" style="color:#8a6a30;text-decoration:none;">{$supportEmail}</a>
            </p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>
HTML;

    } catch (Throwable $e) {
        trigger_error('generate_invoice_html failed: ' . $e->getMessage());
        return '<p>Unable to generate invoice. Please contact support.</p>';
    }
}
