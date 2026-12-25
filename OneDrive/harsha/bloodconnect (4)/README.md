# BloodConnect — Emergency Blood Donor Coordination Platform

BloodConnect is a full-stack MERN (MongoDB, Express.js, React, Node.js) web application for emergency blood donor coordination. It connects voluntary blood donors, hospital coordinators, and recipients using medically reviewed red blood cell (RBC) compatibility rules, consent-first donor privacy, OpenStreetMap approximate location mapping, and real-time Socket.IO notifications.

> **Clinical Notice:** BloodConnect coordinates contact between recipients and potential donors. Final donor eligibility, donation interval clearance, and blood cross-match compatibility must always be confirmed by qualified medical personnel or a licensed blood bank.

## Technology Stack

- **Frontend:** React 19, Vite, JavaScript (ES Modules / JSX), Tailwind CSS, React Router DOM, Axios, Lucide React, Leaflet (OpenStreetMap), Socket.IO Client
- **Backend:** Node.js, Express.js, JavaScript (ES Modules), Mongoose, MongoDB (`MONGODB_URI` or automatic local embedded MongoDB via `mongodb-memory-server`), Socket.IO
- **Security:** `bcryptjs` password hashing, JWT authentication (in-memory Bearer token + `HttpOnly` cookie with CSRF protection), role-based authorization (`donor`, `recipient`, `admin`), `express-validator`, `helmet`, `express-rate-limit`, NoSQL operator sanitization
- **Optional External Integrations:** Nodemailer (SMTP email alerts) and Cloudinary (optional donor profile photos) — configured via environment variables

## Project Structure

```
bloodconnect/
  client/
    index.html
    package.json
    vite.config.js
    .env.example
    src/
      assets/
      components/
      context/
      hooks/
      layouts/
      pages/
      services/
      utils/
      App.jsx
      index.css
      main.jsx
  server/
    package.json
    .env.example
    server.js
    config/
    controllers/
    middleware/
    models/
    routes/
    services/
    sockets/
    utils/
  .env.example
  .gitignore
  package.json
  README.md
```

## Local Setup & Execution

### Option A: Separate Backend & Frontend (Standard MERN workflow)

1. **Backend:**
   ```bash
   cd server
   cp .env.example .env
   npm install
   npm run dev
   ```
2. **Frontend (in a second terminal):**
   ```bash
   cd client
   cp .env.example .env
   npm install
   npm run dev
   ```

### Option B: Single Full-Stack Server (Root)

```bash
cp .env.example .env
npm install
npm run dev
```

- Set `MONGODB_URI` to your local MongoDB (`mongodb://127.0.0.1:27017/bloodconnect`) or MongoDB Atlas URI.
- If `MONGODB_URI` is left blank during development, BloodConnect automatically boots a local embedded MongoDB instance via `mongodb-memory-server` so all Mongoose schemas, indexes, queries, and aggregations work immediately.
- Set `JWT_SECRET` to a random 32+ character string in production.
- Optional: configure `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS` for Nodemailer emails and `CLOUDINARY_*` for image uploads.

### Production Build

```bash
npm run build
npm start
```

## Demonstration Accounts & Admin Setup

When started on an empty database, BloodConnect seeds clearly labelled **Demonstration Data** spanning all 8 blood groups (`A+`, `A-`, `B+`, `B-`, `AB+`, `AB-`, `O+`, `O-`) and multiple cities:

- **Demo Donor & Demo Recipient:** Use the one-click **Quick Demonstration Access** buttons on `/login` (`Maya Lin · O- · Boston` and `Dr. Elena Vance · Boston`), or register any new Donor/Recipient account on `/register`.
- **Administrator Account:** No hardcoded admin password is shipped in source code. Either set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env`, or use the one-time **First-Run Admin Setup** tab on `/login` to claim the initial administrator account with your own bcrypt-hashed password (automatically locked once claimed).

## REST API Reference

### Authentication (`/api/auth`)
- `POST /api/auth/register` — Register Donor or Recipient account
- `POST /api/auth/login` — Authenticate with email and password
- `POST /api/auth/demo-login` — Sign in as seeded demonstration Donor or Recipient
- `POST /api/auth/bootstrap-admin` — One-time first-run administrator claim
- `POST /api/auth/logout` — Clear session cookie
- `POST /api/auth/forgot-password` — Generate 30-minute reset token (emails via SMTP if configured)
- `POST /api/auth/reset-password` — Reset password using token
- `GET /api/auth/me` — Verify active session
- `PUT /api/auth/profile` — Update account details

### Donors (`/api/donors`)
- `POST /api/donors/register` — Create donor profile (prevents duplicates per user)
- `GET /api/donors` — Privacy-safe donor search (blood group, RBC compatibility, city, state, PIN, availability, distance, sorting, pagination; never exposes phone/email/exact street address)
- `GET /api/donors/my-profile` — Authenticated donor profile & donation history
- `PUT /api/donors/profile` — Update donor profile
- `PATCH /api/donors/availability` — Toggle donor availability
- `POST /api/donors/donations` — Log completed blood donation
- `GET /api/donors/:id` — Public donor summary (full details only for owner/admin)

### Emergency Blood Requests (`/api/requests`)
- `POST /api/requests` — Submit request, generate unique `BC-REQ-...` ID, and notify matching eligible local donors in real time
- `GET /api/requests` — List active emergency requests
- `GET /api/requests/my-requests` — Requester's requests and consented donor responses
- `GET /api/requests/matching-for-me` — Compatible open requests for signed-in donor
- `GET /api/requests/:id` — Request details
- `PUT /api/requests/:id` — Owner/Admin edit request
- `PATCH /api/requests/:id/status` — Update request status (`Pending`, `Verified`, `Donor Contacted`, `Fulfilled`, `Cancelled`, `Expired`)
- `DELETE /api/requests/:id` — Owner/Admin delete request

### Consent-Based Contact Requests (`/api/contact-requests`)
- `POST /api/contact-requests` — Request permission to contact a donor
- `GET /api/contact-requests` — Incoming (donor) and outgoing (recipient) contact requests
- `PATCH /api/contact-requests/:id/respond` — Donor accepts (shares phone/email with requester) or declines

### Notifications (`/api/notifications`) & Public Stats (`/api/stats`)
- `GET /api/notifications` — Persistent notifications + unread count
- `PATCH /api/notifications/:id/read` — Mark single notification as read
- `PATCH /api/notifications/read-all` — Mark all notifications as read
- `GET /api/stats` — Live database metrics for the homepage

### Admin (`/api/admin` — Role-Protected)
- `GET /api/admin/dashboard` — Platform metrics, blood group breakdown, recent activity
- `GET /api/admin/users` — List/search users
- `GET /api/admin/donors` — List donors
- `GET /api/admin/requests` — List all emergency requests
- `PATCH /api/admin/users/:id/status` — Suspend or reactivate accounts
- `PATCH /api/admin/donors/:id/verify` — Verify or unverify donor profiles
- `GET /api/admin/reports` — Generate live JSON platform summary report

## Testing

Run unit tests for the medically reviewed RBC compatibility matrix, Haversine distance calculator, coordination interval guidance, and donor matching engine:

```bash
node --test server/utils/bloodCompatibility.test.js
```

## Troubleshooting

- **MongoDB connection errors:** Ensure `mongod` is running if `MONGODB_URI` points to localhost, or remove `MONGODB_URI` in development to use the embedded local MongoDB instance.
- **Emails not arriving:** Nodemailer requires valid `SMTP_HOST`, `SMTP_USER`, and `SMTP_PASS` environment variables; otherwise the platform logs the skipped email cleanly without failing requests.
