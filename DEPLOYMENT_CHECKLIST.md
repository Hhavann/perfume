# ALFARAS – cPanel Production Deployment Checklist

This document details the checklist and exact structure required to deploy the ALFARAS system on a cPanel Apache server.

---

## 1. Required Folder Structure (Deployment Package)
The compiled package in the `deployment/` directory contains:
- `assets/` (Static frontend assets)
  - `collections/` (Images for product collections)
  - `uploads/` (Target folder for image uploads)
    - `.htaccess` (Execution prevention policy script matches)
  - `banner.png` (Palace hero banner)
- `api/` (PHP backend scripts matching routing endpoints)
- `index.html` (Vite SPA template entrypoint)
- `.htaccess` (Main Apache routing and security configuration block)
- `env.example` (Environment configuration template)

---

## 2. Upload Locations on cPanel

- **Main Frontend & Router**:
  - Location: `public_html/` (or your subdomain directory, e.g. `public_html/perfume/`)
  - Files to upload: Copy the contents of the `/deployment/` directory directly here (including `.htaccess` and `index.html`).

- **Secure Assets & Uploads**:
  - Location: `public_html/assets/uploads/`
  - Permission: Set directory permissions to `755` (Read/Write/Execute for owner, Read/Execute for others).
  - Safety Check: Confirm that `.htaccess` resides inside `uploads/` to deny script execution.

---

## 3. Production Environment Variables (`.env`)

Create a `.env` file in the **root of your upload directory** (i.e. `public_html/.env`). Configure the following variables matching your live credentials:

### Database Settings
- `DB_HOST`: Database server hostname (usually `localhost` or `127.0.0.1` on cPanel).
- `DB_NAME`: Database name created in cPanel MySQL Database Wizard.
- `DB_USER`: Database username.
- `DB_PASS`: Database password.

### Deployment Settings
- `FORCE_HTTPS`: Set to `true` to enforce SSL redirection.
- `APP_ENV`: Set to `production` (disables raw PHP startup error outputs).
- `FRONTEND_URL`: The production URL of the site, e.g., `https://alfaras.in`.
- `VITE_BASE_PATH`: Set to `/` (if hosting in root) or the subdirectory name (e.g. `/perfume/`).

### Live Chat & WhatsApp
- `VITE_WHATSAPP_PHONE`: Target WhatsApp phone number (e.g. `918015038981`).
- `VITE_WHATSAPP_PHONE_DISPLAY`: Display name for contacts (e.g. `+91 80150 38981`).
- `VITE_TAWK_PROPERTY_ID`: `6a2f91543ec1a41d474c45e7`
- `VITE_TAWK_WIDGET_ID`: `1jr4svcuv`

### Emails (Brevo Integration)
- `BREVO_API_KEY`: Brevo transaction API key.
- `BREVO_SENDER_EMAIL`: Authorized sender email (e.g., `treasury@alfaras.in`).
- `BREVO_SENDER_NAME`: Sender display name (e.g., `ALFARAS Perfumes`).

---

## 4. Final Step-by-Step Deployment Steps

- [ ] **Step 1: Database Setup**
  1. Open **MySQL Database Wizard** in cPanel.
  2. Create a database named `essencia` (or customized name).
  3. Create a database user and assign all privileges to the database.
  4. Import the schema SQL dump located at `php-backend/schema.sql` using cPanel **phpMyAdmin**.

- [ ] **Step 2: File Upload**
  1. Open **cPanel File Manager** or connect via FTP (using FileZilla).
  2. Upload all contents of the local `/deployment/` directory into `public_html/`.
  3. Ensure hidden files (like `.htaccess`) are uploaded and visible.

- [ ] **Step 3: Setup Production Environment**
  1. In `public_html/`, create a new file named `.env`.
  2. Copy settings from `env.example` and populate with production MySQL, Brevo, and domain details.
  3. Verify permissions on `.env` are set to `600` or `644` to prevent public access.

- [ ] **Step 4: Verify SSL Certificate**
  1. Verify the site has an active SSL certificate (AutoSSL or Let's Encrypt).
  2. Confirm `FORCE_HTTPS=true` is set in `.env` to enforce HTTPS traffic.

- [ ] **Step 5: Operational Verification**
  1. Load the website in your browser. Verify the Tawk.to live chat button displays in the bottom-right corner.
  2. Navigate to the shop, add items, and checkout via WhatsApp. Check if the verification token is appended.
  3. Log in to the Admin Dashboard (at `/admin`) and verify that the Sales charts, Coupons, and Support Analytics load correctly.
