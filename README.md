# EventCraft — Event Management & Registration Platform

A full-stack **Modular Monolith** event management and registration platform where organizations sign up, create events, build custom event landing pages without writing code, configure dynamic registration forms and free ticket categories, publish public event links, collect registrations with QR-code tickets and confirmation emails, and manage participants from a dashboard — alongside an isolated Platform Admin panel.

---

## Tech Stack & Rationale

| Layer | Choice | Why |
| --- | --- | --- |
| **Frontend** | React 18, Vite, React Router v7, Tailwind CSS | Fast component iteration, responsive utility-first styling, and clean shared renderers between the builder preview and public pages. |
| **Backend** | Node.js + Express.js (**CommonJS `require()`**) | Explicitly required modular CommonJS backend with low overhead and predictable middleware pipelines. |
| **Database & ORM** | PostgreSQL (Supabase) + **Prisma ORM** (`@prisma/client`) | Type-safe relational queries, `JSONB` support for landing sections & form responses, and `$transaction` with `FOR UPDATE` row locks to prevent ticket overselling. |
| **Background Queue & Cron** | `pg-boss` + `node-cron` | `pg-boss` decouples confirmation email sending/retries from HTTP registration transactions; `node-cron` automatically closes expired registration windows. |
| **Validation** | Zod | Strict request validation per module plus a runtime Zod schema factory (`buildDynamicRegistrationSchema`) for user-defined event registration forms. |
| **Email** | Resend (Sandbox mode) | Simple transactional email API with automatic retry handling via `pg-boss`. |
| **File Storage** | Multer + Strategy (`Cloudinary` / Local Disk) | Multer handles multipart validation/limits; a storage strategy supports Cloudinary in production and automatic `/uploads` local disk fallback in development. |
| **QR Tickets** | `qrcode` (backend) + `qrcode.react` (frontend) | Generates verifiable QR tokens in emails and downloadable PNG tickets on the confirmation screen. |

---

## Modular Monolith Architecture

The backend (`backend/src`) is organized into independent, feature-based modules (`routes` → `controller` → `service` → `repository` + `schemas`), following SOLID, DRY, KISS, and Separation of Concerns:

- **Singleton:** Shared `PrismaClient` (`config/prisma.js`), `EmailProvider` (`shared/email/email.factory.js`), and `pg-boss` queue (`config/queue.js`).
- **Adapter & Factory:** `EmailProvider` interface (`shared/email/email.interface.js`) with `ResendEmailAdapter` / `NoopEmailAdapter` created by `createEmailProvider`, plus `buildDynamicRegistrationSchema(fields)` (`modules/form-builder/formBuilder.factory.js`).
- **Strategy:** `saveUploadedFile` (`config/storage.js`) switches cleanly between Cloudinary and local disk storage; `LandingPageRenderer.jsx` maps `template_key` to distinct layout templates (`modern-classic`, `bold-hero`, `minimal-editorial`).
- **Observer / Async Queue:** Registration commits enqueue `email.registration_confirmation` jobs processed asynchronously by `emailWorker.js`.

```text
TASK_ADDON/
├── backend/
│   ├── .env.example
│   ├── prisma/
│   │   ├── schema.prisma          # Prisma PostgreSQL schema (Supabase pooler + directUrl)
│   │   └── seed.js                # Initial platform admin seed (Prisma)
│   └── src/
│       ├── app.js                 # Express app, security headers, CORS, /api/v1 mount
│       ├── server.js              # Bootstrap, DB health, pg-boss worker, node-cron
│       ├── config/                # env, prisma, queue, storage
│       ├── shared/                # AppError, errorHandler, auth/adminAuth, email/ (interface, adapters, templates, service), csv, qr, slug
│       ├── modules/
│       │   ├── auth/              # Organization registration, login, logout, profile
│       │   ├── dashboard/         # Organization metrics, upcoming/past events, recent regs
│       │   ├── events/            # Event CRUD, status lifecycle, media uploads
│       │   ├── landing-page/      # 3 templates, theme/fonts, 7 section types, asset upload
│       │   ├── form-builder/      # Dynamic fields CRUD + runtime Zod factory
│       │   ├── tickets/           # Ticket categories, capacity limits, registration window
│       │   ├── public-events/     # Public landing fetch, atomic registration, QR, email, report
│       │   ├── registrations/     # Event stats, time-series, participant search/filter, CSV
│       │   └── admin/             # Isolated admin auth, org toggle, event takedowns
└── frontend/
    ├── .env.example
    └── src/
        ├── api/                   # Axios client & per-module API helpers
        ├── context/               # AuthContext, AdminAuthContext, ToastContext
        ├── components/
        │   ├── ui/                # Reusable Button, Input, Card, Badge, Modal, Spinner, EmptyState
        │   ├── layout/            # PublicLayout, OrgDashboardLayout, AdminLayout
        │   ├── landing-templates/ # Shared WYSIWYG 3-template LandingPageRenderer
        │   └── dynamic-form/      # Shared DynamicFormRenderer & client validation
        └── pages/                 # Auth, Dashboard, Events, Builders, Public Pages, Admin Portal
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
- **PostgreSQL** database (configured for Supabase Transaction Pooler + Direct Session URL)

### 1. Backend Setup
```bash
cd backend
npm install
cp .env.example .env
```
Fill in `backend/.env` with your PostgreSQL `DATABASE_URL` / `DIRECT_URL`, JWT secrets, and `RESEND_API_KEY`.

Run Prisma client generation, database migrations, and seed the initial platform admin:
```bash
npm run prisma:generate
npm run migrate
npm run seed:admin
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
The Vite dev server runs on `http://localhost:5173` and proxies `/api` and `/uploads` to `http://localhost:5000`.

### 3. Production Build
```bash
# Frontend production bundle
cd frontend
npm run build
```

---

## Features Completed

- **Module 1 — Organization Auth & Isolation:** Registration (with logo upload), login/logout (`httpOnly` cookies), bcrypt password hashing, rate limiting, and strict server-side `organization_id` isolation.
- **Module 2 — Organization Dashboard:** Total/active events, total confirmed registrations, upcoming/past event tabs, recent registrations feed, and quick Create Event action.
- **Module 3 — Event Creation & Management:** Multi-step creation wizard, online/offline/hybrid modes, venue & organizer info, banner/logo/gallery uploads, promo video URL, status lifecycle.
- **Module 4 — Landing Page Builder:** 3 customizable templates (`modern-classic`, `bold-hero`, `minimal-editorial`), color & font pickers, hero/highlights/banner editor, 7 section types (`About`, `Schedule`, `Speakers`, `Sponsors`, `Venue`, `FAQs`, `Contact`), drag-and-drop + arrow reordering, visibility toggles, and desktop/mobile/fullscreen live WYSIWYG preview.
- **Module 5 — Dynamic Registration Form Builder:** 10 field types (`short_text`, `long_text`, `email`, `phone`, `number`, `dropdown`, `radio`, `checkbox`, `date`, `file`), quick presets, options manager, min/max validation rules, client + server runtime Zod validation, and interactive preview.
- **Module 6 — Ticket Categories & Capacity:** Multi-tier free tickets, per-category quantities, overall event `max_capacity`, registration start/end dates, live remaining seat computation, and `node-cron` auto-close.
- **Module 7 & 8 — Publishing, Public Link & Participant Registration:** Unique `/event/:slug` public pages, atomic row-locked registration preventing overselling, duplicate email protection, unique `REG-YYYY-XXXXXX` ID, Resend confirmation email via `pg-boss`, confirmation page with downloadable PNG QR ticket & print support.
- **Module 9 — Event Management Dashboard:** Per-event & per-category stats, daily registrations-over-time chart, search by name/email/phone/code, ticket & date filters, submission detail modal, CSV export (with formula-injection sanitization), cancel/delete controls.
- **Module 10 — Admin Panel:** Isolated `/admin/login` portal, platform metrics, organization activation/deactivation, and reported-event takedown/restore workflow.

---

## Known Limitations & Assumptions

1. **Database & ORM Choice:** [task.md](file:///c:/Users/aN/Desktop/TASK_ADDON/task.md) referenced both `pg-boss`/`pg-pool` and `SQLite`, while [flow.md](file:///c:/Users/aN/Desktop/TASK_ADDON/flow.md) specified PostgreSQL. The implementation uses **Supabase PostgreSQL** with **Prisma ORM** (`url` via PgBouncer transaction pooler and `directUrl` via session pooler), while `pg-boss` manages its own `pgboss` schema for background email retries.
2. **Storage Strategy:** Uses **Multer** with a configurable storage adapter supporting **Cloudinary** (`STORAGE_DRIVER=cloudinary`) and automatic **local disk fallback** (`STORAGE_DRIVER=local`) so local development works without Cloudinary credentials.
3. **Resend Sandbox Mode:** In Resend Sandbox mode, emails can only be delivered to your verified Resend account email unless a custom sending domain is verified. Registration transactions still succeed even if Resend rejects an unverified external test recipient (logged and recorded as `email_status = 'failed'`).
4. **Admin Seed Credentials:** Running `npm run seed:admin` creates the initial admin account configured via `ADMIN_SEED_EMAIL` and `ADMIN_SEED_PASSWORD` in `.env`.
