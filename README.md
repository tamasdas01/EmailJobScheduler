# 📧 Email Job Scheduler

A full-stack email scheduling system built with **Express.js**, **BullMQ**, **Redis**, **PostgreSQL**, and **Next.js**. Schedule emails to be sent at specific times with rate limiting, retry logic, and persistence across server restarts.

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| 📅 **Scheduled Sending** | Schedule emails to be sent at a specific date/time |
| 📊 **CSV Bulk Upload** | Upload a CSV file with email addresses to schedule batch sends |
| ⚡ **BullMQ + Redis Queue** | Background job processing with automatic retries and exponential backoff |
| 🔄 **Restart Persistence** | Scheduled jobs survive server restarts — no emails are lost |
| 🛡️ **Idempotency** | Emails are never sent twice, even after crashes or retries |
| ⏱️ **Rate Limiting** | Per-sender hourly rate limits prevent SMTP throttling |
| 🔐 **Google OAuth** | Secure login via Google accounts |
| 📬 **Ethereal Email** | Fake SMTP for testing — preview emails without sending to real inboxes |
| 📈 **Real-time Dashboard** | Auto-refreshing UI showing scheduled and sent emails |
| 🔗 **Ethereal Preview Links** | Click to view the actual email content in Ethereal's inbox |

---

## 🏗️ Architecture

```
┌──────────────┐     HTTP      ┌──────────────────────┐
│   Frontend   │◄─────────────►│   Backend API        │
│  (Next.js)   │               │   (Express.js)       │
│  Port 3000   │               │   Port 3001          │
└──────────────┘               └──────┬───────────────┘
                                      │
                               ┌──────▼───────────────┐
                               │   BullMQ Queue        │
                               │   (Redis-backed)      │
                               └──────┬───────────────┘
                                      │
                               ┌──────▼───────────────┐
                               │   Email Worker        │
                               │   • Rate limit check  │
                               │   • Idempotency check │
                               │   • Send via SMTP     │
                               │   • Update DB status  │
                               └──────┬───────────────┘
                                      │
                          ┌───────────┴──────────────┐
                          │                          │
                   ┌──────▼──────┐           ┌──────▼──────┐
                   │ PostgreSQL  │           │   Ethereal  │
                   │ (persists   │           │   SMTP      │
                   │  email data)│           │ (fake inbox)│
                   └─────────────┘           └─────────────┘
```

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 16, TypeScript, TailwindCSS |
| Auth | NextAuth.js (Google OAuth) |
| Backend API | Express.js, TypeScript |
| Job Queue | BullMQ (Redis-backed) |
| Database | PostgreSQL 16 (via Prisma ORM) |
| Email | Nodemailer + Ethereal (fake SMTP) |
| Infrastructure | Docker Compose |

---

## 📁 Project Structure

```
EmailJobScheduler/
├── docker-compose.yml          # PostgreSQL + Redis containers
├── backend/
│   ├── prisma/
│   │   └── schema.prisma       # Database models (Email, Sender)
│   ├── src/
│   │   ├── config/             # DB, Redis, BullMQ, env configuration
│   │   ├── routes/             # REST API endpoints
│   │   ├── services/           # Business logic (email, SMTP, rate limiting)
│   │   ├── workers/            # BullMQ email worker
│   │   ├── middleware/         # Error handling
│   │   ├── types/              # TypeScript interfaces
│   │   └── index.ts            # Entry point
│   ├── .env.example            # Environment template
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── app/                # Next.js pages (login, dashboard)
│   │   ├── components/         # UI components
│   │   ├── lib/                # API client
│   │   └── types/              # TypeScript types
│   ├── .env.example            # Environment template
│   └── package.json
└── README.md
```

---

## 🚀 Quick Start (Local Setup)

### Prerequisites

- **Node.js** v20+ ([download](https://nodejs.org/))
- **Docker Desktop** ([download](https://www.docker.com/products/docker-desktop/))
- **Git** ([download](https://git-scm.com/))

### Step 1: Clone and Install

```bash
git clone https://github.com/<your-username>/EmailJobScheduler.git
cd EmailJobScheduler

# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
cd ..
```

### Step 2: Configure Environment Variables

#### Backend (`backend/.env`)

Copy the example file:
```bash
cd backend
cp .env.example .env
```

Update `backend/.env` with your Ethereal credentials:
1. Go to [https://ethereal.email](https://ethereal.email) → Click "Create Ethereal Account"
2. Copy the username and password into your `.env`:

```env
SMTP_USER=your_ethereal_username@ethereal.email
SMTP_PASS=your_ethereal_password
```

#### Frontend (`frontend/.env.local`)

```bash
cd frontend
cp .env.example .env.local
```

Update `frontend/.env.local` with Google OAuth credentials:
1. Go to [Google Cloud Console](https://console.cloud.google.com) → Create a project
2. Navigate to **APIs & Services → Credentials → Create OAuth Client ID**
3. Set **Application Type** to "Web Application"
4. Add redirect URI: `http://localhost:3000/api/auth/callback/google`
5. Copy Client ID and Secret into `.env.local`:

```env
GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-client-secret
```

### Step 3: Start Docker Containers

```bash
# From the root directory
docker-compose up -d
```

This starts:
- **PostgreSQL** on port `5432`
- **Redis** on port `6379`

### Step 4: Set Up Database

```bash
cd backend
npx prisma migrate dev --name init
```

### Step 5: Start the Servers

Open **two terminal windows**:

```bash
# Terminal 1: Backend (port 3001)
cd backend
npm run dev

# Terminal 2: Frontend (port 3000)
cd frontend
npm run dev
```

### Step 6: Open the App

Go to **http://localhost:3000** → Sign in with Google → Start scheduling emails! 🎉

---

## 📖 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/emails/schedule` | Schedule a batch of emails |
| `GET` | `/api/emails/scheduled` | List all pending emails |
| `GET` | `/api/emails/sent` | List all sent/failed emails |
| `GET` | `/api/emails/:id` | Get a single email by ID |
| `GET` | `/api/emails/rate-limit/:senderId` | Check rate limit status |
| `GET` | `/api/senders` | List all senders |
| `POST` | `/api/senders` | Create a new sender (auto-generates Ethereal credentials) |
| `GET` | `/api/health` | Health check |

### Schedule Email Example

```bash
curl -X POST http://localhost:3001/api/emails/schedule \
  -H "Content-Type: application/json" \
  -d '{
    "to": ["user1@example.com", "user2@example.com"],
    "subject": "Hello!",
    "body": "<h1>Welcome</h1><p>This is a test email.</p>",
    "scheduledAt": "2026-03-01T15:00:00.000Z",
    "senderId": "your-sender-id"
  }'
```

---

## 🔄 How Persistence Works

One of the key requirements is that **scheduled emails must survive server restarts**.

Here's how it works:

1. When you schedule an email, it's saved in **two places**:
   - **PostgreSQL** (the database record with status, subject, body, etc.)
   - **Redis** (the BullMQ job with timing and retry info)

2. Both PostgreSQL and Redis run inside **Docker containers with persistent volumes** — data is never lost even if Docker restarts.

3. When the backend server restarts:
   - It reconnects to Redis
   - The BullMQ worker picks up any pending jobs automatically
   - Before sending, it checks the email status in the database (idempotency)
   - Already-sent emails are skipped, pending emails are processed

### Testing Persistence

```bash
# 1. Schedule some emails for the future
# 2. Stop the backend server (Ctrl+C)
# 3. Wait a moment, then restart: npm run dev
# 4. Check the Scheduled Emails tab — your emails are still there!
# 5. When the scheduled time arrives, they'll be sent automatically
```

---

## ⏱️ Rate Limiting

Each sender has an hourly rate limit (default: 200 emails/hour). When the limit is hit:

1. The email status changes to `RATE_LIMITED`
2. The BullMQ job is rescheduled to the next hourly window
3. Once the window resets, the email is automatically sent

This prevents SMTP provider throttling and ensures reliable delivery.

Configuration in `backend/.env`:

```env
MAX_EMAILS_PER_HOUR_PER_SENDER=200   # Max emails per sender per hour
WORKER_CONCURRENCY=5                  # Parallel job processing
MIN_DELAY_BETWEEN_EMAILS_MS=2000      # 2-second gap between sends
```

---

## 🧪 Testing

### Manual Testing Flow

1. Sign in with Google at `http://localhost:3000`
2. Create a sender (auto-generates Ethereal credentials)
3. Upload a CSV with email addresses
4. Set a schedule time (a few minutes from now)
5. Watch the dashboard — emails move through statuses:
   `SCHEDULED → QUEUED → SENDING → SENT`
6. Click "View →" on sent emails to see them in Ethereal

### Test Restart Persistence

1. Schedule emails for 5 minutes in the future
2. Stop the backend (Ctrl+C in the backend terminal)
3. Wait 10 seconds, then restart: `npm run dev`
4. Verify emails are still in the "Scheduled" tab
5. When the time arrives, they'll be sent automatically

---

## 📝 Environment Variables

### Backend (`backend/.env`)

| Variable | Default | Description |
|----------|---------|-------------|
| `DATABASE_URL` | `postgresql://...` | PostgreSQL connection string |
| `REDIS_HOST` | `localhost` | Redis host |
| `REDIS_PORT` | `6379` | Redis port |
| `PORT` | `3001` | Backend server port |
| `FRONTEND_URL` | `http://localhost:3000` | Frontend URL (for CORS) |
| `SMTP_HOST` | `smtp.ethereal.email` | SMTP server host |
| `SMTP_PORT` | `587` | SMTP server port |
| `SMTP_USER` | — | Ethereal username |
| `SMTP_PASS` | — | Ethereal password |
| `MAX_EMAILS_PER_HOUR_PER_SENDER` | `200` | Rate limit per sender |
| `WORKER_CONCURRENCY` | `5` | Parallel worker count |
| `MIN_DELAY_BETWEEN_EMAILS_MS` | `2000` | Delay between sends |

### Frontend (`frontend/.env.local`)

| Variable | Description |
|----------|-------------|
| `NEXTAUTH_URL` | Frontend URL |
| `NEXTAUTH_SECRET` | NextAuth session secret |
| `GOOGLE_CLIENT_ID` | Google OAuth Client ID |
| `GOOGLE_CLIENT_SECRET` | Google OAuth Client Secret |
| `NEXT_PUBLIC_API_URL` | Backend API URL |

---

## 🐛 Troubleshooting

| Issue | Solution |
|-------|----------|
| `ECONNREFUSED :5432` | Docker not running → Open Docker Desktop, run `docker-compose up -d` |
| `ECONNREFUSED :6379` | Same as above |
| `redirect_uri_mismatch` | Add `http://localhost:3000/api/auth/callback/google` to Google Cloud Console |
| CORS errors in browser | Backend not running → Start with `npm run dev` in backend folder |
| Emails stuck in QUEUED | Check backend terminal for error logs |
| `Cannot GET /` on port 3001 | Normal! Backend is an API server, not a website |

---

## 📄 License

MIT
