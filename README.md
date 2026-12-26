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
