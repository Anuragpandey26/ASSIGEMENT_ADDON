# EventCraft — Event Management & Registration Platform

A full-stack **Modular Monolith** event management and registration platform where organizations sign up, create events, design custom event landing pages without writing code, configure dynamic registration forms and free ticket categories, publish unique public event links, collect concurrent-safe registrations with QR-code passes and confirmation emails, and manage participants from a dedicated dashboard — alongside an isolated Platform Admin panel.

---

## UI Showcase

### Public Portal & Published Event Page

| Home Page | Published Event Hero |
| --- | --- |
| ![Home Page](docs/screenshots/01-home-page.png) | ![Published Event Hero](docs/screenshots/09-published-event-hero.png) |

**Schedule & Dynamic Registration Form (Public Event Page)**

![Published Event Registration Form](docs/screenshots/10-published-event-registration.png)

---

### Organizer Portal

| Organizer Dashboard | My Events Directory |
| --- | --- |
| ![Organizer Dashboard](docs/screenshots/02-organizer-dashboard.png) | ![My Events Directory](docs/screenshots/03-organizer-events.png) |

| Event Overview & Daily Analytics | No-Code Landing Page Builder (Live Preview) |
| --- | --- |
| ![Event Overview](docs/screenshots/04-event-overview.png) | ![Landing Page Builder](docs/screenshots/05-landing-page-builder.png) |

| Dynamic Registration Form Builder | Ticket Categories & Capacity Window |
| --- | --- |
| ![Form Builder](docs/screenshots/06-form-builder.png) | ![Ticket Categories](docs/screenshots/07-ticket-categories.png) |

**Participants Table, Search Filters & CSV Export**

![Participants Dashboard](docs/screenshots/08-participants-dashboard.png)

---

### Platform Admin Panel (Isolated Auth)

| Admin Platform Overview | Organizations Governance |
| --- | --- |
| ![Admin Dashboard](docs/screenshots/11-admin-dashboard.png) | ![Admin Organizations](docs/screenshots/12-admin-organizations.png) |

**Events Moderation & Flagged Reports**

![Admin Events & Moderation](docs/screenshots/13-admin-events.png)

---

## Tech Stack & Engineering Highlights

| Layer | Choice | Key Details |
| --- | --- | --- |
| **Frontend** | React 18, Vite, React Router v7, Tailwind CSS | Shared WYSIWYG `LandingPageRenderer` and `DynamicFormRenderer`, centralized UI primitives (`components/ui`) and shared constants (`utils/eventConstants.js`), plus `VITE_API_BASE_URL` env support with Vite dev proxy. |
| **Backend** | Node.js + Express.js (**CommonJS `require()`**) | Strict Modular Monolith with `index.js` module facades, zero cross-module repository imports, Zod validation, Helmet, CORS, and rate limiting. |
| **Database & ORM** | PostgreSQL (Supabase) + **Prisma ORM** | Pooler (`DATABASE_URL` with `?pgbouncer=true`) + direct session URL (`DIRECT_URL` for migrations & `pg-boss`), `JSONB` landing sections/form responses, and transactional `FOR UPDATE` row locking. |
| **Background Queue & Cron** | `pg-boss` + `node-cron` | Production-hardened queue with exponential backoff retries (`retryLimit: 4`, `retryBackoff: true`), Dead Letter Queue (`.dlq`), `singletonKey` job idempotency, poison-pill guards, health state monitoring, and graceful shutdown draining (`stopQueue` + `closePrisma`); `node-cron` auto-closes expired registration windows. |
| **Concurrency & Safety** | Prisma `$transaction` + Atomic Conditional Updates | Locks event/category rows (`FOR UPDATE`) and prevents overselling or negative counts during concurrent public registrations. |
| **QR & Printable Tickets** | `qrcode`, `crypto`, Pure HTML/CSS Pass (`ticketPass.template.js`) | Generates unique `REG-YYYY-XXXXXX` codes, 192-bit (`crypto.randomBytes(24)`) QR verification tokens, and a pure dynamic HTML/CSS printable & Save-to-PDF ticket pass with zero external PDF libraries. |
| **Email & Event Bus** | `domainEventBus` + `EmailProvider` (`ResendEmailAdapter` / `NoopEmailAdapter`) | Decoupled `EventEmitter` bus triggers `pg-boss` email jobs on `REGISTRATION_CONFIRMED`; HTML layouts (`base.layout.js`, `registrationConfirmation.template.js`) are separated from delivery adapters. |
| **Uploads & Storage** | Dedicated `upload.middleware.js` + `StorageProvider` (`Cloudinary` / `Local`) | Memory-buffered Multer MIME/size validation (`uploadSingleImage`, `uploadEventMedia`, `uploadRegistrationFiles`) paired with pluggable `CloudinaryStorageAdapter` and `LocalStorageAdapter`. |

---

## Modular Monolith Architecture & Design Patterns

All 9 backend modules expose explicit `index.js` facades (`routes`, `service`, and domain helpers) and share cross-cutting ownership checks through `requireEventOwnership` (`shared/middlewares/eventOwnership.middleware.js`):

- **Singleton:** Shared `PrismaClient` (`config/prisma.js`), `EmailProvider` (`shared/email/email.factory.js`), `StorageProvider` (`shared/storage/storage.factory.js`), `domainEventBus` (`shared/events/domainEventBus.js`), and `pg-boss` queue (`config/queue.js`).
- **Adapter & Factory:** `EmailProvider` (`ResendEmailAdapter`, `NoopEmailAdapter`) via `createEmailProvider`; `StorageProvider` (`CloudinaryStorageAdapter`, `LocalStorageAdapter`) via `createStorageProvider`; `createUploadMiddleware`; and runtime Zod form schema factory (`buildDynamicRegistrationSchema`).
- **Strategy:** Pluggable storage and email drivers controlled by environment config; `LandingPageRenderer.jsx` maps `template_key` across `modern-classic`, `bold-hero`, and `minimal-editorial`.
- **Observer:** `publicEvents.service.js` emits `DOMAIN_EVENTS.REGISTRATION_CONFIRMED` onto `domainEventBus`, consumed by `emailWorker.js` (`registerEmailDomainListeners()`) to enqueue idempotent `pg-boss` jobs.
- **Repository:** Strict per-module `*.repository.js` files encapsulating all Prisma queries and transactions.

```text
TASK_ADDON/
├── docs/
│   └── screenshots/               # Live UI captures embedded in README
├── backend/
│   ├── .env.example
│   ├── prisma/
│   │   ├── schema.prisma          # Prisma PostgreSQL schema (Supabase pooler + directUrl)
│   │   ├── seed.js                # Initial platform admin seed
│   │   └── demo-seed.js           # Rich multi-org / multi-status demo dataset seed
│   └── src/
│       ├── app.js                 # Express app, Helmet, CORS, rate limiters, /api/v1 mount
│       ├── server.js              # Bootstrap, DB check, domain listeners, pg-boss, cron, graceful shutdown
│       ├── config/                # env, prisma, queue (DLQ + retries), storage facade
│       ├── shared/
│       │   ├── email/             # email.interface, email.factory, email.service, adapters/, templates/
│       │   ├── storage/           # storage.interface, storage.factory, adapters/ (cloudinary, local)
│       │   ├── tickets/           # Pure HTML/CSS printable & PDF-ready ticketPass.template.js
│       │   ├── events/            # domainEventBus.js (Observer EventEmitter)
│       │   ├── middlewares/       # auth, adminAuth, eventOwnership, upload, validate
│       │   ├── errors/            # AppError hierarchy & errorHandler
│       │   └── utils/             # asyncHandler, csv (formula-safe), html (escapeHtml), jwtCookie, logger, qr, slug
│       └── modules/
│           ├── auth/              # Organization signup, login, logout, profile (index.js facade)
│           ├── dashboard/         # Org metrics, upcoming/past events, recent registrations
│           ├── events/            # Event CRUD, status lifecycle, media uploads
│           ├── landing-page/      # 3 templates, theme/fonts, 7 section types, asset upload
│           ├── form-builder/      # Dynamic fields CRUD + runtime Zod factory
│           ├── tickets/           # Ticket categories, capacity limits, auto-close window
│           ├── public-events/     # Public landing fetch, atomic registration, QR, emailWorker, report
│           ├── registrations/     # Event stats, time-series, participant search/filter, CSV export
│           └── admin/             # Isolated admin auth, org toggle, event takedowns & restore
└── frontend/
    ├── .env.example               # Optional VITE_API_BASE_URL (defaults to /api/v1 via Vite proxy)
    ├── vite.config.js             # Proxies /api and /uploads to http://localhost:5000 in dev
    └── src/
        ├── api/                   # Shared Axios client + per-module API helpers
        ├── context/               # AuthContext, AdminAuthContext, ToastContext
        ├── utils/                 # Shared status badges, categories, modes & date formatting
        ├── components/
        │   ├── auth/              # ProtectedRoute & AdminProtectedRoute
        │   ├── ui/                # Badge, Button, Card, EmptyState, Input, Modal, Spinner
        │   ├── layout/            # PublicLayout, OrgDashboardLayout, AdminLayout
        │   ├── landing-templates/ # Shared WYSIWYG 3-template LandingPageRenderer
        │   └── dynamic-form/      # Shared DynamicFormRenderer & client validation
        └── pages/                 # Auth, Dashboard, Events, Landing & Form Builders, Public Pages, Admin Portal
```

---

## Database Schema & ER Diagram

```mermaid
erDiagram
    ORGANIZATIONS ||--o{ EVENTS : creates
    EVENTS ||--|| EVENT_LANDING_PAGES : has
    EVENTS ||--o{ EVENT_FORM_FIELDS : defines
    EVENTS ||--o{ TICKET_CATEGORIES : offers
    EVENTS ||--o{ REGISTRATIONS : receives
    TICKET_CATEGORIES ||--o{ REGISTRATIONS : categorizes
    EVENTS ||--o{ EVENT_REPORTS : flagged_by

    ORGANIZATIONS {
        uuid id PK
        varchar name
        varchar slug UK
        varchar email UK
        varchar phone
        text password_hash
        text logo_url
        boolean is_active
    }
    ADMINS {
        uuid id PK
        varchar name
        varchar email UK
        text password_hash
        varchar role
    }
    EVENTS {
        uuid id PK
        uuid organization_id FK
        varchar title
        varchar slug UK
        date event_date
        varchar mode
        integer max_capacity
        timestamptz registration_start_at
        timestamptz registration_end_at
        varchar status
    }
    EVENT_LANDING_PAGES {
        uuid id PK
        uuid event_id FK
        varchar template_key
        varchar hero_heading
        jsonb theme_config
        jsonb sections
    }
    EVENT_FORM_FIELDS {
        uuid id PK
        uuid event_id FK
        varchar field_key
        varchar field_type
        boolean is_required
        jsonb options
        jsonb validation_rules
    }
    TICKET_CATEGORIES {
        uuid id PK
        uuid event_id FK
        varchar name
        integer quantity
        integer registered_count
        boolean is_active
    }
    REGISTRATIONS {
        uuid id PK
        varchar registration_code UK
        uuid event_id FK
        uuid ticket_category_id FK
        varchar participant_email
        jsonb form_responses
        varchar qr_token UK
    }
    EVENT_REPORTS {
        uuid id PK
        uuid event_id FK
        text reason
        varchar status
    }
```

---

## Local Setup Instructions

### Prerequisites
- **Node.js** v20+ (tested on v22.18.0) and **npm**
- **PostgreSQL** database (configured for Supabase Transaction Pooler `6543` + Direct Session URL `5432`)

### 1. Backend Setup
```bash
cd backend
npm install
cp .env.example .env
```
Fill in `backend/.env` with your PostgreSQL `DATABASE_URL` / `DIRECT_URL`, JWT secrets, `ADMIN_SEED_*` credentials, and optional `RESEND_API_KEY` / Cloudinary credentials.

Generate Prisma Client, push the schema, seed the admin user, and optionally populate rich multi-organization demo data:
```bash
npm run prisma:generate
npm run migrate
npm run seed:admin
npm run seed:demo
```

Start the backend API server:
```bash
npm run dev
```
The API listens on `http://localhost:5000` (`GET /api/v1/health`).

### 2. Frontend Setup
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```
The Vite dev server runs on `http://localhost:5173`. By default `VITE_API_BASE_URL` uses `/api/v1` and [frontend/vite.config.js](frontend/vite.config.js) proxies `/api` and `/uploads` to `http://localhost:5000`. When deploying the frontend to a separate origin, set `VITE_API_BASE_URL` in `frontend/.env` to your backend URL (e.g. `https://api.yourdomain.com/api/v1`).

### 3. Production Build
```bash
cd frontend
npm run build
```

---

## Implemented Modules & Capabilities

- **Module 1 — Organization Auth & Isolation:** Registration (with logo upload via `uploadSingleImage`), login/logout (`httpOnly` typed JWT cookies), bcrypt password hashing, rate limiting, and strict server-side `organization_id` ownership enforcement (`requireEventOwnership`).
- **Module 2 — Organization Dashboard:** Total/active events, total confirmed registrations, upcoming/past event tabs, recent registrations feed, and quick Create Event action.
- **Module 3 — Event Creation & Management:** Multi-step creation wizard, online/offline/hybrid modes, venue & organizer info, banner/logo/gallery uploads (`uploadEventMedia`), promo video URL, and full status lifecycle (`draft`, `published`, `closed`, `cancelled`, `taken_down`).
- **Module 4 — Landing Page Builder:** 3 customizable templates (`modern-classic`, `bold-hero`, `minimal-editorial`), split theme/hero sub-panels (`BuilderThemePanel`, `BuilderHeroPanel`), color & font pickers, 7 section types (`About`, `Schedule`, `Speakers`, `Sponsors`, `Venue`, `FAQs`, `Contact`), drag-and-drop + arrow reordering, visibility toggles, and desktop/mobile/fullscreen live WYSIWYG preview.
- **Module 5 — Dynamic Registration Form Builder:** 10 field types (`short_text`, `long_text`, `email`, `phone`, `number`, `dropdown`, `radio`, `checkbox`, `date`, `file`), quick presets, options manager, min/max validation rules, client + server runtime Zod validation, and interactive preview.
- **Module 6 — Ticket Categories & Capacity:** Multi-tier free tickets, per-category quantities, overall event `max_capacity`, registration start/end dates, live remaining seat computation, and `node-cron` auto-close.
- **Module 7 & 8 — Publishing, Public Link, Queue & QR Ticket Pass:** Unique collision-safe `/event/:slug` public pages, row-locked atomic registration preventing overselling, duplicate email protection, unique `REG-YYYY-XXXXXX` code + 192-bit QR token, `pg-boss` confirmation email with retries & DLQ, and printable/Save-to-PDF dynamic HTML ticket pass (`?download=1` / `?autoprint=1`).
- **Module 9 — Event Management Dashboard:** Per-event & per-category stats, daily registrations-over-time chart, search by name/email/phone/code, ticket & date filters, submission detail modal, CSV export (with formula-injection sanitization), cancel/delete controls.
- **Module 10 — Admin Panel:** Isolated `/admin/login` portal, platform metrics, organization activation/deactivation, and reported-event takedown/restore workflow.

---

## Operational Notes

1. **Resend Sandbox Mode:** With a Sandbox `RESEND_API_KEY`, Resend restricts delivery to your verified Resend account email unless a custom sending domain is verified. Registrations always commit cleanly; failed deliveries retry up to 4 times via `pg-boss` with exponential backoff before moving to `email.registration_confirmation.dlq`.
2. **Storage Drivers:** Configure `STORAGE_DRIVER=cloudinary` with Cloudinary credentials in production, or keep `STORAGE_DRIVER=local` for zero-config local disk uploads served under `/uploads`.
3. **Graceful Shutdown:** On `SIGINT` / `SIGTERM`, the backend drains HTTP keep-alive connections, stops `node-cron`, gracefully drains active `pg-boss` workers (`stopQueue`), and disconnects Prisma (`closePrisma`).
