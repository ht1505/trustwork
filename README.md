<div align="center">

```
████████╗██████╗ ██╗   ██╗███████╗████████╗██╗    ██╗ ██████╗ ██████╗ ██╗  ██╗
╚══██╔══╝██╔══██╗██║   ██║██╔════╝╚══██╔══╝██║    ██║██╔═══██╗██╔══██╗██║ ██╔╝
   ██║   ██████╔╝██║   ██║███████╗   ██║   ██║ █╗ ██║██║   ██║██████╔╝█████╔╝ 
   ██║   ██╔══██╗██║   ██║╚════██║   ██║   ██║███╗██║██║   ██║██╔══██╗██╔═██╗ 
   ██║   ██║  ██║╚██████╔╝███████║   ██║   ╚███╔███╔╝╚██████╔╝██║  ██║██║  ██╗
   ╚═╝   ╚═╝  ╚═╝ ╚═════╝ ╚══════╝   ╚═╝    ╚══╝╚══╝  ╚═════╝ ╚═╝  ╚═╝╚═╝  ╚═╝
```

### Milestone-based escrow for Indian freelancers.

**Money is locked before work starts. Freelancers never get ghosted.**

<br/>

[Getting Started](#-getting-started) · [How It Works](#-how-the-money-flows) · [Tech Stack](#-tech-stack) · [API Reference](#-api-reference) · [Deployment](#-deployment)

---

</div>

<br/>

## The Problem

> An estimated **70% of freelancers in India** have faced delayed or non-existent payments at some point. Clients ghost after delivery, dispute legitimate work without evidence, or simply refuse to pay. There is no neutral intermediary for the ₹20K–₹5L contract range — platforms like Upwork charge 20% commissions, and the Indian legal system offers no practical recourse for amounts this small.

**TrustWork eliminates trust from the equation.** The client's money is programmatically locked before any work begins. The freelancer works milestone by milestone and gets paid on approval — or automatically after 7 days of inactivity. Neither party needs to trust the other. The state machine and escrow rules enforce fair outcomes.

<br/>

## How the Money Flows

```
 ┌─────────┐     ┌──────────┐     ┌──────────┐     ┌──────────┐     ┌─────────┐
 │ CONTRACT│────→│  ESCROW  │────→│  SUBMIT  │────→│ APPROVE  │────→│  PAID   │
 │         │     │          │     │          │     │          │     │         │
 │ Client  │     │ Client   │     │Freelancer│     │ Client   │     │ Money   │
 │ creates │     │ locks    │     │ delivers │     │ reviews  │     │released │
 │ project │     │ ₹ funds  │     │ work     │     │ or auto  │     │ to FL   │
 └─────────┘     └──────────┘     └──────────┘     └──────────┘     └─────────┘
                                                         │
                                                    7d no response
                                                    ──→ AUTO-RELEASE
```

| Step | What Happens | Who Acts |
|------|-------------|----------|
| **1. Contract** | Client creates a project with milestones and assigns a freelancer by email | Client |
| **2. Escrow** | Client activates the project. All milestone amounts move to `ESCROWED` status | Client |
| **3. Submit** | Freelancer completes work, submits proof (URL). A 7-day auto-release timer begins | Freelancer |
| **4. Approve / Dispute** | Client reviews. Approval releases payment instantly. Dispute starts 3-day auto-resolve | Client |
| **5. Paid** | Money is released. When all milestones are released, project status becomes `COMPLETED` | System |

<br/>

## Milestone State Machine

Every milestone follows a strict finite state machine. All transitions are declared in one file. Invalid transitions throw a `409 Conflict` before any database write occurs.

```
                    ┌──────────────────────────────────────┐
                    │         MILESTONE LIFECYCLE          │
                    └──────────────────────────────────────┘

                    ┌──────────┐
                    │ CREATED  │  Project is in DRAFT
                    └────┬─────┘
                         │ activate project
                    ┌────▼─────┐
                    │ ESCROWED │  Funds locked
                    └────┬─────┘
                         │ freelancer submits
                    ┌────▼─────┐
              ┌─────┤SUBMITTED ├─────┐
              │     └──────────┘     │
         approve                  dispute
              │                      │
        ┌─────▼────┐          ┌──────▼───┐
        │ APPROVED │          │ DISPUTED │
        └─────┬────┘          └──────┬───┘
              │                      │ auto-resolve (3d)
              │    ┌──────────┐      │
              └───→│ RELEASED │◄─────┘
                   └──────────┘
                   Terminal state
```

<br/>

## Tech Stack

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| **Frontend** | React 18 + Vite + Tailwind CSS v3 | Fast HMR, utility-first CSS, component model |
| **Backend** | Node.js + Express.js (CommonJS) | Lightweight, unopinionated, widely understood |
| **Auth** | JWT access (15min) + refresh (7d httpOnly cookie) | Stateless auth with secure token rotation |
| **Database** | MySQL 8 via `mysql2` — **raw SQL only** | Relational integrity for financial data; no ORM by design |
| **Scheduler** | `node-cron` | Hourly jobs for auto-release and dispute resolution |
| **State** | Zustand | Minimal, boilerplate-free client state |
| **Animation** | Framer Motion | Physics-based page transitions and list stagger |
| **Deploy** | Railway (API + MySQL) + Vercel (SPA) | Free tier, zero DevOps overhead |

> **Why raw SQL?** I chose raw SQL over Prisma/Sequelize to understand what ORMs abstract away: parameterized queries for SQL injection prevention, connection pooling via `mysql2`, and manual transaction control (`getConnection` → `beginTransaction` → `commit`/`rollback`). For a learning project, the tradeoff was worth it.

<br/>

## Key Engineering Decisions

<details>
<summary><strong>1. Idempotent Financial Transactions</strong> — click to expand</summary>

<br/>

Financial operations (escrow, release, auto-release, dispute-release) are triple-guarded:

```
Layer 1: State Machine    →  assertTransition() prevents invalid status changes
Layer 2: Application Check →  isAlreadyProcessed() fast-path avoids DB constraint hit  
Layer 3: DB Constraint     →  UNIQUE(idempotency_key) is the final safety net
```

Even if the server crashes mid-transaction and the client retries, money never moves twice. The `transactions` table stores every financial event with a unique idempotency key. This pattern is called **"at-most-once with DB-level enforcement."**

```javascript
// Before any financial write:
const key = `approve-${milestoneId}`;
if (await isAlreadyProcessed(pool, key)) return; // Fast path

// Inside transaction:
await recordTransaction(conn, { milestoneId, type: 'RELEASE', amount, key, status: 'SUCCESS' });
// ↑ UNIQUE constraint on idempotency_key prevents duplicates even on crash+retry
```

</details>

<details>
<summary><strong>2. Crash-Safe Auto-Release Scheduler</strong> — click to expand</summary>

<br/>

Two cron jobs run hourly:

| Job | Schedule | Query | Action |
|-----|----------|-------|--------|
| Auto-release | Every hour at `:00` | `WHERE status='SUBMITTED' AND auto_release_at <= NOW()` | Release payment to freelancer |
| Dispute auto-resolve | Every hour at `:30` | `WHERE status='OPEN' AND auto_resolve_at <= NOW()` | Resolve in freelancer's favor |

**Crash safety:** If the server was down for 3 hours, on restart the job catches up — it queries by `<= NOW()`, so all missed milestones are processed. Idempotency keys prevent double-processing. This is "at-least-once delivery with idempotent processing."

</details>

<details>
<summary><strong>3. Milestone Gating</strong> — click to expand</summary>

<br/>

A freelancer cannot submit milestone N until milestone N-1 is `RELEASED`. This enforces sequential delivery:

```javascript
if (milestone.sequence_order > 1) {
  const [prev] = await pool.query(
    'SELECT status FROM milestones WHERE project_id = ? AND sequence_order = ?',
    [milestone.project_id, milestone.sequence_order - 1]
  );
  if (prev[0].status !== 'RELEASED') {
    throw new Error('Complete previous milestone first'); // 400
  }
}
```

The first milestone (sequence_order 1) skips this check.

</details>

<details>
<summary><strong>4. JWT Refresh Token Rotation</strong> — click to expand</summary>

<br/>

```
Access Token  →  15 minutes  →  Stored in Zustand (memory only)
Refresh Token →  7 days      →  httpOnly cookie (not accessible by JS)
                                 Stored in DB as SHA-256 hash
                                 One active token per user (upsert)
```

On 401, the Axios interceptor automatically calls `/api/auth/refresh`, gets a new access token, and retries the original request. Concurrent 401s are queued to prevent multiple refresh calls.

</details>

<br/>

## Project Structure

```
trustwork/
│
├── server/                          # Express.js API
│   ├── src/
│   │   ├── config/db.js             # MySQL2 connection pool
│   │   ├── middleware/
│   │   │   ├── auth.js              # JWT Bearer token verification
│   │   │   ├── roleGuard.js         # Role-based access control factory
│   │   │   └── errorHandler.js      # Global error handler (4-arg Express middleware)
│   │   ├── modules/
│   │   │   ├── auth/                # Register, login, refresh, logout
│   │   │   ├── projects/            # CRUD + activate (escrow simulation)
│   │   │   ├── milestones/          # Submit, approve, dispute
│   │   │   ├── disputes/            # View + freelancer note
│   │   │   └── ledger/              # Immutable audit trail
│   │   ├── jobs/
│   │   │   └── autoRelease.job.js   # Cron: 7-day auto-release + 3-day dispute resolve
│   │   ├── utils/
│   │   │   ├── stateMachine.js      # Milestone FSM (pure functions, no DB)
│   │   │   ├── idempotency.js       # Transaction deduplication
│   │   │   └── apiResponse.js       # Consistent { success, message, data } shape
│   │   └── app.js                   # Express app assembly
│   ├── server.js                    # Entry point
│   ├── schema.sql                   # MySQL 8 DDL (6 tables)
│   └── .env.example                 # Environment variable template
│
├── client/                          # React 18 SPA
│   ├── src/
│   │   ├── api/axios.js             # Axios + auth interceptor + auto-refresh
│   │   ├── store/authStore.js       # Zustand auth state
│   │   ├── hooks/useProject.js      # Project data + milestone actions
│   │   ├── components/
│   │   │   ├── ui/                  # Button, Badge, Card, Modal
│   │   │   └── layout/              # Navbar, PageWrapper
│   │   ├── pages/
│   │   │   ├── Landing.jsx          # Marketing page with CSS milestone animation
│   │   │   ├── Login.jsx            # Email + password auth
│   │   │   ├── Register.jsx         # Role toggle (client/freelancer)
│   │   │   ├── Dashboard.jsx        # Role-aware project grid with progress bars
│   │   │   ├── NewProject.jsx       # 3-step wizard with dynamic milestones
│   │   │   ├── ProjectDetail.jsx    # Vertical milestone timeline (hero page)
│   │   │   └── Ledger.jsx           # Audit trail with expandable JSON metadata
│   │   └── utils/formatCurrency.js  # INR formatter (lakh/crore grouping)
│   ├── tailwind.config.js           # Custom dark theme palette
│   └── vite.config.js               # Dev proxy: /api → localhost:5000
│
└── README.md
```

<br/>

## Getting Started

### Prerequisites

```
Node.js  ≥ 18
MySQL    ≥ 8.0
npm      ≥ 9
```

### 1. Clone and install

```bash
git clone https://github.com/your-username/trustwork.git
cd trustwork

# Backend
cd server && npm install

# Frontend
cd ../client && npm install
```

### 2. Set up the database

```bash
# Connect to MySQL and run the schema
mysql -u root -p < server/schema.sql
```

This creates the `trustwork` database with 6 tables: `users`, `projects`, `milestones`, `transactions`, `disputes`, `ledger_entries`, `refresh_tokens`.

### 3. Configure environment

```bash
cp server/.env.example server/.env
```

Edit `server/.env` with your MySQL credentials. Generate strong JWT secrets:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 4. Start development servers

```bash
# Terminal 1 — Backend (port 5000)
cd server && npm run dev

# Terminal 2 — Frontend (port 5173, proxies /api to 5000)
cd client && npm run dev
```

Open `http://localhost:5173` — the landing page should render immediately. Register a freelancer and a client to test the full flow.

<br/>

## API Reference

### Authentication

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/api/auth/register` | -- | Create account. Body: `{ name, email, password, role }` |
| `POST` | `/api/auth/login` | -- | Get access token + set refresh cookie |
| `POST` | `/api/auth/refresh` | Cookie | Exchange refresh cookie for new access token |
| `POST` | `/api/auth/logout` | Cookie | Clear refresh token from DB + cookie |

### Projects

| Method | Endpoint | Auth | Role | Description |
|--------|----------|------|------|-------------|
| `GET` | `/api/projects` | Bearer | Any | List projects for authenticated user |
| `POST` | `/api/projects` | Bearer | Client | Create project with milestones |
| `GET` | `/api/projects/:id` | Bearer | Participant | Project detail with milestones + users |
| `PATCH` | `/api/projects/:id/activate` | Bearer | Client | Simulate escrow (DRAFT → ACTIVE) |

### Milestones

| Method | Endpoint | Auth | Role | Description |
|--------|----------|------|------|-------------|
| `POST` | `/api/milestones/:id/submit` | Bearer | Freelancer | Submit deliverable URL + note |
| `POST` | `/api/milestones/:id/approve` | Bearer | Client | Approve and release payment |
| `POST` | `/api/milestones/:id/dispute` | Bearer | Client | Raise dispute (3-day auto-resolve) |

### Disputes & Ledger

| Method | Endpoint | Auth | Role | Description |
|--------|----------|------|------|-------------|
| `GET` | `/api/disputes/:id` | Bearer | Participant | Dispute with milestone + project context |
| `POST` | `/api/disputes/:id/note` | Bearer | Freelancer | Add response note to open dispute |
| `GET` | `/api/projects/:id/ledger` | Bearer | Participant | Immutable audit trail (newest first) |

<br/>

## Database Schema

6 tables, all using `CHAR(36)` UUIDs as primary keys:

```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│     users        │     │    projects       │     │   milestones     │
├─────────────────┤     ├──────────────────┤     ├─────────────────┤
│ id (PK, UUID)   │◄────│ client_id (FK)   │     │ id (PK, UUID)   │
│ name             │◄────│ freelancer_id(FK)│────→│ project_id (FK) │
│ email (UNIQUE)   │     │ title            │     │ title            │
│ password (hash)  │     │ total_amount     │     │ amount           │
│ role (enum)      │     │ status (enum)    │     │ status (enum)    │
│ created_at       │     │ created_at       │     │ sequence_order   │
└────────┬────────┘     └──────────────────┘     │ deliverable_url  │
         │                                        │ auto_release_at  │
         │              ┌──────────────────┐     └────────┬────────┘
         │              │  transactions     │              │
         │              ├──────────────────┤              │
         │              │ milestone_id (FK)│◄─────────────┘
         │              │ type (enum)      │
         │              │ amount           │     ┌─────────────────┐
         │              │ idempotency_key  │     │    disputes      │
         │              │ (UNIQUE)         │     ├─────────────────┤
         │              └──────────────────┘     │ milestone_id(FK)│
         │                                        │ raised_by (FK) │
         │              ┌──────────────────┐     │ reason          │
         └─────────────→│  refresh_tokens   │     │ auto_resolve_at │
                        ├──────────────────┤     │ status (enum)   │
                        │ user_id (FK,UQ)  │     └─────────────────┘
                        │ token_hash       │
                        │ expires_at       │     ┌─────────────────┐
                        └──────────────────┘     │ ledger_entries   │
                                                  ├─────────────────┤
                                                  │ project_id (FK) │
                                                  │ milestone_id    │
                                                  │ actor_id        │
                                                  │ action          │
                                                  │ meta (JSON)     │
                                                  └─────────────────┘
```

<br/>

## Deployment

### Backend → Railway (Free Tier)

1. Create a new project on [Railway](https://railway.app)
2. Add a **MySQL plugin** — Railway provisions an instance and sets `DATABASE_URL`
3. Connect your GitHub repo, set root directory to `server/`
4. Add environment variables from `.env.example` using Railway's MySQL credentials
5. Railway auto-deploys on every push to `main`

### Frontend → Vercel (Free Tier)

1. Create a new project on [Vercel](https://vercel.com)
2. Connect your GitHub repo, set root directory to `client/`
3. Add env var: `VITE_API_URL` = your Railway backend URL
4. Vercel auto-deploys on every push to `main`

<br/>

## Interview Discussion Points

<details>
<summary><strong>Q: Why raw SQL instead of an ORM like Prisma?</strong></summary>

<br/>

I chose raw SQL because I wanted to understand what ORMs abstract away. Writing parameterized queries directly taught me about SQL injection prevention (using `?` placeholders, never string concatenation), connection pooling (the `mysql2` pool manages connections transparently), and how transactions work at the driver level (`getConnection`, `beginTransaction`, `commit`, `rollback`). In a production codebase with a larger team, I would evaluate whether an ORM's migration system and type safety justify the abstraction cost. For this project, raw SQL kept the mental model simple and made the queries fully visible during code review.

</details>

<details>
<summary><strong>Q: How does the system prevent double-spending?</strong></summary>

<br/>

Three layers:

1. **State machine** — `assertTransition()` prevents invalid state changes (you can't release a milestone that isn't in `SUBMITTED` or `DISPUTED` status)
2. **Application check** — `isAlreadyProcessed(pool, key)` is a fast-path that avoids hitting the DB constraint on every retry
3. **Database constraint** — `UNIQUE(idempotency_key)` on the `transactions` table is the final safety net

Even if the server crashes mid-transaction and a client retries, the money won't move twice. The DB constraint catches it.

</details>

<details>
<summary><strong>Q: How would you add real payment processing?</strong></summary>

<br/>

I would integrate Razorpay. When a client activates a project, the backend creates a Razorpay Order with the total amount. The client completes payment on the frontend using Razorpay Checkout.js. Razorpay fires a webhook to `/api/webhooks/razorpay`, which verifies the HMAC-SHA256 signature and transitions milestones from `CREATED` to `ESCROWED` within a DB transaction — using the same idempotency pattern already built. For payouts, each milestone release triggers a Razorpay Payout to the freelancer's linked bank account. The architecture supports this with zero changes to the state machine or transaction table. Adding the webhook handler is approximately a 2-hour task.

</details>

<br/>

---

<div align="center">

**Built as a portfolio project to demonstrate full-stack engineering with real financial system patterns.**

MIT License

</div>
