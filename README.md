<div align="center">

<img src="./frontend/public/redpint-logo.png" alt="RedPint Logo" width="140" />

# RedPint

### Real-Time Blood Donor–Hospital Matching Platform

*Connecting eligible blood donors, verified hospitals, and administrators through blood-type compatibility matching, distance ranking, and inter-hospital coordination.*

[![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![Express.js](https://img.shields.io/badge/Express.js-4.21-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose_8-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TanStack Start](https://img.shields.io/badge/TanStack_Start-Router_%26_Query-FF4154?style=for-the-badge&logo=react&logoColor=white)](https://tanstack.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Leaflet](https://img.shields.io/badge/Leaflet-OpenStreetMap-199900?style=for-the-badge&logo=leaflet&logoColor=white)](https://leafletjs.com/)
[![Live Demo](https://img.shields.io/badge/Live_Demo-redpint.vercel.app-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://redpint.vercel.app)
[![License: MIT](https://img.shields.io/badge/License-MIT-crimson?style=for-the-badge)](./LICENSE)

<p>
  <a href="https://redpint.vercel.app"><b>🌐 Live Demo</b></a> •
  <a href="#-key-features">Features</a> •
  <a href="#-architecture">Architecture</a> •
  <a href="#-smart-matching-engine">Matching Engine</a> •
  <a href="#-api-reference">API Reference</a> •
  <a href="#-getting-started">Getting Started</a> •
  <a href="#-deploying-to-vercel">Vercel Deploy</a>
</p>

</div>

---

## ✨ Overview

**RedPint** is a full-stack blood coordination network built to cut response times during urgent blood shortages. Instead of manual phone trees, hospitals raise structured requests and RedPint automatically finds compatible, cooldown-eligible donors ranked by proximity — while keeping donors' contact information private until they explicitly accept a match.

> **Disclaimer:** RedPint is a software engineering coordination prototype and is not a substitute for emergency medical services.

---

## 🚀 Key Features

| Role | Capabilities |
| :--- | :--- |
| **👤 Donors** | Register with blood group, coordinates, and optional verification document; view active match requests; accept or decline matches; track 90-day donation cooldown & eligibility; browse nearby hospitals and register for blood drives; manage in-app notifications. |
| **🏥 Hospitals** | Register with license document for admin approval; raise blood requests by group & urgency (`normal`, `urgent`, `critical`); view distance-ranked donor matches (contact info revealed only after donor acceptance); record completed donations (auto-resets donor cooldown); create inter-hospital transfer requests; publish live blood stock inventory; organize donation drives. |
| **🛡️ Admins** | Review pending hospital registrations; approve or soft-reject hospital accounts; monitor platform-wide aggregate statistics across donors, hospitals, requests, and donations. |

### Highlights
- **8×8 ABO/Rh Compatibility Matrix** — enforces exact red-blood-cell donation rules (from universal donor `O-` to universal recipient `AB+`).
- **90-Day Cooldown Guard** — filters out donors who donated within the last 90 days and auto-resets cooldown when a donation is recorded.
- **Haversine Proximity Ranking** — calculates great-circle distance (km) from each hospital and sorts eligible donors nearest-first.
- **Privacy-First Matching** — donor email and phone stay masked on hospital match lists until the donor responds with `accepted`.
- **Interactive Maps** — Leaflet.js + OpenStreetMap visualization for hospitals, drives, and user coordinates.
- **Dark & Light Theme** — polished UI built with Tailwind CSS v4, Radix UI primitives, Lucide icons, and Recharts.
- **One-Click Demo Helper** — login screen includes quick-fill buttons for seeded Admin, Hospital, and Donor accounts.

---

## 🏗️ Architecture

```mermaid
flowchart LR
    U["Browser (Donor / Hospital / Admin)"]
    subgraph V["Vercel Deployment (Services)"]
        FE["Frontend<br/>React 19 + TanStack Start<br/>Tailwind CSS v4 + Leaflet"]
        BE["Backend API<br/>Node.js + Express 4<br/>JWT + bcryptjs + Multer"]
    end
    DB[("MongoDB / Atlas<br/>Mongoose 8 ODM")]

    U -->|"/*"| FE
    U -->|"/api/* & /uploads/*"| BE
    FE -->|"Axios (/api)"| BE
    BE -->|"Mongoose"| DB
```

### Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, TanStack Start, TanStack Router, TanStack Query, Tailwind CSS v4, Radix UI, Lucide React, Recharts, Zod, React Hook Form, Sonner, Axios |
| **Maps** | Leaflet.js, React Leaflet, OpenStreetMap |
| **Backend** | Node.js, Express.js 4, Mongoose 8, JWT (`jsonwebtoken`), `bcryptjs`, Multer, CORS, Morgan |
| **Database** | MongoDB (local for development, MongoDB Atlas for production) |
| **Hosting** | Vercel (Multi-Service configuration in `vercel.json`) |

---

## 🧬 Smart Matching Engine

When a verified hospital posts to `POST /api/blood-requests`, RedPint runs the following pipeline:

1. **Compatibility Filter** — maps the requested blood group to all valid donor groups using the 8×8 ABO/Rh matrix:
   | Recipient | Compatible Donor Groups |
   | :--- | :--- |
   | `O-` | `O-` |
   | `O+` | `O-`, `O+` |
   | `A-` | `O-`, `A-` |
   | `A+` | `O-`, `O+`, `A-`, `A+` |
   | `B-` | `O-`, `B-` |
   | `B+` | `O-`, `O+`, `B-`, `B+` |
   | `AB-` | `O-`, `A-`, `B-`, `AB-` |
   | `AB+` | `O-`, `O+`, `A-`, `A+`, `B-`, `B+`, `AB-`, `AB+` |
2. **Eligibility Filter** — includes only verified donors with `lastDonationDate === null` or at least **90 days** since their last donation.
3. **Distance Ranking** — computes Haversine great-circle distance in kilometers between the hospital and each eligible donor, sorting nearest-first.
4. **Match & Notify** — creates `Match` documents (`pending`), updates the request status to `matched`, and dispatches in-app `Notification` records to matched donors and the requesting hospital.
5. **Fulfillment Loop** — once a donor accepts, contact details unlock for the hospital. Recording a donation (`POST /api/donations`) resets the donor's 90-day cooldown and auto-marks the request `fulfilled` when `totalDonated >= unitsRequired`.

---

## 📂 Project Structure

```text
redpint/
├── backend/
│   ├── src/
│   │   ├── config/          # Serverless-safe MongoDB connection caching
│   │   ├── controllers/     # auth, donor, hospital, admin, bloodRequest, match, donation, stock, drive, notification
│   │   ├── middleware/      # JWT verification, role guards, hospital verification check
│   │   ├── models/          # 9 Mongoose schemas (Admin, Donor, Hospital, BloodRequest, Match, Donation, HospitalStock, Drive, Notification)
│   │   ├── routes/          # Express route modules
│   │   ├── seed/            # Master & individual seed scripts (Mumbai hospitals + synthetic donors)
│   │   └── utils/           # bloodCompatibility, haversine, helpers (90-day cooldown), uploader
│   ├── server.js            # Express app entry point (exports app for Vercel, listens locally)
│   ├── .env.example         # Backend environment template
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/      # SiteHeader, SiteFooter, MapView, RequireAuth, RedPint UI & shadcn/ui primitives
│   │   ├── hooks/           # Custom React hooks
│   │   ├── lib/             # Axios API client, AuthContext, theme & helper utilities
│   │   └── routes/          # TanStack file-based routes (landing, auth, donor, hospital, admin dashboards, maps, stock, drives)
│   ├── vite.config.ts       # Vite + TanStack Start + Tailwind v4 config
│   └── package.json
├── vercel.json              # Vercel Services config (frontend + Express backend)
├── start.bat                # One-click Windows local launcher (MongoDB + API + UI)
└── README.md
```

---

## 🔌 API Reference

All endpoints are prefixed with `/api`. Protected routes require `Authorization: Bearer <token>`.

<details>
<summary><b>Auth & Health</b></summary>

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | API and MongoDB connection health check |
| `POST` | `/api/auth/login` | Public | Authenticate as donor, hospital, or admin |
| `GET` | `/api/auth/me` | Auth | Fetch current authenticated user profile |

</details>

<details>
<summary><b>Donors & Matches</b></summary>

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/donors/register` | Public | Register donor (supports multipart `document` upload) |
| `GET` | `/api/donors` | Verified Hospital | List verified donors (basic matching preview info) |
| `GET` | `/api/donors/me/profile` | Donor | View own donor profile |
| `PATCH` | `/api/donors/me/profile` | Donor | Update profile, coordinates, or last donation date |
| `GET` | `/api/donors/me/matches` | Donor | List active blood request matches |
| `PATCH` | `/api/matches/:id/respond` | Donor | Accept or decline a match |

</details>

<details>
<summary><b>Hospitals, Requests, Donations & Stock</b></summary>

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/hospitals/register` | Public | Register hospital (supports multipart `license` upload) |
| `GET` | `/api/hospitals` | Public | List verified hospitals |
| `GET` | `/api/hospitals/me/profile` | Hospital | View own hospital profile |
| `PATCH` | `/api/hospitals/me/profile` | Hospital | Update hospital details |
| `GET` | `/api/blood-requests` | Hospital | List open (`pending` / `matched`) network requests |
| `POST` | `/api/blood-requests` | Verified Hospital | Create request & trigger matching engine |
| `POST` | `/api/blood-requests/inter-hospital` | Verified Hospital | Request blood units from another hospital |
| `GET` | `/api/blood-requests/:id` | Auth | View single blood request |
| `GET` | `/api/blood-requests/:id/matches` | Hospital | View distance-ranked matches for a request |
| `GET` | `/api/blood-requests/hospital/my-requests` | Hospital | View own hospital's requests |
| `POST` | `/api/donations` | Hospital | Record completed donation & reset donor cooldown |
| `GET` | `/api/donations` | Auth | Role-aware donation history |
| `GET` | `/api/hospital-stock` | Public | View blood stock inventory (filterable by `hospitalId`) |
| `PUT` | `/api/hospital-stock` | Verified Hospital | Update stock for a single blood group |
| `POST` | `/api/hospital-stock/bulk` | Verified Hospital | Bulk update stock across blood groups |

</details>

<details>
<summary><b>Drives, Notifications & Admin</b></summary>

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/drives` | Verified Hospital | Create a blood donation drive |
| `GET` | `/api/drives` | Auth | List upcoming blood drives |
| `GET` | `/api/drives/:id` | Auth | View a single drive |
| `POST` | `/api/drives/:id/register` | Donor | Register for a blood drive |
| `GET` | `/api/notifications` | Auth | List user notifications |
| `PATCH` | `/api/notifications/:id/read` | Auth | Mark a notification as read |
| `PATCH` | `/api/notifications/read-all` | Auth | Mark all notifications as read |
| `GET` | `/api/admin/me` | Admin | View admin profile |
| `GET` | `/api/admin/hospitals/pending` | Admin | List hospitals awaiting verification |
| `PATCH` | `/api/admin/hospitals/:id/verify` | Admin | Approve a hospital |
| `PATCH` | `/api/admin/hospitals/:id/reject` | Admin | Soft-reject a hospital |
| `GET` | `/api/admin/stats` | Admin | Platform-wide aggregate metrics |

</details>

---

## 🛠️ Getting Started

### Prerequisites
- **Node.js** 18+ (20+ recommended)
- **MongoDB** (local instance or [MongoDB Atlas](https://www.mongodb.com/atlas) URI)

### Quick Launch (Windows)
If MongoDB is installed locally at the default Windows path, run the one-click launcher:
```bat
start.bat
```
This checks/starts MongoDB (`27017`), the Express API (`5001`), and the Vite frontend (`5173`), then opens the app in your browser.

### Manual Setup

```bash
# 1. Clone the repository
git clone https://github.com/rajavikram-aditya/RedPint.git
cd RedPint

# 2. Configure & install backend
cd backend
npm install
cp .env.example .env
# Edit backend/.env with your MONGO_URI and a strong JWT_SECRET

# 3. Seed sample data (1 Admin, 3 Mumbai hospitals, 30 synthetic donors)
npm run seed

# 4. Run the API server
npm run dev
# → http://localhost:5001

# 5. In a new terminal, install & run the frontend
cd ../frontend
npm install
npm run dev
# → http://localhost:5173
```

### Environment Variables

| Service | Variable | Description |
| :--- | :--- | :--- |
| **Backend** | `MONGO_URI` | MongoDB connection string (`mongodb://localhost:27017/redpint` locally, or MongoDB Atlas SRV URI in production) |
| **Backend** | `JWT_SECRET` | Strong secret string used to sign JWT tokens |
| **Backend** | `PORT` | API port for local dev (default `5001`) |
| **Backend** | `FRONTEND_URL` | Comma-separated allowed CORS origins for local/custom domains |
| **Frontend** | `VITE_API_URL` | Optional override for API base URL (defaults to `http://localhost:5001/api` in dev and `/api` in production) |

---

## 🔑 Seeded Test Accounts

All seeded accounts created by `npm run seed` use the password **`password123`**:

| Role | Name | Email | Password |
| :--- | :--- | :--- | :--- |
| **Admin** | RedPint Admin | `admin@redpint.app` | `password123` |
| **Hospital** | KEM Hospital | `kem@hospital.org` | `password123` |
| **Hospital** | Lilavati Hospital | `lilavati@hospital.org` | `password123` |
| **Hospital** | Tata Memorial Hospital | `tata@hospital.org` | `password123` |
| **Donor** | Synthetic Mumbai Donors (×30) | Generated `@example.com` emails | `password123` |

> **Tip:** Check the console or `donors` collection after seeding to copy a generated donor email, or register a brand-new donor directly from `/register`.

---

## ☁️ Deploying to Vercel

RedPint includes a root [`vercel.json`](./vercel.json) configured with **Vercel Services** (beta) to deploy both the TanStack Start frontend and Express backend under one origin:

- `/api/*` and `/uploads/*` → **Express backend** (`backend/server.js`)
- `/*` → **React / TanStack Start frontend** (`frontend/`)

### Steps
1. Create a free cluster on [MongoDB Atlas](https://www.mongodb.com/atlas), add a database user, and allow network access (`0.0.0.0/0` for Vercel serverless egress).
2. Add environment variables in your Vercel Project Settings (Production & Preview):
   - `MONGO_URI` → your MongoDB Atlas SRV connection string
   - `JWT_SECRET` → a strong random secret
   - `VITE_API_URL` → `/api` *(optional — already the production default)*
3. Seed your Atlas database once from your local machine:
   ```bash
   cd backend
   MONGO_URI="<your-atlas-uri>" npm run seed
   ```
4. Deploy:
   ```bash
   npx vercel --prod
   ```

> **Note on File Uploads:** On Vercel serverless functions, the filesystem outside `/tmp` is read-only and ephemeral. The backend writes multipart uploads to `/tmp/uploads` on Vercel so requests succeed, and the donor registration/document preview flow also keeps demo previews in `localStorage`. For durable production document storage, connect **Vercel Blob** (`@vercel/blob`).

---

## 📄 License

This project is licensed under the **MIT License**.

<div align="center">
  <sub>Built with ❤️ for faster, safer blood donor coordination.</sub>
</div>
