# DAMS — Drug Abuse Management System
## Complete Project (Frontend + Backend)

---

## 🗂️ Project Structure

```
dams-project/
├── frontend/
│   └── index.html          ← Complete single-file frontend
├── backend/
│   ├── server.js           ← Main Express server
│   ├── package.json
│   ├── .env.example        ← Copy to .env before running
│   ├── routes/
│   │   ├── auth.js         ← Login / Signup
│   │   ├── prescriptions.js ← Rx + image upload + CNIC check
│   │   ├── drugs.js        ← Drug catalog
│   │   ├── patients.js     ← Patient records
│   │   ├── transfers.js    ← Drug transfers
│   │   └── users.js        ← Admin user management
│   ├── middleware/
│   │   ├── auth.js         ← JWT middleware
│   │   └── db.js           ← JSON file database helper
│   ├── models/             ← JSON flat-file database
│   │   ├── users.json
│   │   ├── prescriptions.json
│   │   ├── drugs.json
│   │   ├── patients.json
│   │   └── transfers.json
│   └── uploads/            ← Prescription images stored here
```

---

## 🚀 Quick Start

### 1. Setup Backend

```bash
cd backend
cp .env.example .env       # Edit JWT_SECRET in .env
npm install
npm start                  # Runs on http://localhost:5000
```

### 2. Open Frontend

- **Option A (same server):** Visit http://localhost:5000
- **Option B (separate):** Open `frontend/index.html` in browser (works in demo mode without backend)

---

## 🔐 Default Login Credentials

| Role | Email | Password |
|------|-------|----------|
| Hospital Pharmacy | hospital@dams.pk | password |
| Pharmacy | pharmacy@dams.pk | password |
| Admin | admin@dams.pk | password |

> ⚠️ Change passwords immediately in production!

---

## 📡 API Endpoints

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/login | Login |
| POST | /api/auth/signup | Register (pending approval) |

### Prescriptions
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/prescriptions | List all (filtered by role) |
| GET | /api/prescriptions/:id | Get single |
| POST | /api/prescriptions | Create (multipart/form-data, with image) |
| PATCH | /api/prescriptions/:id/status | Update status |
| DELETE | /api/prescriptions/:id | Delete (admin only) |

> **CNIC Duplicate Rule:** POST /api/prescriptions will return `409 Conflict` if a pending prescription already exists for the same CNIC.

> **Image Upload:** Send as `multipart/form-data` with field name `prescriptionImage`. Images saved to `/uploads/`.

### Drugs
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/drugs | All drugs |
| POST | /api/drugs | Add drug |
| PUT | /api/drugs/:id | Update drug |
| DELETE | /api/drugs/:id | Delete (admin only) |

### Patients
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/patients | All patients |
| POST | /api/patients | Add patient |
| PATCH | /api/patients/:id | Update patient |
| DELETE | /api/patients/:id | Delete (admin only) |

### Transfers
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/transfers | All transfers |
| POST | /api/transfers | Create transfer |
| PATCH | /api/transfers/:id/status | Update status |

### Users (Admin Only)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/users | All users |
| PATCH | /api/users/:id/status | Approve/suspend |
| DELETE | /api/users/:id | Delete user |
| GET | /api/users/stats | Dashboard statistics |

---

## 🔑 Key Features

### ✅ Changes Made (as requested)

1. **DAMS Logo** — Logo from the image is embedded as SVG-style icon in sidebar and auth screens (no white background)
2. **Inventory module removed** — Both Hospital and Pharmacy dashboards no longer have an Inventory tab
3. **Prescription image upload** — Each prescription modal has a camera/file upload zone for attaching prescription images (JPG, PNG, PDF up to 5MB)
4. **CNIC duplicate prevention** — If same CNIC already has a pending prescription, form shows error and blocks submission
5. **"Community Pharmacy" renamed to "Pharmacy"** — All sidebar labels, topbar titles, and badges updated
6. **Light attractive color scheme** — Completely redesigned: white surfaces, royal blue (#3D5AF1) primary, soft gradients, card shadows, animated mesh background

### 🏗️ Backend Features

- **JWT Authentication** (24h expiry)
- **Role-based access control** (hp / cp / admin)
- **Multer file upload** for prescription images
- **CNIC duplicate detection** at API level
- **Rate limiting** (200 req/15min general, 20 req/15min for auth)
- **JSON flat-file database** (drop-in, no MongoDB/PostgreSQL needed)
- **Static file serving** (serves frontend from backend in production)
- **Global error handling**

---

## 🌐 Production Deployment (cPanel / VPS)

### On cPanel Shared Hosting:
1. Upload entire `dams-project/` folder
2. Set Node.js app root to `backend/`
3. Set startup file to `server.js`
4. Set `NODE_ENV=production` in environment variables
5. Update CORS origin in `server.js` to your domain

### On VPS (Ubuntu):
```bash
npm install -g pm2
cd backend
pm2 start server.js --name dams
pm2 save
pm2 startup
```

---

## 🔒 Security Notes

1. Change `JWT_SECRET` in `.env` to a strong random string (min 32 chars)
2. Change all default user passwords
3. In production, restrict CORS to your domain in `server.js`
4. Consider adding HTTPS via Nginx reverse proxy
5. Consider migrating from JSON files to MongoDB/PostgreSQL for scale
