# Ktec Stickers — Visual System Design & Architecture

> **Architecture:** Feature-Based Modular Monolith  
> **Frontend:** React + JavaScript (Vite) · Pure Vanilla CSS (no `:root` variables, `[data-theme="dark"]` dark mode) · DM Sans & DM Mono · Lucide Icons  
> **Backend:** Node.js + Express + MySQL (`mysql2`)

---

## 1. The Big Picture — How Everything Connects

```mermaid
flowchart LR
    subgraph Customer["Customer (Browser / Phone)"]
        Shop["Shop Stickers Tab"]
        Studio["Sticker Studio (Canvas)"]
        Bag["Order Bag & A4 Preview"]
        Share["WhatsApp Share"]
    end

    subgraph Backend["Express Modular Monolith (server/src)"]
        API["app.js (Security Headers + No-Cache + CORS)"]
        Auth["auth/ (Login + Rate Limit + JWT)"]
        Stickers["stickers/ (Pricing + Upload + Catalog)"]
        Sheets["sheets/ (A4 Layout + Print Batch)"]
        Shared["shared/ (MySQL Pool + Multer 50MB)"]
    end

    subgraph Storage["Storage"]
        DB[("MySQL (sticker_shop)")]
        Files[("Disk (/uploads/stickers)")]
    end

    subgraph Admin["Admin (Hidden /admin Route)"]
        Login["Credential-Only Login (In-Memory JWT)"]
        Orders["Orders + Sticker Editor"]
        Catalog["Sticker Catalog (Bulk/Folder Upload)"]
        Pricing["Dynamic Pricing Settings"]
        A4["A4 Sheet Arranger (300 DPI Export)"]
    end

    Shop -->|"Customize or Order"| Studio
    Studio -->|"Add multiple"| Bag
    Studio -->|"Save 300 DPI PNG"| API
    Bag -->|"Save all items"| API
    Share -->|"Opens wa.me order"| Customer

    API --> Auth
    API --> Stickers
    API --> Sheets
    Auth --> Shared
    Stickers --> Shared
    Sheets -->|"Reads stickers via service"| Stickers
    Shared --> DB
    Shared --> Files

    Login -->|"POST /api/auth/login"| Auth
    Orders -->|"GET/PUT /api/stickers"| Stickers
    Catalog -->|"POST /api/stickers/catalog"| Stickers
    Pricing -->|"PUT /api/stickers/pricing"| Stickers
    A4 -->|"POST /api/sheets"| Sheets
```

---

## 2. How Each Feature Connects (Module Boundaries)

```mermaid
flowchart TD
    AppJS["server/src/app.js"] --> AuthMod["features/auth"]
    AppJS --> StickersMod["features/stickers"]
    AppJS --> SheetsMod["features/sheets"]

    SheetsMod -->|"Calls getStickersByCodes() & changeStickerStatus()"| StickersMod

    AuthMod --> SharedMod["shared/ (db.js, env.js, auth-guard.js, rate-limit.js, upload.js)"]
    StickersMod --> SharedMod
    SheetsMod --> SharedMod
```

**Core Rule:** Features never query another feature's MySQL tables directly. `sheets` asks `stickers.service.js` for sticker metadata and status updates, keeping every module clean and replaceable.

---

## 3. Order Lifecycle (From Design to Printed A4 Sheet)

```mermaid
stateDiagram-v2
    [*] --> saved: Customer saves sticker or Order Bag
    saved --> sent_whatsapp: Customer clicks "Send on WhatsApp"
    sent_whatsapp --> paid: Admin confirms M-Pesa/cash payment
    saved --> paid: Admin marks direct order paid
    paid --> printed: Admin exports A4 Sheet & marks Printed
    printed --> [*]
```

---

## 4. Security & Authentication Flow

```mermaid
flowchart LR
    User["Visitor at /"] -->|"Sees only Studio & Shop"| PublicUI["No Admin Links Visible"]
    AdminUser["Admin visits /admin"] -->|"Token kept ONLY in RAM"| LoginForm["Credential-Only Login"]
    LoginForm -->|"POST /api/auth/login"| RateLimit["Rate Limiter (10 tries / 15 min)"]
    RateLimit -->|"bcrypt check + 1h JWT"| AdminPanel["Admin Dashboard"]
    AdminPanel -->|"Leaves /admin or Refreshes"| Wiped["Token Wiped Immediately"]
```

- **No `localStorage` or `sessionStorage` tokens:** Leaving `/admin` or refreshing wipes the JWT from memory, requiring fresh credentials.
- **No public signup:** Admin accounts are created only via CLI (`npm run seed:admin -- <user> <pass>`).
- **Download Protection:** Public previews disable right-click/drag, remove download buttons, and overlay a `KTEC STICKERS` watermark while keeping the clean 300 DPI PNG on the server for printing.

---

## 5. MySQL Database Schema (ER Diagram)

```mermaid
erDiagram
    admins {
        INT id PK
        VARCHAR username UK
        VARCHAR password_hash
        TIMESTAMP created_at
    }

    stickers {
        INT id PK
        VARCHAR short_code UK
        VARCHAR customer_name
        VARCHAR customer_phone
        ENUM size_tier "small | medium | half_a4 | a4"
        INT width_mm
        INT height_mm
        INT quantity
        DECIMAL unit_price
        DECIMAL total_price
        ENUM finish "glossy | matte | transparent"
        TEXT notes
        VARCHAR image_path
        JSON canvas_json
        ENUM status "saved | sent_whatsapp | paid | printed"
        DATETIME whatsapp_sent_at
    }

    catalog_stickers {
        INT id PK
        VARCHAR title
        VARCHAR category
        VARCHAR image_path
        ENUM default_size_tier
    }

    pricing_tiers {
        VARCHAR id PK
        VARCHAR label
        INT width_mm
        INT height_mm
        DECIMAL unit_price_kes
    }

    pricing_finishes {
        VARCHAR id PK
        VARCHAR label
        DECIMAL extra_per_unit_kes
    }

    print_sheets {
        INT id PK
        VARCHAR title
        ENUM paper_size "a4"
        JSON layout_json
        ENUM status "draft | printed"
    }
```
