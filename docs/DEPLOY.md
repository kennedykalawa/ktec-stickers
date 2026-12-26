# Ktec Stickers — Step-by-Step Free 24/7 Deployment Guide

This guide deploys **Ktec Stickers** for **\$0/month** with 24/7 uptime (your laptop can stay off):
- **Frontend:** Vercel (Free Hobby)
- **Backend API:** Render.com (Free Web Service)
- **MySQL Database:** TiDB Cloud Serverless or Aiven (Free MySQL)
- **Sticker Image Storage:** Cloudinary (Free 25 GB)

---

## Step 1: Push Your Latest Code to GitHub
```bash
cd ~/Projects/ktec-stickers
git push -u origin Web-Dev
```
*(Optional: if you also want `main` on GitHub to match `Web-Dev`, run `git push origin Web-Dev:main`.)*

---

## Step 2: Create a Free MySQL Database (TiDB Cloud)
1. Go to [tidbcloud.com](https://tidbcloud.com) and sign in with GitHub.
2. Create a **Serverless** cluster (Free tier).
3. Click **Connect** → copy your connection details:
   - `DB_HOST` (e.g. `gateway01.eu-central-1.prod.aws.tidbcloud.com`)
   - `DB_PORT` (`4000`)
   - `DB_USER`
   - `DB_PASSWORD`
4. Import `server/database/schema.sql` using the TiDB SQL Editor (or `mysql` CLI):
   ```bash
   mysql -h <DB_HOST> -P 4000 -u <DB_USER> -p<DB_PASSWORD> --ssl-mode=VERIFY_IDENTITY < server/database/schema.sql
   ```

---

## Step 3: Create Free Image Storage (Cloudinary)
1. Sign up at [cloudinary.com](https://cloudinary.com) (Free plan).
2. On the Dashboard, copy your **API Environment variable** (`CLOUDINARY_URL`), which looks like:
   ```text
   cloudinary://123456789012345:AbCdEfGhIjKlMnOpQrStUvWxYz@your_cloud_name
   ```

---

## Step 4: Deploy the Backend (`server/`) on Render
1. Go to [render.com](https://render.com) → **New +** → **Web Service**.
2. Connect your `kennedykalawa/ktec-stickers` repo (`Web-Dev` branch).
3. Configure:
   - **Root Directory:** `server`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** `Free`
4. Add **Environment Variables**:
   ```env
   PORT=5000
   DB_HOST=<your-tidb-host>
   DB_PORT=4000
   DB_USER=<your-tidb-user>
   DB_PASSWORD=<your-tidb-password>
   DB_NAME=sticker_shop
   DB_SSL=true
   JWT_SECRET=<paste-a-long-random-32+-char-string>
   WHATSAPP_BUSINESS_NUMBER=254745724768
   CLOUDINARY_URL=<your-cloudinary-url>
   CLIENT_ORIGIN=https://your-app-name.vercel.app
   PUBLIC_BASE_URL=https://your-render-service.onrender.com
   ```
5. Click **Create Web Service**. Once deployed, test `https://your-render-service.onrender.com/api/health` — it should return `{"status":"ok","db":"connected"}`.
6. **Create your Admin login** (run once from your laptop pointing to the cloud DB, or in Render Shell):
   ```bash
   cd ~/Projects/ktec-stickers/server
   # Temporarily put your TiDB credentials in server/.env, then run:
   npm run seed:admin -- ktec YOUR_STRONG_ADMIN_PASSWORD
   ```

---

## Step 5: Deploy the Frontend (`client/`) on Vercel
1. Go to [vercel.com](https://vercel.com) → **Add New Project** → import `kennedykalawa/ktec-stickers` (`Web-Dev` branch).
2. Configure:
   - **Root Directory:** `client`
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Add **Environment Variable**:
   ```env
   VITE_API_BASE_URL=https://your-render-service.onrender.com
   ```
4. Click **Deploy**.
5. Once Vercel gives you your live URL (e.g. `https://ktec-stickers.vercel.app`), go back to **Render → Environment** and make sure `CLIENT_ORIGIN` matches that exact Vercel URL (no trailing slash), then redeploy Render once.

---

## Step 6: Verify Everything Live
1. Open `https://your-app.vercel.app/` → Test designing a sticker, **Shop Stickers**, **Print Preview**, and **Send Order on WhatsApp**.
2. Open `https://your-app.vercel.app/admin` → Sign in with the admin credentials from Step 4, upload a sticker in **Sticker Catalog**, and test **A4 Sheet Arranger**.
