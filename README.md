# 📧 Email Job Scheduler

A full-stack email scheduling system built with **Express.js**, **BullMQ**, **Redis**, **PostgreSQL**, and **Next.js**. Schedule emails to be sent at specific times with rate limiting, retry logic, and persistence across server restarts.

---

## 📑 Table of Contents

- [Features](#-features)
- [Architecture Overview](#-architecture-overview)
- [Tech Stack](#️-tech-stack)
- [Project Structure](#-project-structure)
- [Setup & Run Guide](#-setup--run-guide)
- [API Endpoints](#-api-endpoints)
- [How Scheduling Works](#-how-scheduling-works)
- [How Persistence on Restart Works](#-how-persistence-on-restart-works)
- [How Rate Limiting & Concurrency Work](#-how-rate-limiting--concurrency-work)
- [Feature Map](#-feature-map)
- [Demo Video](#-demo-video)
- [Assumptions, Shortcuts & Trade-offs](#-assumptions-shortcuts--trade-offs)
- [Environment Variables](#-environment-variables)
- [Troubleshooting](#-troubleshooting)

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

## 🌐 Live Demo & Cloud Cloud Structure

**Frontend Link:** [https://email-job-scheduler01.vercel.app](https://email-job-scheduler01.vercel.app)

The application is fully hosted using a distributed, 100% free-tier cloud architecture:

| Component | Provider | Why? |
|-----------|----------|------|
| **Frontend** | [Vercel](https://vercel.com) | Seamless Next.js hosting. |
| **Backend & Worker** | [Render](https://render.com) | Free Express.js hosting for the API and BullMQ worker. |
| **Database** | [Neon](https://neon.tech) | Free serverless PostgreSQL with connection pooling. |
| **Redis** | [Upstash](https://upstash.com) | Free serverless Redis (with TLS) required for BullMQ queues. |
| **Keep-Alive** | [UptimeRobot](https://uptimerobot.com) | Pings the Render backend every 5 minutes to prevent the free tier from spinning down, ensuring scheduled emails are never delayed. |

*(Please see the "Assumptions & Shortcuts" section regarding Render's SMTP port limitations for live demo testing).*

---

## 🏗️ Architecture Overview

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

**Data flows like this:**

1. **User** composes an email on the **Next.js frontend** (port 3000).
2. Frontend sends a `POST` request to the **Express.js backend** API (port 3001).
3. The backend creates a record in **PostgreSQL** and adds a delayed job to the **BullMQ queue** (backed by Redis).
4. When the scheduled time arrives, the **BullMQ worker** picks the job, checks rate limits, sends the email via **Ethereal SMTP**, and updates the database status.
5. The frontend polls the backend API to show real-time status changes on the dashboard.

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
│   │   │   ├── email.routes.ts     # /api/emails/* routes
│   │   │   └── sender.routes.ts    # /api/senders/* routes
│   │   ├── services/           # Business logic
│   │   │   ├── email.service.ts    # Scheduling, querying emails
│   │   │   ├── smtp.service.ts     # Nodemailer + Ethereal integration
│   │   │   └── rateLimit.service.ts # Redis-backed per-sender rate limiting
│   │   ├── workers/
│   │   │   └── email.worker.ts     # BullMQ worker (the "engine")
│   │   ├── middleware/         # Error handling
│   │   ├── types/              # TypeScript interfaces
│   │   └── index.ts            # Entry point (Express + Worker startup)
│   ├── .env.example            # Environment template
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── app/                # Next.js pages
│   │   │   ├── page.tsx            # Login page
│   │   │   ├── dashboard/page.tsx  # Main dashboard
│   │   │   └── api/auth/           # NextAuth.js OAuth route
│   │   ├── components/         # UI components
│   │   │   ├── ComposeEmail.tsx     # Email composition form + CSV upload
│   │   │   ├── ScheduledEmails.tsx  # Scheduled emails table
│   │   │   ├── SentEmails.tsx       # Sent emails table with Ethereal links
│   │   │   ├── Header.tsx           # Navigation header
│   │   │   ├── AuthProvider.tsx     # NextAuth session provider
│   │   │   └── ui/                  # Reusable UI primitives
│   │   ├── lib/api.ts          # Backend API client
│   │   └── types/              # TypeScript types
│   ├── .env.example            # Environment template
│   └── package.json
└── README.md
```

---

## 🚀 Setup & Run Guide

### Prerequisites

- **Node.js** v20+ → [download](https://nodejs.org/)
- **Docker Desktop** → [download](https://www.docker.com/products/docker-desktop/)
- **Git** → [download](https://git-scm.com/)

---

### Step 1: Clone & Install Dependencies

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

---

### Step 2: Set Up Ethereal Email (Fake SMTP)

Ethereal provides a free fake SMTP inbox so you can test sending emails without delivering to real addresses.

1. Go to [https://ethereal.email](https://ethereal.email)
2. Click **"Create Ethereal Account"**
3. You'll receive a **username** and **password** — copy these
4. Create the backend `.env` file:

```bash
cd backend
cp .env.example .env
```

5. Open `backend/.env` and fill in your Ethereal credentials:

```env
# Database (matches docker-compose.yml)
DATABASE_URL="postgresql://scheduler_user:scheduler_pass@localhost:5432/email_scheduler?schema=public"

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# Server
PORT=3001
FRONTEND_URL=http://localhost:3000

# Ethereal SMTP (paste your credentials here)
SMTP_HOST=smtp.ethereal.email
SMTP_PORT=587
SMTP_USER=your_ethereal_username@ethereal.email
SMTP_PASS=your_ethereal_password

# Rate limiting & concurrency
MAX_EMAILS_PER_HOUR_PER_SENDER=200
WORKER_CONCURRENCY=5
MIN_DELAY_BETWEEN_EMAILS_MS=2000
```

---

### Step 3: Set Up Google OAuth (Frontend Auth)

1. Go to [Google Cloud Console](https://console.cloud.google.com/) → Create a project
2. Navigate to **APIs & Services → Credentials → Create OAuth Client ID**
3. Application type: **Web Application**
4. Add authorized redirect URI: `http://localhost:3000/api/auth/callback/google`
5. Copy the **Client ID** and **Client Secret**
6. Create the frontend env file:

```bash
cd frontend
cp .env.example .env.local
```

7. Open `frontend/.env.local` and fill in:

```env
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=any-random-secret-string-here
GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-client-secret
NEXT_PUBLIC_API_URL=http://localhost:3001/api
```

---

### Step 4: Start Docker Containers (PostgreSQL + Redis)

Open Docker Desktop, then run from the project root:

```bash
docker-compose up -d
```

This starts:
- **PostgreSQL** on port `5432` — stores email records and sender info
- **Redis** on port `6379` — stores BullMQ job queue and rate limit counters

Both have persistent Docker volumes, so data survives container restarts.

---

### Step 5: Set Up the Database

```bash
cd backend
npx prisma migrate dev --name init
```

This creates all the database tables (Email, Sender) defined in `prisma/schema.prisma`.

---

### Step 6: Start the Backend Server

Open a terminal and run:

```bash
cd backend
npm run dev
```

You should see:
```
✅ Connected to PostgreSQL database
🚀 Email worker started with concurrency: 5
🚀 Email Scheduler Backend running on http://localhost:3001
```

This starts **three things in one process**:
- Express.js API server (handles HTTP requests)
- Prisma database client (connects to PostgreSQL)
- BullMQ email worker (processes the job queue)

---

### Step 7: Start the Frontend

Open a **second terminal** and run:

```bash
cd frontend
npm run dev
```

Wait until it says `Ready` on `http://localhost:3000`.

---

### Step 8: Use the App

1. Open **http://localhost:3000** in your browser
2. Click **"Sign in with Google"** to log in
3. **Create a Sender** — the app auto-generates Ethereal SMTP credentials
4. **Compose an email** — enter recipients (or upload a CSV), subject, body, and pick a future time
5. Click **Schedule** → emails appear in the **Scheduled Emails** tab
6. When the time arrives → status changes `SCHEDULED → QUEUED → SENDING → SENT`
7. Click **"View →"** on any sent email to see it in the Ethereal fake inbox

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

### Schedule Email Example (cURL)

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

## ⚙️ How Scheduling Works

The scheduling flow is a multi-step pipeline:

```
User submits form → Backend API → PostgreSQL record + BullMQ delayed job → Worker processes at scheduled time → Email sent via SMTP
```

**Step-by-step:**

1. **User submits** the compose form (or sends a `POST /api/emails/schedule` request).
2. **Backend** receives the request in `email.service.ts`:
   - Creates one `Email` record per recipient in **PostgreSQL** (status: `SCHEDULED`).
   - Generates a unique `batchId` (UUID) to group all emails from this request.
   - For each email, calculates a **staggered delay**: `Email N` is delayed by `N × delayBetweenMs` milliseconds after the scheduled time. This prevents overwhelming the SMTP server.
   - Adds a **BullMQ delayed job** to Redis with the computed delay. BullMQ holds the job in Redis and only makes it available for processing when the delay expires.
   - Updates the email status to `QUEUED`.
3. **BullMQ worker** (`email.worker.ts`) runs continuously:
   - When a job's delay expires, the worker picks it up.
   - Performs an **idempotency check** (has this email already been sent?).
   - Performs a **rate limit check** (has this sender exceeded the hourly limit?).
   - If all checks pass, sends the email via **Nodemailer → Ethereal SMTP**.
   - Updates the database status to `SENT` and stores the Ethereal **preview URL**.
4. **Frontend dashboard** polls `GET /api/emails/scheduled` and `GET /api/emails/sent` every few seconds, so the user sees real-time status transitions: `SCHEDULED → QUEUED → SENDING → SENT`.

---

## 🔄 How Persistence on Restart Works

**Problem:** If the backend server crashes or restarts after emails are scheduled but before they're sent, will the emails be lost?

**Answer: No.** Emails survive server restarts because data is stored in two independent, persistent layers:

### Dual Storage

| Storage | What it holds | Persistence mechanism |
|---------|--------------|----------------------|
| **PostgreSQL** | Email records (status, subject, body, recipients, timestamps) | Docker volume (`postgres_data`) |
| **Redis** | BullMQ delayed jobs (timing, retry config, job data) | Docker volume (`redis_data`) with `appendonly yes` |

### Restart Flow

```
1. Server stops (Ctrl+C or crash)
     ↓
2. PostgreSQL + Redis keep running (Docker containers stay up)
     ↓
3. All email records and BullMQ jobs are safely persisted
     ↓
4. Server restarts (npm run dev)
     ↓
5. Express reconnects to PostgreSQL
     ↓
6. BullMQ worker reconnects to Redis
     ↓
7. Worker automatically picks up any pending/delayed jobs
     ↓
8. Idempotency check prevents duplicate sends
     ↓
9. Emails are sent at their scheduled times as if nothing happened
```

### Key Design Decisions

- **Redis AOF persistence** is enabled via `redis-server --appendonly yes` in `docker-compose.yml`, ensuring jobs survive even Redis container restarts.
- **Idempotency** is enforced by checking the email status in PostgreSQL before sending. If a job is processed twice (e.g., after a crash), the worker sees `status = 'SENT'` and skips it.
- The **BullMQ worker runs inside the same process** as Express. When `npm run dev` starts, it connects to Redis and immediately begins processing any pending jobs — no separate worker deployment needed.

---

## ⏱️ How Rate Limiting & Concurrency Work

### Rate Limiting

Each sender has an **hourly rate limit** (default: 200 emails/hour). This prevents SMTP providers from throttling or blocking the account.

**Implementation** (`rateLimit.service.ts`):

```
┌─────────────────────────────┐
│    Redis Key Structure      │
│                             │
│  ratelimit:{senderId}:{hour}│
│  Example:                   │
│  ratelimit:abc123:2026-03-01T14  →  value: 147  (147 sent this hour)
│                             │
│  Auto-expires after 2 hours │
│  (self-cleaning)            │
└─────────────────────────────┘
```

**How it works:**

1. Before sending each email, the worker calls `checkRateLimit(senderId)`.
2. This reads the Redis counter for the current hour window (e.g., `2026-03-01T14` = 2 PM → 3 PM).
3. If `currentCount >= MAX_EMAILS_PER_HOUR_PER_SENDER` → the job is **delayed** to the start of the next hour.
4. The email status is updated to `RATE_LIMITED` in the database.
5. When the next hour begins, the counter key expires, a fresh window starts, and the job is automatically retried.
6. After each successful send, `incrementRateLimit()` increments the Redis counter.

**Why Redis?** Rate limit state is shared across all concurrent workers and survives server restarts (persistent).

### Concurrency

The BullMQ worker processes multiple jobs **in parallel** to maximise throughput:

```env
WORKER_CONCURRENCY=5           # 5 jobs processed simultaneously
MIN_DELAY_BETWEEN_EMAILS_MS=2000  # 2-second gap between sends per job
```

- **`WORKER_CONCURRENCY=5`**: The BullMQ worker spawns up to 5 concurrent job processors. This means 5 emails can be in-flight at the same time.
- **`MIN_DELAY_BETWEEN_EMAILS_MS=2000`**: After each send, the worker sleeps for 2 seconds before processing the next job in that slot. This provides a controlled sending pace.
- **Staggered scheduling**: When scheduling a batch (e.g., 500 emails), each email is offset by `index × delayBetweenMs` from the base scheduled time. Email #1 at T+0s, Email #2 at T+2s, Email #3 at T+4s, etc. This distributes the load over time.

**Effective throughput**: With concurrency 5 and 2-second delay, the system can send approximately **~150 emails per minute** sustained, well within the default 200/hour/sender rate limit.

### Behavior Under Load (1000+ Emails)

When a large batch (e.g., 1000+ emails) is scheduled for roughly the same time:

1. **At schedule time**: All 1000 email records are created in PostgreSQL and 1000 BullMQ delayed jobs are added to Redis. Each job is **staggered** by `index × MIN_DELAY_BETWEEN_EMAILS_MS` (default 2s), so they don't all fire at once. Job #1 fires at T+0s, #2 at T+2s, #500 at T+1000s (~16 min), #1000 at T+2000s (~33 min).

2. **Worker processing**: The worker with `concurrency=5` picks up 5 jobs at a time. Each job sleeps for `MIN_DELAY_BETWEEN_EMAILS_MS` after sending, creating natural back-pressure.

3. **Rate limit kicks in**: With the default 200 emails/hour/sender limit, after 200 sends the rate limiter triggers:
   - Remaining jobs are **not dropped or failed** — they are moved to `RATE_LIMITED` status.
   - BullMQ's `moveToDelayed()` reschedules each job to the **next hourly window**.
   - When the window resets, the worker automatically retries the delayed jobs.
   - This continues across multiple hourly windows until all emails are sent.

4. **Order preservation**: Jobs are staggered at scheduling time, so they naturally process in order. Rate-limited jobs are delayed together to the same window, maintaining relative order.

5. **No data loss**: All 1000 email records exist in PostgreSQL regardless of queue state. Even if the server crashes mid-batch, restarting picks up where it left off (idempotency prevents duplicates).

```
Example: 1000 emails, 200/hour limit, concurrency 5, 2s delay

  Hour 1 (T+0 to T+60min):   Emails #1–#200 sent     → SENT
  Hour 1 (T+6.5min onward):  Emails #201–#1000        → RATE_LIMITED → delayed to Hour 2
  Hour 2 (auto-retry):       Emails #201–#400 sent    → SENT
  Hour 2:                    Emails #401–#1000         → RATE_LIMITED → delayed to Hour 3
  Hour 3:                    Emails #401–#600 sent     → SENT
  ...continues until all 1000 are SENT
```

---

## 📋 Feature Map

### Backend Features

| Feature | Implementation | Key File(s) |
|---------|---------------|-------------|
| **Email Scheduler** | BullMQ delayed jobs with calculated delays per recipient | `email.service.ts` |
| **Restart Persistence** | Redis AOF + PostgreSQL Docker volumes; idempotent worker | `email.worker.ts`, `docker-compose.yml` |
| **Rate Limiting** | Redis-backed per-sender hourly counters with auto-expiry | `rateLimit.service.ts` |
| **Concurrency** | BullMQ worker with configurable parallel job processing | `email.worker.ts` (`concurrency: 5`) |
| **Idempotency** | Status check before send; unique `jobId` per email | `email.worker.ts` |
| **Retry Logic** | BullMQ built-in retries with exponential backoff | `email.service.ts` (job options) |
| **Sender Management** | Auto-generated Ethereal SMTP credentials per sender | `sender.routes.ts` |
| **Staggered Sending** | Offset each email in a batch by configurable delay | `email.service.ts` |
| **Ethereal SMTP** | Fake email delivery with preview URL capture | `smtp.service.ts` |
| **Graceful Shutdown** | Worker close + DB disconnect on SIGINT/SIGTERM | `index.ts` |

### Frontend Features

| Feature | Implementation | Key File(s) |
|---------|---------------|-------------|
| **Google OAuth Login** | NextAuth.js with Google provider | `[...nextauth]/route.ts`, `page.tsx` |
| **Dashboard** | Tabbed view with Scheduled and Sent email tables | `dashboard/page.tsx` |
| **Compose Email Form** | Subject, body, recipient input, sender selection | `ComposeEmail.tsx` |
| **CSV Bulk Upload** | File upload parsing for batch email addresses | `ComposeEmail.tsx` |
| **Scheduled Emails Table** | Auto-refreshing list of pending emails with status badges | `ScheduledEmails.tsx` |
| **Sent Emails Table** | Sent/failed emails with Ethereal preview links | `SentEmails.tsx` |
| **Ethereal Preview Links** | Clickable "View →" links to see email content in Ethereal | `SentEmails.tsx` |
| **Status Badges** | Color-coded badges for each email status | `ui/StatusBadge.tsx` |
| **Real-time Polling** | Dashboard auto-refreshes to show live status changes | `dashboard/page.tsx` |
| **Responsive UI** | TailwindCSS-powered responsive design | All components |

---

## 🚫 Hard Constraints Compliance

| Constraint | Status | How |
|-----------|--------|-----|
| ❌ **No cron jobs** | ✅ Compliant | No `node-cron`, `agenda`, `crontab`, or any cron library is used. The only `cron-parser` reference in `package-lock.json` is a transitive dependency of BullMQ itself — it is not used for scheduling. |
| ✅ **BullMQ delayed jobs** | ✅ Implemented | All scheduling uses `emailQueue.add(name, data, { delay: ms })` — pure BullMQ delayed jobs. |
| ✅ **Persistent across restarts** | ✅ Implemented | Redis AOF persistence (`--appendonly yes`) + PostgreSQL Docker volumes. Server restarts don't lose jobs. |
| ❌ **No duplicate sends** | ✅ Implemented | Idempotency enforced via `jobId` (set to `email.id`) and status check before send — already-sent emails are skipped. |
| ✅ **Rate limits not hardcoded** | ✅ Implemented | `MAX_EMAILS_PER_HOUR_PER_SENDER`, `WORKER_CONCURRENCY`, `MIN_DELAY_BETWEEN_EMAILS_MS` are all configurable via `backend/.env`. |
| ✅ **Rate-limited jobs not dropped** | ✅ Implemented | Rate-limited jobs use `job.moveToDelayed()` to reschedule to the next hourly window — never dropped or permanently failed. |
| ✅ **Redis-backed rate counters** | ✅ Implemented | Per-sender hourly counters in Redis (key: `ratelimit:{senderId}:{hourWindow}`) — safe across concurrent workers. |
| ✅ **Multiple senders** | ✅ Implemented | Each sender has their own Ethereal credentials, rate limit counter, and email history. |

---

## 🎥 Demo Video

📂 **[Watch the demo videos on Google Drive](https://drive.google.com/drive/folders/1NvihnM4n5g16aGNZl-45UjdcYebfNiSP?usp=sharing)**

The folder contains **two demo videos** covering different scenarios:

### 🎬 Scenario 1 — Full Workflow (End-to-End)

Demonstrates the complete email scheduling flow:

1. **Sign in** with Google OAuth
2. **Create a sender** (auto-generates Ethereal SMTP credentials)
3. **Compose and schedule** an email batch — enter recipients (or upload a CSV), set subject/body, and pick a future scheduled time
4. **Dashboard view** — watch the Scheduled Emails tab as emails appear with status `SCHEDULED`
5. **Real-time status transitions** — emails move through `SCHEDULED → QUEUED → SENDING → SENT` when the scheduled time arrives
6. **View sent emails** — switch to the Sent Emails tab, click **"View →"** to open the Ethereal preview and see the actual email content

### 🎬 Scenario 2 — Restart Persistence (Server Down → Back Up)

Demonstrates that scheduled emails **survive server restarts** and are still sent on time:

1. **Schedule emails** for a few minutes in the future
2. **Stop the backend server** (Ctrl+C in the terminal) — the frontend shows "failed to load" since the API is down
3. **Restart the backend** (`npm run dev`) — the server reconnects to Redis and PostgreSQL
4. **Emails are still there** — the Scheduled Emails tab shows all previously scheduled emails (not lost!)
5. **Emails send on time** — when the scheduled time arrives, the BullMQ worker picks up the jobs and sends them automatically, proving persistence and idempotency work correctly

---

## ⚠️ Assumptions, Shortcuts & Trade-offs

### Assumptions

| Assumption | Rationale |
|-----------|-----------|
| **Ethereal SMTP (not real email)** | This is a development/demo project. Ethereal provides a safe sandbox to test email sending without delivering to real inboxes. Switching to a production SMTP (Gmail, SendGrid, etc.) only requires changing the env variables. |
| **Live Demo vs Local Execution** | **IMPORTANT:** The live Render deployment cannot actually send Ethereal emails because Render's free tier aggressively blocks all outbound SMTP ports (25, 465, 587, and 2525) to prevent spam. Emails will show a "Connection timeout" on the live site. **This functionality works flawlessly when run locally**, as demonstrated in the included demo video. |
| **Single-process worker** | The BullMQ worker runs inside the same Express process. For production, you'd typically run workers as separate processes or containers for better scaling and fault isolation. |
| **Google OAuth only** | Only Google is configured as an auth provider via NextAuth.js. Adding more providers (GitHub, email/password) is straightforward but was scoped out. |
| **No authentication on backend API** | The backend API does not verify JWT/session tokens. In production, middleware would validate that requests come from authenticated users. |

### Shortcuts

| Shortcut | Impact |
|----------|--------|
| **Docker for infrastructure only** | The app itself runs on bare Node.js (not containerized). Docker is used only for PostgreSQL and Redis — simpler for local development. |
| **No email validation** | Email addresses are accepted as-is without RFC 5322 validation. Invalid addresses will fail at the SMTP level. |
| **No pagination** | The scheduled/sent email endpoints return all records. For large datasets, cursor-based pagination would be needed. |
| **Frontend polling (not WebSockets)** | The dashboard uses periodic polling (`setInterval`) instead of WebSocket/SSE for real-time updates. Polling is simpler and sufficient for a demo. |
| **Ethereal duplicate email handling** | Ethereal's `createTestAccount()` is rate-limited and often returns the same email address on repeated calls. We use `prisma.sender.upsert()` instead of `create()` so that duplicate Ethereal emails update the existing sender rather than crashing with a unique constraint violation. |

### Trade-offs

| Trade-off | Decision & Why |
|-----------|---------------|
| **Idempotency via DB status check** | Instead of using a separate idempotency table, we check the email's `status` field in PostgreSQL. This is simpler but adds a DB read before every send. |
| **Rate limit in Redis (not DB)** | Redis is faster than PostgreSQL for counters and auto-expiry (TTL). The trade-off is that rate limit data is separate from the main database, but Redis persistence minimises risk. |
| **Staggered delays at schedule time** | Delays are calculated upfront when scheduling (not dynamically at send time). This means if 500 emails are scheduled, all 500 BullMQ jobs are created immediately with pre-computed delays. This is simple but less flexible if you need dynamic re-ordering. |
| **Monolithic backend** | API + Worker in one process is simpler to deploy and demo, but wouldn't scale horizontally. In production, you'd split them into separate services. |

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
| `MAX_EMAILS_PER_HOUR_PER_SENDER` | `200` | Rate limit per sender per hour |
| `WORKER_CONCURRENCY` | `5` | Number of parallel job processors |
| `MIN_DELAY_BETWEEN_EMAILS_MS` | `2000` | Minimum delay between consecutive sends |

### Frontend (`frontend/.env.local`)

| Variable | Description |
|----------|-------------|
| `NEXTAUTH_URL` | Frontend URL (`http://localhost:3000`) |
| `NEXTAUTH_SECRET` | NextAuth session encryption secret |
| `GOOGLE_CLIENT_ID` | Google OAuth Client ID |
| `GOOGLE_CLIENT_SECRET` | Google OAuth Client Secret |
| `NEXT_PUBLIC_API_URL` | Backend API URL (`http://localhost:3001/api`) |

---

## 🐛 Troubleshooting

| Issue | Solution |
|-------|----------|
| `ECONNREFUSED :5432` | Docker not running → Open Docker Desktop, then run `docker-compose up -d` |
| `ECONNREFUSED :6379` | Same as above — Redis container isn't started |
| `redirect_uri_mismatch` | Add `http://localhost:3000/api/auth/callback/google` to Google Cloud Console → OAuth → Authorized redirect URIs |
| CORS errors in browser | Backend not running → Start with `npm run dev` in the backend folder |
| Emails stuck in `QUEUED` | Check the backend terminal for error logs (SMTP credentials may be wrong) |
| `Cannot GET /` on port 3001 | Normal! The backend is a REST API, not a website. Use the frontend at port 3000 |
| Rate limited emails not resuming | Wait until the next hour window (rate limit counters reset on the hour) |
| "Failed to create sender" | Ethereal returned a duplicate email. This is handled automatically via `upsert` — retry and the existing sender will be updated instead of crashing. |

---

## 📄 License

MIT
