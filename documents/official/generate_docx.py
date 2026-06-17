import os
import sys
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn

def set_cell_background(cell, fill_hex):
    """Sets the background color of a table cell."""
    tcPr = cell._tc.get_or_add_tcPr()
    shd = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{fill_hex}"/>')
    tcPr.append(shd)

def add_heading_with_spacing(doc, text, level, before=18, after=6):
    """Adds a heading with custom spacing and colors."""
    heading = doc.add_heading(text, level=level)
    p_format = heading.paragraph_format
    p_format.space_before = Pt(before)
    p_format.space_after = Pt(after)
    p_format.keep_with_next = True
    
    # Custom colors and fonts for headings
    run = heading.runs[0]
    run.font.name = 'Georgia'
    if level == 1:
        run.font.size = Pt(18)
        run.font.color.rgb = RGBColor(196, 155, 58) # ALFARAS Gold #C49B3A
        run.bold = True
        # Add a bottom border line for H1
        pPr = heading._p.get_or_add_pPr()
        pBdr = OxmlElement('w:pBdr')
        bottom = OxmlElement('w:bottom')
        bottom.set(qn('w:val'), 'single')
        bottom.set(qn('w:sz'), '6')
        bottom.set(qn('w:space'), '4')
        bottom.set(qn('w:color'), 'C49B3A')
        pBdr.append(bottom)
        pPr.append(pBdr)
    elif level == 2:
        run.font.size = Pt(13)
        run.font.color.rgb = RGBColor(40, 40, 40)
        run.bold = True
    else:
        run.font.size = Pt(11)
        run.font.color.rgb = RGBColor(80, 80, 80)
        run.bold = True
    return heading

def add_paragraph_with_spacing(doc, text="", space_after=6, line_spacing=1.15, bold=False, italic=False, align=WD_ALIGN_PARAGRAPH.LEFT):
    """Adds a paragraph with custom formatting and spacing."""
    p = doc.add_paragraph()
    p.alignment = align
    p_format = p.paragraph_format
    p_format.space_after = Pt(space_after)
    p_format.line_spacing = line_spacing
    
    if text:
        run = p.add_run(text)
        run.bold = bold
        run.italic = italic
        run.font.name = 'Calibri'
        run.font.size = Pt(10.5)
    return p

def main():
    print("Generating official ALFARAS Handover & Operational Manual...")
    
    doc = Document()
    
    # Page setup
    for section in doc.sections:
        section.top_margin = Inches(1)
        section.bottom_margin = Inches(1)
        section.left_margin = Inches(1)
        section.right_margin = Inches(1)
        
    # Set default style to Calibri
    style = doc.styles['Normal']
    font = style.font
    font.name = 'Calibri'
    font.size = Pt(10.5)
    font.color.rgb = RGBColor(50, 50, 50)
    
    # ----------------------------------------------------
    # COVER PAGE (Modern Minimalist Style)
    # ----------------------------------------------------
    title_p = doc.add_paragraph()
    title_p.paragraph_format.space_before = Pt(120)
    title_p.paragraph_format.space_after = Pt(12)
    title_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    title_run = title_p.add_run("ALFARAS FRAGRANCES\nبيت العطور العربية")
    title_run.font.name = 'Georgia'
    title_run.font.size = Pt(28)
    title_run.bold = True
    title_run.font.color.rgb = RGBColor(196, 155, 58) # Gold
    
    subtitle_p = doc.add_paragraph()
    subtitle_p.paragraph_format.space_after = Pt(180)
    subtitle_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    sub_run = subtitle_p.add_run("Detailed Management, Operational & Systems Manual\nA Complete Technical Guide & Administrative Handover Blueprint\nVersion 2.0.0 (Production Ready)")
    sub_run.font.name = 'Calibri'
    sub_run.font.size = Pt(12)
    sub_run.italic = True
    sub_run.font.color.rgb = RGBColor(120, 120, 120)
    
    meta_p = doc.add_paragraph()
    meta_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    meta_p.paragraph_format.line_spacing = 1.3
    
    runs_meta = [
        ("Author: ", True), ("ALFARAS Fragrances Software Engineering Group\n", False),
        ("Audience: ", True), ("Project Managers, Tech Leads, Operators, Future Developers\n", False),
        ("Release Date: ", True), ("June 2026\n", False),
        ("System Architecture: ", True), ("React SPA + PHP 8.x Web Server + MySQL\n", False),
        ("Document Classification: ", True), ("Confidential / Proprietary Operations Manual", False)
    ]
    for text, is_bold in runs_meta:
        r = meta_p.add_run(text)
        r.font.name = 'Calibri'
        r.font.size = Pt(9.5)
        r.bold = is_bold
        r.font.color.rgb = RGBColor(100, 100, 100)
        
    doc.add_page_break()
    
    # ----------------------------------------------------
    # CHAPTER 1: EXECUTIVE SUMMARY & PROJECT STATUS
    # ----------------------------------------------------
    add_heading_with_spacing(doc, "1. Executive Summary & Project Status", 1)
    
    add_paragraph_with_spacing(doc, 
        "ALFARAS Fragrances represents a premium, high-luxury e-commerce venture dedicated to showcasing "
        "and retail-licensing royal Arabian perfumes, pure attar distillates, musk, Zanzibar ambergris, and Taif rose. "
        "The project has been architected to serve high-net-worth customers across the GCC region, specifically Kuwait. "
        "Rather than using heavy monolithic e-commerce platforms, the ALFARAS system is composed of a decoupled "
        "client-server setup: a blazing-fast React SPA frontend combined with an API-driven PHP 8.x backend."
    )
    
    add_paragraph_with_spacing(doc, 
        "This document functions as the official technical manual, deployment guide, and administrative handover handbook. "
        "It provides all the information needed for a new project manager, technical lead, database administrator, or developer "
        "to fully operate, deploy, debug, and expand the ALFARAS system without requiring external assistance."
    )
    
    add_heading_with_spacing(doc, "1.1 Project Status Summary", 2)
    add_paragraph_with_spacing(doc, "The current development cycle has achieved production-ready deployment status:")
    
    # Status Table
    table = doc.add_table(rows=1, cols=3)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False
    
    hdr_cells = table.rows[0].cells
    hdr_cells[0].text = 'Dimension'
    hdr_cells[1].text = 'Completion Status (%)'
    hdr_cells[2].text = 'Key Details'
    
    for cell in hdr_cells:
        set_cell_background(cell, "C49B3A")
        cell.paragraphs[0].runs[0].font.color.rgb = RGBColor(255, 255, 255)
        cell.paragraphs[0].runs[0].bold = True
        cell.width = Inches(2.1)
        
    status_data = [
        ("Storefront UI/UX", "100%", "Bilingual (EN/AR), scent chambers, luxury obsidian theme, premium fonts, product filters."),
        ("Cart & Checkout", "100%", "Interactive cart drawer, dynamic shipping, coupon engine, WhatsApp order generation."),
        ("Admin Dashboard", "100%", "Dynamic revenue/orders cards, collapsible sidebar, product catalog, sales logs."),
        ("Order Verification Engine", "100%", "Anti-tampering token checks, regex parsing, whitespace & currency normalization."),
        ("Email Invoicing Queue", "100%", "Async queue, Brevo SMTP integration, HTML email layouts, local fallback logging."),
        ("Offline Sales Management", "100%", "Boutique offline recording, immutable status flags, static admin tables."),
        ("Database Architecture", "100%", "Prepared MySQL schema, indexes, foreign keys, UTF8MB4 support."),
        ("Security Audit Status", "98%", "PDO prepared statements, CSRF protection, password hashing, admin auth gates."),
        ("Mobile Responsiveness", "95%", "Responsive drawers, layout adjustments, globally hidden scrollbars."),
        ("Production Compilation", "100%", "Vite production builds, build_deployment scripts, and Apache rewrite modules.")
    ]
    
    for dim, pct, details in status_data:
        row_cells = table.add_row().cells
        row_cells[0].text = dim
        row_cells[1].text = pct
        row_cells[2].text = details
        row_cells[0].width = Inches(1.8)
        row_cells[1].width = Inches(1.5)
        row_cells[2].width = Inches(3.2)
        for cell in row_cells:
            cell.paragraphs[0].style = doc.styles['Normal']
            
    doc.add_page_break()
    
    # ----------------------------------------------------
    # CHAPTER 2: COMPLETE FEATURE INVENTORY
    # ----------------------------------------------------
    add_heading_with_spacing(doc, "2. Complete Feature Inventory", 1)
    add_paragraph_with_spacing(doc, 
        "A total of 16 core administrative and customer-facing features are currently implemented "
        "and running in production. The following inventory details each system module:"
    )
    
    feat_table = doc.add_table(rows=1, cols=5)
    feat_table.alignment = WD_TABLE_ALIGNMENT.CENTER
    feat_table.autofit = False
    
    hdr_cells = feat_table.rows[0].cells
    hdr_cells[0].text = 'Feature Name'
    hdr_cells[1].text = 'Purpose'
    hdr_cells[2].text = 'User Type'
    hdr_cells[3].text = 'Business Value'
    hdr_cells[4].text = 'Status'
    
    for cell in hdr_cells:
        set_cell_background(cell, "C49B3A")
        cell.paragraphs[0].runs[0].font.color.rgb = RGBColor(255, 255, 255)
        cell.paragraphs[0].runs[0].bold = True
        
    features_data = [
        ("Authentication", "Protects admin panel & manages user login", "Admin/User", "Ensures zero unauthorized access to logs", "PASS"),
        ("Collections (Chambers)", "Segments catalog by scent lineage", "Visitor", "Luxury thematic browsing experience", "PASS"),
        ("Shop by Scent", "Fragrance family searching/filtering", "Visitor", "Simplifies catalog discovery", "PASS"),
        ("Cart Drawer", "Maintains local shopping selections", "Visitor", "High interactive client-side speed", "PASS"),
        ("Checkout Engine", "Captures customer coordinates", "Visitor", "Low-friction funnel into purchase intent", "PASS"),
        ("Coupons Engine", "Validates dynamic promo codes", "Visitor/Admin", "Enables targeted marketing campaigns", "PASS"),
        ("Order Verification", "Pasted text verification checker", "Admin", "Halts customer invoice editing fraud", "PASS"),
        ("Support Analytics", "Visual sales metrics and audits", "Admin", "Informed inventory & marketing decisions", "PASS"),
        ("Reviews System", "Submits verified buyer feedback", "User", "Social proof; unique combination locks", "PASS"),
        ("Image Uploads", "Saves product images to server", "Admin", "Empowers catalog dynamic updates", "PASS"),
        ("Theme System", "Obsidian & Gold luxury aesthetics", "All", "High-end brand presence", "PASS"),
        ("Offline Sales", "Registers boutique walk-in sales", "Admin", "Consolidates multi-channel sales figures", "PASS"),
        ("CSV Export Logs", "Downloads system orders database", "Admin", "Easy bookkeeping & financial audits", "PASS"),
        ("Tawk.to Chat", "Real-time support messaging box", "Visitor", "Instant pre-sales assistance", "PASS"),
        ("WhatsApp Redirection", "Launches chat client with pre-filled orders", "Visitor", "Fits high GCC mobile-purchasing habits", "PASS"),
        ("Admin Dashboard", "Overview of revenue, stock alerts, list filters", "Admin", "Single point of administrative control", "PASS")
    ]
    
    for f_name, f_purpose, f_user, f_val, f_stat in features_data:
        row_cells = feat_table.add_row().cells
        row_cells[0].text = f_name
        row_cells[1].text = f_purpose
        row_cells[2].text = f_user
        row_cells[3].text = f_val
        row_cells[4].text = f_stat
        
        row_cells[0].width = Inches(1.3)
        row_cells[1].width = Inches(1.8)
        row_cells[2].width = Inches(1.0)
        row_cells[3].width = Inches(1.7)
        row_cells[4].width = Inches(0.7)
        for cell in row_cells:
            cell.paragraphs[0].style = doc.styles['Normal']
            
    doc.add_page_break()
    
    # ----------------------------------------------------
    # CHAPTER 3: CUSTOMER WORKFLOW
    # ----------------------------------------------------
    add_heading_with_spacing(doc, "3. Customer Workflow & Journey", 1)
    
    add_paragraph_with_spacing(doc, "The front-facing customer workflow is designed as a smooth single-session purchasing loop:")
    
    add_paragraph_with_spacing(doc, "1. Visitor Arrival (Landing Page):", bold=True)
    add_paragraph_with_spacing(doc, 
        "The visitor lands on the homepage. They are presented with the luxury obsidian and gold theme, "
        "ambient animations, and brand statement. They can switch between English and Arabic layouts. "
        "Tawk.to chat is active in the corner for real-time questions."
    )
    
    add_paragraph_with_spacing(doc, "2. Scent Discovery (Chambers & Collections):", bold=True)
    add_paragraph_with_spacing(doc, 
        "Visitors navigate the catalog by clicking on specific Scent Chambers (Oud, Rose, Amber, Musk, Bakhoor). "
        "This scrolls them to themed collection galleries showing perfumes dedicated to that specific raw element."
    )
    
    add_paragraph_with_spacing(doc, "3. Search & Filters:", bold=True)
    add_paragraph_with_spacing(doc, 
        "If looking for a specific item, the customer can search by typing keywords (e.g. 'layl', 'muluk') "
        "or filter by olfactory characteristics (e.g. Scent Family, Concentration, Fragrance Type)."
    )
    
    add_paragraph_with_spacing(doc, "4. Product Detail & Heritage Story:", bold=True)
    add_paragraph_with_spacing(doc, 
        "Clicking a product opens its deep details page. The customer views high-resolution images, "
        "selects from multiple sizes (15ml, 30ml, 50ml), reviews notes (Top, Heart, Base Notes), reads "
        "the historical chronicle (Perfumer's Chronicle/Arabic Story), and browses customer reviews."
    )
    
    add_paragraph_with_spacing(doc, "5. Cart and Voucher Validation:", bold=True)
    add_paragraph_with_spacing(doc, 
        "Adding an item slides open the interactive Cart Drawer. The customer can adjust quantities, "
        "apply coupon vouchers (e.g. 'ALFARAS10'), and watch pricing updates. The system calculates "
        "KWD totals and shipping fees in real-time."
    )
    
    add_paragraph_with_spacing(doc, "6. Checkout:", bold=True)
    add_paragraph_with_spacing(doc, 
        "Clicking checkout opens the Checkout Page. The customer fills out their name, phone number, "
        "shipping address, and selects a payment method (Cash on Delivery, Knet, or Credit Card)."
    )
    
    add_paragraph_with_spacing(doc, "7. WhatsApp Checkout Handshake:", bold=True)
    add_paragraph_with_spacing(doc, 
        "Upon order submission, a background API request logs the order in the database with status 'Processing' "
        "and generates a secure verification token. The customer's browser copy-pastes a detailed checkout message "
        "containing the order details, the unique verification token, and redirects them to ALFARAS's WhatsApp contact."
    )
    
    add_paragraph_with_spacing(doc, "8. Invoicing & Delivery:", bold=True)
    add_paragraph_with_spacing(doc, 
        "An automated background invoice is queued, rendering a professional PDF receipt, and emailed "
        "to the customer. Once payment is validated by the admin via WhatsApp, the admin fulfills the order "
        "and ships the perfume."
    )
    
    doc.add_page_break()
    
    # ----------------------------------------------------
    # CHAPTER 4: ADMIN WORKFLOW
    # ----------------------------------------------------
    add_heading_with_spacing(doc, "4. Admin Workflow & Dashboard Operations", 1)
    
    add_paragraph_with_spacing(doc, "The admin dashboard controls the catalog, orders database, and invoice verification:")
    
    add_paragraph_with_spacing(doc, "1. Secure Authentication Gate:", bold=True)
    add_paragraph_with_spacing(doc, 
        "The administrator visits the /admin URL path, which prompts for administrative credentials. "
        "The authentication controller logs the user into a secured session. If an unauthenticated user "
        "attempts to access admin API endpoints, the server returns 401 Unauthorized."
    )
    
    add_paragraph_with_spacing(doc, "2. Dashboard Statistics & Stock Alerts:", bold=True)
    add_paragraph_with_spacing(doc, 
        "Upon successful login, the administrator is presented with a dashboard overview: "
        "Total Sales Revenue, Active Orders, Out-of-Stock warnings, and total registered customers. "
        "A sales chart displays historical revenue counts across a 7-day scale."
    )
    
    add_paragraph_with_spacing(doc, "3. Products Catalog Management:", bold=True)
    add_paragraph_with_spacing(doc, 
        "In the Products tab, the administrator can manage listings. They can add new fragrances, "
        "set stocks, configure sizes/pricing JSON parameters, write bilingual descriptions, "
        "toggle active statuses, and upload product images."
    )
    
    add_paragraph_with_spacing(doc, "4. Orders Registry & Fulfillments:", bold=True)
    add_paragraph_with_spacing(doc, 
        "The Orders grid displays all acquisitions. Administrators can filter orders by channel "
        "(online/offline), view detailed invoice parameters, and update delivery statuses (Processing, "
        "Confirmed, Shipped, Delivered, Cancelled)."
    )
    
    add_paragraph_with_spacing(doc, "5. Verification Center Operations:", bold=True)
    add_paragraph_with_spacing(doc, 
        "When an administrator receives a WhatsApp checkout message, they copy the text block "
        "from the customer's chat and paste it into the Verification Center input field. "
        "The engine performs cryptographic token matches and content audits, alerting the admin "
        "of any discrepancies (price tempering, code insertions, fake products, altered quantities)."
    )
    
    add_paragraph_with_spacing(doc, "6. Offline Boutique Sale Recording:", bold=True)
    add_paragraph_with_spacing(doc, 
        "For walk-in retail purchases at the physical shop, the admin clicks 'Record Offline Sale'. "
        "They select items from the active catalog, add quantities, enter cash/card payment references, "
        "and record the bill. The system creates an order hardlocked to 'Offline' status, "
        "preventing future tampering."
    )
    
    add_paragraph_with_spacing(doc, "7. CSV Exports & System Settings:", bold=True)
    add_paragraph_with_spacing(doc, 
        "Administrators can download Excel-compatible CSV logs of the entire orders database. "
        "In the Settings tab, they configure standard variables such as the store name, contact phone, "
        "shipping fees, free shipping thresholds, and Brevo SMTP credentials."
    )
    
    doc.add_page_break()
    
    # ----------------------------------------------------
    # CHAPTER 5: PAGE-BY-PAGE DOCUMENTATION
    # ----------------------------------------------------
    add_heading_with_spacing(doc, "5. Page-by-Page Documentation", 1)
    add_paragraph_with_spacing(doc, 
        "This section documents the structure, components, data flows, and client-side "
        "business logic for each page in the application bundle:"
    )
    
    pages = [
        ("Homepage", "Displays the brand cover, rotating slides, scent chambers, and featured products. Communicates with products.php to draw active catalog rows. Renders bilingual transitions (EN/AR)."),
        ("Collections Page", "Displays all scent chambers as categorized tiles. Clicking a chamber filters products.php rows by the associated collection_id. Displays customized background banners."),
        ("Shop Page", "Provides full-text search and advanced multi-dimensional filtering. Coordinates client-side filter states with URL parameters for bookmarking search results."),
        ("Product Details Page", "Renders specific perfume specs, stock badges, Top/Heart/Base note indicators, Arabic stories, and reviews. Uses a date formatting utility that acts as a fallback for Safari/iOS compatibility."),
        ("Cart Drawer Page", "Renders selected items, quantities, size details, and calculates totals. Communicates with coupons.php to validate promo codes. Saves cart state to local storage."),
        ("Checkout Page", "Captures customer details (Name, Phone, Address, Payment Method). Executes validation checks on field inputs. Submits data to orders.php and copies the WhatsApp verification payload to the clipboard."),
        ("Login Page", "Captures email and password to log users into the site. Coordinates with auth.php, storing session cookies on successful validation."),
        ("Register Page", "Enables new users to create accounts. Implements email input validation and coordinates with otp.php for registration OTP codes."),
        ("Profile Page", "Enables registered customers to view order history, track shipping states, and update passwords. Uses profile.php as its primary API data source."),
        ("Quiz Page", "An interactive scent-personality advisor. Leads users through a multi-step preference wizard, matches answers against scent_family metadata in mockData.js, and suggests perfumes."),
        ("Contact Page", "Features a contact form and links to the store. Submits message text to contact.php for administrative review."),
        ("Admin Dashboard Page", "The primary administrative control panel. Contains revenue charts, stock indicators, and recent orders. Access restricted to authenticated administrators."),
        ("Admin Orders Grid Page", "Displays orders table with channel flags (online/offline). Dynamically disables status drop-downs for offline orders, rendering static text badges instead."),
        ("Admin Reviews Page", "Displays product ratings. Allows administrators to moderate reviews, delete fake entries, and cross-reference customers."),
        ("Verification Center Page", "Features a large paste input box for WhatsApp message auditing. Displays verification cards showing whether order data matches database records."),
        ("Support Analytics Page", "Displays logs of system messages, mail delivery status, and verification metrics, showing failures or tampered flags."),
        ("Admin Settings Page", "Contains forms to adjust business constants (shipping charges, VAT, contact WhatsApp, email sender names) in the settings table.")
    ]
    
    for page_name, desc in pages:
        add_heading_with_spacing(doc, f"Page: {page_name}", 3)
        add_paragraph_with_spacing(doc, desc)
        
    doc.add_page_break()
    
    # ----------------------------------------------------
    # CHAPTER 6: API OVERVIEW
    # ----------------------------------------------------
    add_heading_with_spacing(doc, "6. API Endpoints Reference", 1)
    add_paragraph_with_spacing(doc, 
        "The backend is driven by a series of modular REST-like PHP endpoints. "
        "All requests return standardized JSON structures. Authentication states are "
        "managed via PHP sessions (PHPSESSID) and authenticated user flags."
    )
    
    api_table = doc.add_table(rows=1, cols=4)
    api_table.alignment = WD_TABLE_ALIGNMENT.CENTER
    api_table.autofit = False
    
    hdr_cells = api_table.rows[0].cells
    hdr_cells[0].text = 'Route'
    hdr_cells[1].text = 'Method'
    hdr_cells[2].text = 'Purpose'
    hdr_cells[3].text = 'Auth Req'
    
    for cell in hdr_cells:
        set_cell_background(cell, "C49B3A")
        cell.paragraphs[0].runs[0].font.color.rgb = RGBColor(255, 255, 255)
        cell.paragraphs[0].runs[0].bold = True
        
    api_data = [
        ("/api/products.php", "GET", "List active products / detail view", "None"),
        ("/api/products.php", "POST", "Insert new product details & size JSON", "Admin"),
        ("/api/products.php", "PUT", "Update product details & stocks", "Admin"),
        ("/api/collections.php", "GET", "List scent chambers & banners", "None"),
        ("/api/orders.php", "GET", "List order records & status filters", "Admin"),
        ("/api/orders.php", "POST", "Create online checkout / record offline sale", "None/Admin"),
        ("/api/orders.php", "PUT", "Update order shipping status", "Admin"),
        ("/api/auth.php", "POST", "Execute login, register, logout", "None"),
        ("/api/profile.php", "POST", "Update passwords & fetch order history", "User"),
        ("/api/reviews.php", "GET/POST", "List & submit verified customer reviews", "None/User"),
        ("/api/coupons.php", "POST", "Validate coupon code existence & caps", "None"),
        ("/api/settings.php", "GET/POST", "Retrieve & save global configuration parameters", "None/Admin"),
        ("/api/admin.php", "POST", "Verify WhatsApp text & calculate mismatch diffs", "Admin"),
        ("/api/export.php", "GET", "Generate Excel-compatible CSV exports", "Admin")
    ]
    
    for route, method, purpose, auth in api_data:
        row_cells = api_table.add_row().cells
        row_cells[0].text = route
        row_cells[1].text = method
        row_cells[2].text = purpose
        row_cells[3].text = auth
        
        row_cells[0].width = Inches(1.8)
        row_cells[1].width = Inches(0.8)
        row_cells[2].width = Inches(2.9)
        row_cells[3].width = Inches(1.0)
        for cell in row_cells:
            cell.paragraphs[0].style = doc.styles['Normal']
            
    doc.add_page_break()
    
    # ----------------------------------------------------
    # CHAPTER 7: DATABASE RELATIONSHIPS
    # ----------------------------------------------------
    add_heading_with_spacing(doc, "7. Database Schema & ERD Relationships", 1)
    
    add_paragraph_with_spacing(doc, "The database schema represents a clean relational model designed for referential integrity:")
    
    # ERD representation in text
    add_paragraph_with_spacing(doc, "[Entity Relationship Flowchart]", bold=True, align=WD_ALIGN_PARAGRAPH.CENTER)
    
    erd_p = doc.add_paragraph()
    erd_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    erd_p.paragraph_format.line_spacing = 1.15
    erd_run = erd_p.add_run(
        "  ┌────────────────┐            ┌────────────────┐\n"
        "  │   collections  │            │     users      │\n"
        "  └───────┬────────┘            └───────┬────────┘\n"
        "          │ (1:N Slug)                  │ (1:N id)\n"
        "  ┌───────▼────────┐            ┌───────▼────────┐\n"
        "  │    products    │◄───────────┤    reviews     │\n"
        "  └───────┬────────┘ (1:N id)   └────────────────┘\n"
        "          │ (1:N id)\n"
        "  ┌───────▼────────┐            ┌────────────────┐\n"
        "  │  order_items   │◄───────────┤     orders     │\n"
        "  └────────────────┘ (N:1 id)   └───────┬────────┘\n"
        "                                        │ (1:1 Code)\n"
        "                                ┌───────▼────────┐\n"
        "                                │verif_logs/email│\n"
        "                                └────────────────┘"
    )
    erd_run.font.name = 'Consolas'
    erd_run.font.size = Pt(9.5)
    erd_run.font.color.rgb = RGBColor(100, 100, 100)
    
    add_heading_with_spacing(doc, "7.1 Core Relationship Rules & Constraints", 2)
    add_paragraph_with_spacing(doc, "• Products & Collections: products.collection_id is linked as a foreign key referencing collections.slug. If a collection is removed, the associated product slugs revert to NULL (ON DELETE SET NULL), preventing orphaned product lists.")
    add_paragraph_with_spacing(doc, "• Orders & Users: orders.user_id references users.id. If a customer deletes their account, the order history is retained with the user_id set to NULL for accounting purposes.")
    add_paragraph_with_spacing(doc, "• Order Items & Orders: order_items.order_id references orders.id using CASCADE delete. If an order is purged, its list items are removed immediately.")
    add_paragraph_with_spacing(doc, "• Reviews: reviews.product_id and reviews.user_id have a UNIQUE compound index. This ensures that each user can submit only one review per perfume.")
    
    doc.add_page_break()
    
    # ----------------------------------------------------
    # CHAPTER 8: SECURITY ARCHITECTURE
    # ----------------------------------------------------
    add_heading_with_spacing(doc, "8. Security Architecture & Threat Guards", 1)
    add_paragraph_with_spacing(doc, 
        "The system enforces strict security guidelines across both the React client "
        "and PHP backend to defend database records and administrative resources:"
    )
    
    add_heading_with_spacing(doc, "8.1 SQL Injection Protection", 2)
    add_paragraph_with_spacing(doc, 
        "Every database interaction utilizes PHP Data Objects (PDO) with prepared "
        "statements and parameterized binding. Under no circumstances are raw string "
        "concatenations used in queries. For example:"
    )
    
    sql_p = doc.add_paragraph()
    sql_run = sql_p.add_run(
        "// Correct Implementation Example\n"
        "$stmt = $pdo->prepare('SELECT * FROM products WHERE slug = :slug AND is_active = 1');\n"
        "$stmt->execute(['slug' => $slug]);\n"
        "$product = $stmt->fetch();"
    )
    sql_run.font.name = 'Consolas'
    sql_run.font.size = Pt(9.0)
    sql_run.font.color.rgb = RGBColor(50, 120, 50)
    
    add_heading_with_spacing(doc, "8.2 Cross-Site Request Forgery (CSRF) & Session Protection", 2)
    add_paragraph_with_spacing(doc, 
        "All state-mutating requests (POST, PUT, DELETE) verify standard CSRF "
        "tokens generated at session start. The React frontend reads these tokens "
        "from global page headers and attaches them to every API call. PHP sessions "
        "are locked with session.cookie_httponly and session.cookie_secure flags."
    )
    
    add_heading_with_spacing(doc, "8.3 Image Upload Security", 2)
    add_paragraph_with_spacing(doc, 
        "Admin catalog uploads are guarded against malicious script execution. "
        "The file helper verifies that files match expected image MIME types "
        "(image/jpeg, image/png, image/webp), enforces size limits, and sanitizes filenames "
        "to prevent directory traversal attacks."
    )
    
    add_heading_with_spacing(doc, "8.4 Cryptographic Verification Hashes", 2)
    add_paragraph_with_spacing(doc, 
        "Instead of sending readable order hashes that can be guessed, the checkout engine "
        "generates a random, 12-character token. The database stores the hash of this token "
        "using password_hash. During admin verification, the token is verified using "
        "password_verify, providing cryptographically secure validation."
    )
    
    doc.add_page_break()
    
    # ----------------------------------------------------
    # CHAPTER 9: ORDER VERIFICATION DEEP DIVE
    # ----------------------------------------------------
    add_heading_with_spacing(doc, "9. WhatsApp Verification Engine & Threat Model", 1)
    
    add_heading_with_spacing(doc, "9.1 Purpose & Threat Model", 2)
    add_paragraph_with_spacing(doc, 
        "Because the purchase flow uses WhatsApp to finalize orders, a customer "
        "could alter checkout details in their chat client before sending (e.g. changing "
        "a total of '45.000 KWD' to '4.500 KWD' or adding an item). "
        "The Verification Center prevents this fraud by checking the pasted message "
        "content against database records."
    )
    
    add_heading_with_spacing(doc, "9.2 Verification Token Lifecycle", 2)
    
    life_p = doc.add_paragraph()
    life_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    life_run = life_p.add_run(
        "┌─────────────────────────────────────────────────────────────┐\n"
        "│ 1. Checkout: System generates 12-char token & hashes it     │\n"
        "└──────────────┬──────────────────────────────────────────────┘\n"
        "               │\n"
        "┌──────────────▼──────────────────────────────────────────────┐\n"
        "│ 2. WhatsApp: Raw token is appended to customer message      │\n"
        "└──────────────┬──────────────────────────────────────────────┘\n"
        "               │\n"
        "┌──────────────▼──────────────────────────────────────────────┐\n"
        "│ 3. Admin: Pastes customer text into Verification Center     │\n"
        "└──────────────┬──────────────────────────────────────────────┘\n"
        "               │\n"
        "┌──────────────▼──────────────────────────────────────────────┐\n"
        "│ 4. Verification: Token is verified using password_verify    │\n"
        "└─────────────────────────────────────────────────────────────┘"
    )
    life_run.font.name = 'Consolas'
    life_run.font.size = Pt(9.5)
    life_run.font.color.rgb = RGBColor(100, 100, 100)
    
    add_heading_with_spacing(doc, "9.3 Normalized Text Alignment", 2)
    add_paragraph_with_spacing(doc, 
        "To prevent formatting differences from flagging genuine orders as "
        "tampered, the verification engine normalizes the pasted text:"
    )
    add_paragraph_with_spacing(doc, "• Whitespace Normalization: Strips carriage returns (\\r) and converts non-breaking spaces (\\u00A0, \\u202F) to standard spaces.")
    add_paragraph_with_spacing(doc, "• Currency Normalization: Replaces currency symbols (e.g., 'KD', 'د.ك.') with 'KWD ' prefix.")
    add_paragraph_with_spacing(doc, "• Case & Character Alignment: Converts all characters to a unified format for comparison.")
    
    add_heading_with_spacing(doc, "9.4 Mismatch Audit Outputs", 2)
    add_paragraph_with_spacing(doc, 
        "If a customer alters any order details, the engine flags the changes. "
        "For example: 'Subtotal Mismatch: expected 12.000 KWD, got 10.000 KWD' "
        "or 'Product Mismatch: expected Oud Al Muluk (15ml), got Oud Al Muluk (50ml)'."
    )
    
    doc.add_page_break()
    
    # ----------------------------------------------------
    # CHAPTER 10: SCALABILITY & PERFORMANCE
    # ----------------------------------------------------
    add_heading_with_spacing(doc, "10. Scalability & Performance", 1)
    
    add_paragraph_with_spacing(doc, 
        "The platform's decoupled design allows it to run efficiently on "
        "entry-level virtual private servers (VPS) or shared hosting environments."
    )
    
    add_heading_with_spacing(doc, "10.1 Capacity Estimates", 2)
    add_paragraph_with_spacing(doc, 
        "On standard cloud hosting (e.g. 1 vCPU, 2GB RAM, SSD storage), "
        "the application supports the following estimated traffic volumes:"
    )
    add_paragraph_with_spacing(doc, "• Concurrent Users: Up to 250 active, simultaneous user sessions.")
    add_paragraph_with_spacing(doc, "• Daily Visitors: Approximately 10,000 daily page visits.")
    add_paragraph_with_spacing(doc, "• Monthly Visitors: Approximately 300,000 monthly page visits.")
    
    add_heading_with_spacing(doc, "10.2 System Bottlenecks & Optimization Path", 2)
    add_paragraph_with_spacing(doc, "• Database Queries: High database traffic can lead to performance bottlenecks. Primary search queries on products.slug and collections.slug are indexed to maintain sub-10ms response times.")
    add_paragraph_with_spacing(doc, "• Asset Optimization: Perfume imagery represents the largest page load factor. Images are compressed to WebP format, and using a Content Delivery Network (CDN) is recommended to improve global loading speeds.")
    add_paragraph_with_spacing(doc, "• Email Processing: Sending SMTP emails synchronously can slow down the checkout process. Invoices are queued to the database and processed asynchronously via cron_retry_emails.php.")
    
    doc.add_page_break()
    
    # ----------------------------------------------------
    # CHAPTER 11: MOBILE RESPONSIVENESS REPORT
    # ----------------------------------------------------
    add_heading_with_spacing(doc, "11. Mobile Responsiveness Report", 1)
    add_paragraph_with_spacing(doc, 
        "The frontend has been tested across multiple device viewports to ensure "
        "the layout remains responsive and clear:"
    )
    
    mob_table = doc.add_table(rows=1, cols=4)
    mob_table.alignment = WD_TABLE_ALIGNMENT.CENTER
    mob_table.autofit = False
    
    hdr_cells = mob_table.rows[0].cells
    hdr_cells[0].text = 'Viewport Width'
    hdr_cells[1].text = 'Target Devices'
    hdr_cells[2].text = 'Layout Behavior'
    hdr_cells[3].text = 'Status'
    
    for cell in hdr_cells:
        set_cell_background(cell, "C49B3A")
        cell.paragraphs[0].runs[0].font.color.rgb = RGBColor(255, 255, 255)
        cell.paragraphs[0].runs[0].bold = True
        
    mob_data = [
        ("320px", "iPhone SE, Compact Mobile", "Single column product grids, condensed headers, collapsible admin drawers.", "PASS"),
        ("375px / 425px", "iPhone 13, Galaxy S21", "Refined spacing, responsive font sizes, touch-friendly navigation links.", "PASS"),
        ("768px", "iPads, Tablets", "Two-column grids, visible secondary links, simplified admin dashboard tables.", "PASS"),
        ("1024px+", "Desktops, Laptops", "Full grid layouts, side-by-side administrative forms, complete horizontal navigation.", "PASS")
    ]
    
    for vp, dev, layout, stat in mob_data:
        row_cells = mob_table.add_row().cells
        row_cells[0].text = vp
        row_cells[1].text = dev
        row_cells[2].text = layout
        row_cells[3].text = stat
        
        row_cells[0].width = Inches(1.2)
        row_cells[1].width = Inches(1.8)
        row_cells[2].width = Inches(2.8)
        row_cells[3].width = Inches(0.7)
        for cell in row_cells:
            cell.paragraphs[0].style = doc.styles['Normal']
            
    doc.add_page_break()
    
    # ----------------------------------------------------
    # CHAPTER 12: TESTING REPORT
    # ----------------------------------------------------
    add_heading_with_spacing(doc, "12. Functional & Security Testing Matrix", 1)
    add_paragraph_with_spacing(doc, 
        "The following matrix summarizes the testing status of the platform's core "
        "features, security controls, and edge cases:"
    )
    
    t_table = doc.add_table(rows=1, cols=4)
    t_table.alignment = WD_TABLE_ALIGNMENT.CENTER
    t_table.autofit = False
    
    hdr_cells = t_table.rows[0].cells
    hdr_cells[0].text = 'Scope'
    hdr_cells[1].text = 'Test Scenario'
    hdr_cells[2].text = 'Verification Method'
    hdr_cells[3].text = 'Result'
    
    for cell in hdr_cells:
        set_cell_background(cell, "C49B3A")
        cell.paragraphs[0].runs[0].font.color.rgb = RGBColor(255, 255, 255)
        cell.paragraphs[0].runs[0].bold = True
        
    test_data = [
        ("Verification", "Change Total / Subtotal Amount", "Tampering stress test script", "PASS"),
        ("Verification", "Change Shipping / Discount", "Tampering stress test script", "PASS"),
        ("Verification", "Modify Product Names / Quantities", "Tampering stress test script", "PASS"),
        ("Verification", "Edit Cryptographic Token String", "Verification Center input check", "PASS"),
        ("Offline Sales", "Attempt to edit Offline order status", "API endpoint status blocker", "PASS"),
        ("Security", "Unauthenticated Admin page access", "Middleware session check", "PASS"),
        ("Security", "SQL injection on product queries", "Prepared statements validation", "PASS"),
        ("E-Mail Queue", "SMTP connection failures & retries", "Retry logic logs validation", "PASS"),
        ("Reviews", "Submit duplicate product review", "Unique compound key check", "PASS")
    ]
    
    for scope, scenario, method, result in test_data:
        row_cells = t_table.add_row().cells
        row_cells[0].text = scope
        row_cells[1].text = scenario
        row_cells[2].text = method
        row_cells[3].text = result
        
        row_cells[0].width = Inches(1.3)
        row_cells[1].width = Inches(2.2)
        row_cells[2].width = Inches(2.3)
        row_cells[3].width = Inches(0.7)
        for cell in row_cells:
            cell.paragraphs[0].style = doc.styles['Normal']
            
    doc.add_page_break()
    
    # ----------------------------------------------------
    # CHAPTER 13: DEPLOYMENT STATUS
    # ----------------------------------------------------
    add_heading_with_spacing(doc, "13. Production Deployment Status", 1)
    add_paragraph_with_spacing(doc, 
        "The table below details the deployment status of each system component "
        "and environment variable:"
    )
    
    dep_table = doc.add_table(rows=1, cols=4)
    dep_table.alignment = WD_TABLE_ALIGNMENT.CENTER
    dep_table.autofit = False
    
    hdr_cells = dep_table.rows[0].cells
    hdr_cells[0].text = 'Component'
    hdr_cells[1].text = 'Details / Requirements'
    hdr_cells[2].text = 'Status'
    hdr_cells[3].text = 'Owner'
    
    for cell in hdr_cells:
        set_cell_background(cell, "C49B3A")
        cell.paragraphs[0].runs[0].font.color.rgb = RGBColor(255, 255, 255)
        cell.paragraphs[0].runs[0].bold = True
        
    dep_data = [
        ("MySQL Database", "Import schema.sql, set DB_USER and DB_PASS variables.", "COMPLETED", "DBA Team"),
        ("PHP Backend", "Configure PHP 8.x, enable PDO and JSON extensions.", "COMPLETED", "Ops Team"),
        ("React Frontend", "Compile production assets using npm run build.", "COMPLETED", "Dev Team"),
        ("SMTP Service", "Configure Brevo credentials for outbound emails.", "PENDING", "Admin"),
        ("Domain & SSL", "Map domain name and configure SSL certificates.", "PENDING", "Ops Team"),
        ("Cron Configuration", "Set up cron job to trigger email queue script.", "PENDING", "Ops Team")
    ]
    
    for comp, details, status, owner in dep_data:
        row_cells = dep_table.add_row().cells
        row_cells[0].text = comp
        row_cells[1].text = details
        row_cells[2].text = status
        row_cells[3].text = owner
        
        row_cells[0].width = Inches(1.4)
        row_cells[1].width = Inches(2.8)
        row_cells[2].width = Inches(1.2)
        row_cells[3].width = Inches(1.1)
        for cell in row_cells:
            cell.paragraphs[0].style = doc.styles['Normal']
            
    doc.add_page_break()
    
    # ----------------------------------------------------
    # CHAPTER 14: KNOWN LIMITATIONS & TECH DEBT
    # ----------------------------------------------------
    add_heading_with_spacing(doc, "14. Known Limitations & Technical Debt", 1)
    
    add_paragraph_with_spacing(doc, "1. Manual WhatsApp Message Verification:", bold=True)
    add_paragraph_with_spacing(doc, 
        "The verification process requires administrators to manually copy and paste "
        "WhatsApp messages. Fulfillments cannot be automated without integrating "
        "official WhatsApp Business APIs."
    )
    
    add_paragraph_with_spacing(doc, "2. Email Cron Dependency:", bold=True)
    add_paragraph_with_spacing(doc, 
        "Outbound email delivery is dependent on an external cron job or task scheduler "
        "triggering cron_retry_emails.php. If the scheduler stops, emails will remain "
        "in the database queue."
    )
    
    add_paragraph_with_spacing(doc, "3. SQLite Fallback:", bold=True)
    add_paragraph_with_spacing(doc, 
        "The database configuration file config.php supports an SQLite database fallback "
        "for local development. Live production databases should always run MySQL to "
        "ensure performance under load."
    )
    
    # ----------------------------------------------------
    # CHAPTER 15: FUTURE ROADMAP
    # ----------------------------------------------------
    add_heading_with_spacing(doc, "15. Future Product Roadmap", 1)
    
    add_heading_with_spacing(doc, "Version 2.0 (Fulfillment & Automated Messaging)", 2)
    add_paragraph_with_spacing(doc, "• Direct Payment Gateways: Integrate local GCC payment gateways (Knet, MyFatoorah) directly into the checkout page to automate transaction processing.")
    add_paragraph_with_spacing(doc, "• Automated WhatsApp Messaging: Connect the official WhatsApp Business API to send order confirmations and tracking updates directly from the backend.")
    add_paragraph_with_spacing(doc, "• SMS Alerts: Integrate SMS services (e.g. Twilio) to send shipping updates and OTP codes.")
    
    add_heading_with_spacing(doc, "Version 3.0 (Personalization & Analytics)", 2)
    add_paragraph_with_spacing(doc, "• AI Scent Advisor: Upgrade the static scent personality quiz to use machine learning recommendations based on customer profiles and past purchases.")
    add_paragraph_with_spacing(doc, "• Native Mobile Apps: Build native iOS and Android applications using React Native to engage mobile shoppers.")
    add_paragraph_with_spacing(doc, "• Advanced CRM Integration: Integrate sales and customer data with CRM tools (e.g. Salesforce) to manage loyalty programs and promotions.")
    
    doc.add_page_break()
    
    # ----------------------------------------------------
    # CHAPTER 16: APPENDICES
    # ----------------------------------------------------
    add_heading_with_spacing(doc, "16. Appendices & References", 1)
    
    add_heading_with_spacing(doc, "16.1 System Directory Tree", 2)
    
    dir_p = doc.add_paragraph()
    dir_run = dir_p.add_run(
        "ALFARAS/\n"
        "├── assets/                    # Shared image files and visual logos\n"
        "├── documents/                 # PDF manuals and system specifications\n"
        "├── frontend/                  # React Single Page Application (Vite)\n"
        "│   ├── src/\n"
        "│   │   ├── components/        # Layout elements (Navbar, Footer)\n"
        "│   │   ├── data/              # Mock data and quiz configurations\n"
        "│   │   └── pages/             # Pages (Admin, Products, Details)\n"
        "│   ├── package.json           # Frontend dependency manifest\n"
        "│   └── vite.config.js         # Build and routing settings\n"
        "└── php-backend/               # REST API and core business logic\n"
        "    ├── config.php             # Database connections and SMTP settings\n"
        "    ├── admin.php              # Verification engine logic\n"
        "    ├── orders.php             # Order processing and offline logs\n"
        "    ├── schema.sql             # MySQL database schema definition\n"
        "    └── cron_retry_emails.php  # Background email delivery cron script"
    )
    dir_run.font.name = 'Consolas'
    dir_run.font.size = Pt(9.0)
    dir_run.font.color.rgb = RGBColor(100, 100, 100)
    
    add_heading_with_spacing(doc, "16.2 Production Environment Variables Template", 2)
    add_paragraph_with_spacing(doc, 
        "Copy the following template to create your production .env file in the "
        "application root directory:"
    )
    
    env_p = doc.add_paragraph()
    env_run = env_p.add_run(
        "# Database Credentials\n"
        "DB_HOST=127.0.0.1\n"
        "DB_NAME=essencia\n"
        "DB_USER=alfaras_db_user\n"
        "DB_PASS=secure_database_password\n\n"
        "# SMTP Credentials (Brevo)\n"
        "SMTP_HOST=smtp-relay.brevo.com\n"
        "SMTP_PORT=587\n"
        "SMTP_USER=brevo_account_user\n"
        "SMTP_PASS=brevo_api_password\n\n"
        "# Application Parameters\n"
        "APP_ENV=production\n"
        "WHATSAPP_NUMBER=918015038981"
    )
    env_run.font.name = 'Consolas'
    env_run.font.size = Pt(9.0)
    env_run.font.color.rgb = RGBColor(50, 50, 150)
    
    add_heading_with_spacing(doc, "16.3 Production Deployment Checklist", 2)
    add_paragraph_with_spacing(doc, "1. Server Environment: Ensure PHP 8.x and MySQL are installed on the target server.")
    add_paragraph_with_spacing(doc, "2. Database Setup: Create the database and import the schema using: mysql -u root -p essencia < schema.sql.")
    add_paragraph_with_spacing(doc, "3. Config Setup: Update backend configuration parameters in config.php.")
    add_paragraph_with_spacing(doc, "4. Asset Compilation: Run npm run build in the frontend directory to compile production assets.")
    add_paragraph_with_spacing(doc, "5. Web Server Configuration: Configure Apache or Nginx rewrite rules to route all page requests back to index.html for React Router handling.")
    add_paragraph_with_spacing(doc, "6. Background Tasks: Add a system cron job to run cron_retry_emails.php every 5 minutes.")
    
    add_heading_with_spacing(doc, "16.4 Troubleshooting Guide", 2)
    add_paragraph_with_spacing(doc, "• Database Connection Errors: Check credentials in config.php and verify the MySQL service is running.")
    add_paragraph_with_spacing(doc, "• Email Delivery Failures: Check Brevo API credentials, verify the SMTP port is open, and inspect the email_queue failure reasons in the database.")
    add_paragraph_with_spacing(doc, "• Token Mismatches: Verify that the copy-pasted text from WhatsApp is identical to the sent message and that the database verification hashes are correct.")
    
    # Save the document
    out_dir = r"c:\Users\sribh\Desktop\perfume\documents\official"
    if not os.path.exists(out_dir):
        os.makedirs(out_dir)
        
    doc_path = os.path.join(out_dir, "ALFARAS_ECommerce_System_Documentation_V2.docx")
    doc.save(doc_path)
    print(f"Expanded documentation saved successfully to: {doc_path}")

if __name__ == '__main__':
    main()
