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
