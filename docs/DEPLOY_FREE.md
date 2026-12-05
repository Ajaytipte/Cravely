# Hosting Cravely for Free

You can host the entire Cravely platform (**Backend API + MongoDB + Customer App + Restaurant Partner Dashboard**) for **$0/month** using free tiers:

| Layer | Provider (Free Tier) | Purpose |
|---|---|---|
| **Database** | **MongoDB Atlas (M0 Free)** | 512 MB persistent cloud MongoDB |
| **Backend + Socket.IO** | **Render (Web Service Free)** | Node.js + Express + Socket.IO server |
| **Customer App** | **Vercel (Hobby Free)** | Static React/Vite SPA (`customer-app/`) |
| **Restaurant Partner Dashboard** | **Vercel (Hobby Free)** | Static React/Vite SPA (`restaurant-dashboard/`) |
| **Image Uploads (Optional)** | **Cloudinary (Free)** | Persistent logo/cover/food images |

---

## Step 1: Create a Free Database on MongoDB Atlas
1. Go to https://www.mongodb.com/cloud/atlas and create a free **M0 Sandbox** cluster.
2. Under **Database Access**, create a database user (e.g. `cravely_user`) and password.
3. Under **Network Access**, allow access from anywhere (`0.0.0.0/0`) so Render's dynamic IPs can connect.
4. Click **Connect -> Drivers** and copy your connection string:
   `mongodb+srv://cravely_user:<password>@cluster0.xxxxx.mongodb.net/cravely?retryWrites=true&w=majority`

---

## Step 2: Push Code to GitHub
1. Initialize a Git repo in `e:\Cravely` and push to a free GitHub repository:
   ```bash
   git init
   git add .
   git commit -m "Initial Cravely platform"
   git branch -M main
   git remote add origin https://github.com/<your-username>/cravely.git
   git push -u origin main
   ```

---

## Step 3: Deploy the Backend on Render (Free)
1. Go to https://render.com -> **New + -> Web Service** (or **New Blueprint** to auto-detect `render.yaml`).
2. Connect your GitHub repo and configure:
   - **Root Directory:** `backend`
   - **Build Command:** `npm install --omit=dev`
   - **Start Command:** `node server.js`
   - **Instance Type:** `Free`
3. Add Environment Variables:
   - `NODE_ENV` = `production`
   - `USE_IN_MEMORY_DB` = `false`
   - `MONGO_URI` = your MongoDB Atlas connection string
   - `JWT_SECRET` = any long random string
   - `JWT_REFRESH_SECRET` = another random string
   - `CORS_ORIGINS` = `https://cravely-customer.vercel.app,https://cravely-partner.vercel.app` (update after Step 4)
   - *(Optional, recommended for uploaded images)* `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
4. Deploy! Note your backend URL, e.g. `https://cravely-api.onrender.com`.
   - On first startup, `ensureSeeded()` will automatically seed your Atlas database with restaurants, menu items, categories, coupons, and demo accounts.

> **Note about Render Free Tier:** Free Render services sleep after 15 minutes of inactivity and take ~30–50 seconds to wake up on the first request.

---

## Step 4: Deploy Both Frontends on Vercel (Free)
Create **two separate Vercel projects** from the same GitHub repository:

### A. Customer App
1. Import your repo in https://vercel.com -> **Framework Preset:** `Vite` -> **Root Directory:** `customer-app`.
2. Add Environment Variables:
   - `VITE_API_URL` = `https://cravely-api.onrender.com/api`
   - `VITE_SOCKET_URL` = `https://cravely-api.onrender.com`
   - `VITE_PARTNER_URL` = `https://cravely-partner.vercel.app`
3. Deploy! (`customer-app/vercel.json` is already included for SPA route rewrites.)

### B. Restaurant Partner Dashboard
1. Import the same repo again in Vercel -> **Framework Preset:** `Vite` -> **Root Directory:** `restaurant-dashboard`.
2. Add Environment Variables:
   - `VITE_API_URL` = `https://cravely-api.onrender.com/api`
   - `VITE_SOCKET_URL` = `https://cravely-api.onrender.com`
3. Deploy!

---

## Step 5: Update Backend `CORS_ORIGINS`
Go back to your Render dashboard -> **Environment** -> set `CORS_ORIGINS` to your exact Vercel URLs (comma-separated, no trailing slashes), e.g.:
`https://cravely-customer.vercel.app,https://cravely-partner.vercel.app`
and save (Render will redeploy with updated CORS).
