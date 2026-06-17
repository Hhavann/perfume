# ALFARAS — الفرس
## System & User Requirements Document
**Version:** 1.1 · **Date:** June 2026 · **Status:** Production-Ready

---

## 1. Executive Summary

ALFARAS is a luxury Arabian fragrance e-commerce website offering a curated collection of oud and premium perfumes. Orders are fulfilled via WhatsApp coordination. The platform is a full-stack web application built on **React (Vite) frontend** + **PHP 8 backend** + **MySQL database**, deployable on cPanel shared hosting or Vercel.

---

## 2. User Requirements (What Users Can Do)

### 2.1 Browsing & Discovery
| # | Requirement | Status |
|---|---|---|
| U1 | View all products in a grid with name, image, price, and brand | ✅ Implemented |
| U2 | Filter products by fragrance note, brand, and price range | ✅ Implemented |
| U3 | Search products by name or brand | ✅ Implemented |
| U4 | View detailed product page with sizes, notes, and description | ✅ Implemented |
| U5 | Take a fragrance quiz to get personalised recommendations | ✅ Implemented |
| U6 | Browse curated collections | ✅ Implemented |

### 2.2 Shopping & Cart
| # | Requirement | Status |
|---|---|---|
| U7 | Add products to cart with selected size (30ml/50ml/100ml) | ✅ Implemented |
| U8 | View cart drawer from any page | ✅ Implemented |
| U9 | Update quantity or remove items in cart | ✅ Implemented |
| U10 | Cart persists across page refreshes (localStorage) | ✅ Implemented |
| U11 | Apply coupon codes for discounts | ✅ Implemented |
| U12 | See free shipping threshold (₹999+) | ✅ Implemented |

### 2.3 Checkout & Orders
| # | Requirement | Status |
|---|---|---|
| U13 | Fill delivery details (name, phone, address, city, state, pin) | ✅ Implemented |
| U14 | Confirm order via WhatsApp redirect with pre-filled order message | ✅ Implemented |
| U15 | Order is saved to database before WhatsApp opens | ✅ Implemented |
| U16 | View Order Confirmation page with Order ID after placing order | ✅ Fixed (route was missing) |
| U17 | Resend WhatsApp message from Order Confirmation page if redirect failed | ✅ Implemented |

### 2.4 User Accounts
| # | Requirement | Status |
|---|---|---|
| U18 | Register with name, email, phone, password | ✅ Implemented |
| U19 | Login / logout | ✅ Implemented |
| U20 | Edit profile (name, email, phone) | ✅ Implemented |
| U21 | View personal order history with status and item breakdown | ✅ Implemented |
| U22 | Wishlist products and view wishlist on profile | ✅ Implemented |
| U23 | Profile tabs (Order History / Wishlist / Edit Profile) in styled box | ✅ Fixed |

### 2.5 Admin
| # | Requirement | Status |
|---|---|---|
| U24 | Admin login and protected dashboard | ✅ Implemented |
| U25 | Manage products (add/edit/delete/restore with Cloudinary images) | ✅ Implemented |
| U26 | View all orders, update order status | ✅ Implemented |
| U27 | Manage coupon codes | ✅ Implemented |
| U28 | Analytics dashboard (revenue, top products, recent orders) | ✅ Implemented |
| U29 | Admins blocked from placing orders | ✅ Implemented |

---

## 3. System Requirements (How the System Works)

### 3.1 Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | React 18 + Vite | SPA, code-splitting, lazy loading |
| Styling | Tailwind CSS + Custom CSS | Design system (dark/gold theme) |
| Routing | React Router v6 | Client-side navigation |
| State | React Context + localStorage | Cart, wishlist, auth persistence |
| Backend | PHP 8.x | REST API endpoints |
| Database | MySQL 8 | Persistent storage |
| Sessions | PHP native sessions | Auth & CSRF token storage |
| Images | Cloudinary CDN | Product image hosting |
| Orders | WhatsApp wa.me | Order communication channel |

### 3.2 Architecture Diagram

```
[User Browser]
      │
      ▼
[React SPA (Vite dist)]         ← Static files on cPanel / Vercel
      │  fetch + credentials:include
      ▼
[PHP Backend API]               ← Shared hosting / cPanel PHP
      │  PDO + Prepared statements
      ▼
[MySQL Database]                ← cPanel MySQL or RDS
      │
      ▼
[WhatsApp wa.me]                ← Order communication
```

### 3.3 Security Model

| Feature | Implementation |
|---|---|
| CSRF Protection | Per-session token validated on all POST/DELETE requests |
| SQL Injection | 100% PDO prepared statements — no raw SQL concatenation |
| XSS Prevention | `sanitize_input()` via `htmlspecialchars` on all inputs |
| Password Storage | `password_hash(PASSWORD_DEFAULT)` — bcrypt |
| Session Security | `httpOnly`, `SameSite=Lax`, optional `Secure` flag |
| Rate Limiting | Session-based rate limits on login (10/min) and register (5/min) |
| Admin Guard | `verify_admin_session()` on all admin endpoints |
| CORS | Dynamic origin allowlist — no wildcard when credentials are used |

---

## 4. Concurrency & Multi-User Handling

This is a critical section. Here is exactly how the system handles simultaneous users.

### 4.1 How Many Users Can It Handle?

| Hosting Type | Concurrent Users (Estimated) | Notes |
|---|---|---|
| cPanel Shared Hosting | ~50–200 concurrent | Depends on RAM and PHP workers |
| cPanel VPS (2 vCPU, 4GB) | ~500–1000 concurrent | With connection pooling |
| Vercel (frontend) + cPanel API | ~10,000+ (frontend) | Vercel scales to CDN edge; bottleneck is the PHP API |

The **frontend is stateless and fully served from CDN**, so it scales to millions. The bottleneck is the **PHP + MySQL backend**.

### 4.2 Stock Race Condition — What Happens When 2 Users Buy the Last Item at the Same Time?

This is handled at the **database transaction level** using `FOR UPDATE` row locking:

```php
// In orders.php — inside db()->beginTransaction()

$stmt = db()->prepare(
  'SELECT stock, name, is_active FROM products WHERE id = ? FOR UPDATE'
);
$stmt->execute([$pid]);
```

**`FOR UPDATE`** acquires an **exclusive row-level lock** on the product row. Here's the exact flow:

```
User A                          User B
  │                               │
  ├─ BEGIN TRANSACTION            ├─ BEGIN TRANSACTION
  │                               │
  ├─ SELECT stock FOR UPDATE      ├─ SELECT stock FOR UPDATE
  │  → Gets lock, stock = 1      │  → BLOCKED — waits for User A's lock
  │                               │
  ├─ stock >= qty? YES            │
  ├─ INSERT order                 │
  ├─ UPDATE stock = stock - 1     │
  ├─ COMMIT → stock = 0           │
                                  │  → Lock released
                                  │  → SELECT stock FOR UPDATE
                                  │  → Gets lock, stock = 0
                                  │
                                  ├─ stock >= qty? NO (0 < 1)
                                  ├─ ROLLBACK
                                  └─ respond: "Insufficient stock"
```

**Result:** Only one user gets the product. The second user sees a clear error message: *"Insufficient stock: [Product Name] only has 0 left."*

### 4.3 Coupon Race Condition — Two Users Apply the Same Limited Coupon

Handled by checking `used_count >= usage_limit` **inside the same transaction** (after stock locks), then incrementing atomically:

```php
UPDATE coupons SET used_count = used_count + 1 WHERE id = ?
```

MySQL's atomic `used_count + 1` prevents double-decrement without explicit locking.

### 4.4 Session Isolation

Every user has their own **PHP session** (cookie-based). Sessions are:
- **Isolated** per browser/device  
- **Validated** server-side for every authenticated request  
- **Rotated** on login (`session_regenerate_id(true)`) to prevent session fixation
- **Expired** after 2 hours of inactivity

---

## 5. Data Flow — WhatsApp Order Journey

```
1. User fills checkout form
2. Frontend validates form (JS)
3. POST /api/orders.php
   ├─ Backend validates session (user must be logged in or guest)
   ├─ BEGIN TRANSACTION
   ├─ FOR EACH item:
   │   ├─ SELECT stock FOR UPDATE  ← locks row
   │   ├─ Check is_active & stock >= qty
   │   ├─ If fail → ROLLBACK → error to user
   │   └─ Accumulate subtotal
   ├─ Validate coupon (if any)
   ├─ INSERT orders row
   ├─ INSERT order_items rows
   ├─ UPDATE products stock -= qty
   ├─ UPDATE coupons used_count += 1 (if coupon)
   └─ COMMIT → returns { success, orderId }
4. Frontend receives orderId
5. setPlaced(true) ← prevents empty-cart redirect bug
6. clearCart()
7. window.open(whatsapp_url) ← opens WA in new tab
8. navigate('/order-confirmation?orderId=...')
9. User sees confirmation page with Order ID
10. Admin sees order in dashboard with status "WhatsApp Pending"
11. Admin updates status → Confirmed → Paid → Shipped → Delivered
```

---

## 6. Deployment Guide

### 6.1 cPanel Deployment

**Step 1 — Build Frontend**
```bash
cd frontend
# Set your domain in .env:
# VITE_BASE_PATH=/
# VITE_API_BASE=https://yourdomain.com/api
npm run build
```

**Step 2 — Upload Files**
- Upload `frontend/dist/*` → `public_html/` (or your subdomain root)
- Upload `php-backend/*` → `public_html/api/`
- Upload `.env` → one level **above** `public_html` (e.g., `/home/username/.env`)

**Step 3 — Database**
- Create MySQL database in cPanel → MySQL Databases
- Import `php-backend/schema.sql`
- Update `.env` with cPanel DB credentials

**Step 4 — Environment**
```ini
# .env for production cPanel
FRONTEND_URL=https://yourdomain.com
FORCE_HTTPS=true
APP_ENV=production
VITE_WHATSAPP_PHONE=91XXXXXXXXXX
```

**Step 5 — PHP Path Fix**
In `config.php`, the `.env` loader reads `dirname(__DIR__) . '/.env'`. Make sure `.env` is one folder above `api/`.

### 6.2 Vercel Deployment (Frontend Only)

```bash
cd frontend
npx vercel --prod
```

Set these in Vercel Dashboard → Environment Variables:
```
VITE_API_BASE = https://yourdomain.com/api
VITE_WHATSAPP_PHONE = 91XXXXXXXXXX
VITE_BASE_PATH = /
```

The `vercel.json` in the frontend folder handles SPA routing automatically.

### 6.3 No Hardcoded URLs — How It Works

| Variable | Used Where | Value in Dev | Value in Prod |
|---|---|---|---|
| `VITE_API_BASE` | api.js base URL | `/api` (Vite proxy) | `https://yourdomain.com/api` |
| `VITE_WHATSAPP_PHONE` | Checkout, Confirmation | `918015038981` | Your actual WA number |
| `VITE_BASE_PATH` | Vite router base | `/` | `/` or `/alfaras/` |
| `FRONTEND_URL` | PHP CORS allowlist | `http://localhost:5173` | `https://yourdomain.com` |

---

## 7. Known Bugs Fixed in This Version

| Bug | Root Cause | Fix Applied |
|---|---|---|
| "Lost in Desert" after WhatsApp redirect | `/order-confirmation` route was missing from `App.jsx` | Added the route |
| Cart redirect mid-checkout | `clearCart()` triggered empty-cart guard before navigation | Added `placed` state flag |
| Order history empty / 403 error | `fetch()` missing `credentials:'include'` → PHP session lost | Added `credentials:'include'` |
| Profile tabs not aligned (all clumped) | `tab-list`/`tab-button` CSS classes were never defined | Replaced with inline-styled pill tab box |
| CORS error with credentials | `Access-Control-Allow-Origin: *` incompatible with `credentials:include` | Dynamic origin CORS allowlist |
| Session expiry in 30 minutes | Too short for shopping session | Extended to 2 hours |
| Hard 403 on order fetch | No distinction between "not logged in" vs "wrong user" | 401 with clear re-login message |

---

## 8. Non-Functional Requirements

| Requirement | Target | How |
|---|---|---|
| Page load time | < 2s first load | Vite code-splitting, lazy imports, CDN images |
| Image delivery | Fast global | Cloudinary CDN with automatic format optimization |
| Mobile responsiveness | All screens ≥ 320px | Tailwind responsive classes, tested breakpoints |
| SEO | Basic meta tags | `<title>`, `<meta description>` per page |
| Accessibility | WCAG AA color contrast | Gold on dark passes 4.5:1 ratio |
| Security | Hardened | CSRF, prepared statements, bcrypt, rate limits |
| Uptime | Depends on host | cPanel SLA typically 99.9% |

---

*Document prepared by Antigravity AI · ALFARAS Development Team · June 2026*
