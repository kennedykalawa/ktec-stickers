# Sticker Studio

Custom sticker design, pricing, WhatsApp order sharing, and A4 admin print-sheet arrangement web app.

## Tech Stack
- **Architecture:** Feature-Based Modular Monolith
- **Frontend:** React + JavaScript (Vite), Pure Vanilla CSS (`DM Sans` + `DM Mono`, `lucide-react` icons, `[data-theme="dark"]` dark mode, no `:root` CSS variables)
- **Backend:** Node.js + Express + MySQL (`mysql2`)

## Documentation
- Full architecture, ER diagram, sequence flows, and API contracts: [docs/SYSTEM_DESIGN.md](docs/SYSTEM_DESIGN.md)

## Quick Start (Local Development)

### 1. Database Setup
Import the schema into MySQL:
```bash
mysql -u root -p < server/database/schema.sql
```

### 2. Backend (`server/`)
```bash
cd server
cp .env.example .env
# Edit .env with your MySQL credentials, JWT_SECRET, and WHATSAPP_BUSINESS_NUMBER
npm install
npm test
npm run dev
```
The API runs on `http://localhost:5000` (health check: `GET /api/health`).

### 3. Frontend (`client/`)
```bash
cd client
npm install
npm run dev
```
The React app runs on `http://localhost:5173` and proxies `/api` and `/uploads` to the Express backend.

## Build Phases
- **Phase 1 (Done):** Project structure, MySQL schema, Auth module, Base CSS & Dark Mode, Health check.
- **Phase 2 (Next):** Pricing tiers & Backend `stickers` feature (upload, save, WhatsApp tracking).
- **Phase 3:** Customer Sticker Studio (image upload, edit, text/badge creator, live KES price, WhatsApp share).
- **Phase 4:** Admin Dashboard & A4 Sheet Arranger (filter orders, drag/rotate/auto-pack onto A4, 300 DPI export).
