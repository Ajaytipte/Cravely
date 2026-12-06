# Cravely — Good food. Great cravings.

A full-stack food delivery platform featuring the **Cravely Customer App** and **Restaurant Partner Dashboard**, powered by a unified **Node.js + Express + MongoDB (Mongoose) + Socket.IO** backend.

## Live Deployments

| Service | Live URL | Hosting |
|---|---|---|
| **Customer App** | https://cravely-customer.vercel.app | Vercel |
| **Restaurant Partner Dashboard** | https://cravely-partner.vercel.app | Vercel |
| **Unified Backend API & Socket.IO** | https://cravely-api-9wp0.onrender.com | Render |
| **API Health Check** | https://cravely-api-9wp0.onrender.com/api/health | Render |

> **Note:** The backend runs on Render's free tier, so the first request after 15 minutes of inactivity may take ~30–50 seconds to wake up.

## Architecture Overview

| Application | Directory | Default Port | Purpose |
|---|---|---|---|
| **Unified Backend API** | `backend/` | `5000` | REST APIs, JWT + RBAC, Socket.IO real-time updates, Razorpay verification, Cloudinary/local uploads |
| **Customer App** | `customer-app/` | `5173` | Discovery, menus, customizations, cart, coupons, Razorpay/COD checkout, live tracking, reviews, wishlist, support |
| **Restaurant Partner Dashboard** | `restaurant-dashboard/` | `5174` | Kitchen registration, live order board, menu CRUD, offers, open/close toggle, revenue analytics |

## Quick Start

### 1. Environment Configuration
`backend/.env` is pre-configured for local development. By default (`USE_IN_MEMORY_DB=auto`), the backend connects to `MONGO_URI` if running, or automatically launches an embedded persistent MongoDB instance in `backend/.mongodb-data` and seeds sample data on first boot.

### 2. Run All Services Together
From `e:\Cravely`:
```bash
npm run dev
```
Or run services individually:
```bash
npm run dev:backend     # http://localhost:5000
npm run dev:customer    # http://localhost:5173
npm run dev:restaurant  # http://localhost:5174
```

### 3. Demo Accounts (Seeded Automatically)
All demo accounts use password `Cravely@123`:

- **Customer:** `customer@cravely.app`
- **Restaurant Partner (Crust & Crumb):** `partner2@cravely.app`
- **Restaurant Partner (Saffron & Ember):** `partner@cravely.app`

### 4. Testing & Building
```bash
# Run backend API integration tests
npm run test:backend

# Production build for Customer App and Restaurant Partner Dashboard
npm run build:all
```

## Documentation
- Full REST & Socket.IO endpoint reference: [docs/API.md](docs/API.md)
- Free cloud deployment guide (MongoDB Atlas + Render + Vercel): [docs/DEPLOY_FREE.md](docs/DEPLOY_FREE.md)
