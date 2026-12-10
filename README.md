<div align="center">

<img src="docs/assets/hero.svg" alt="Turventa — the operating system for modern travel agencies" width="100%" />

<h3>A production-grade, multi-tenant B2B SaaS that gives every travel agency<br/>its own booking engine, CRM, marketing tools and branded website.</h3>

[![CI](https://github.com/efegullkan/turventa/actions/workflows/ci.yml/badge.svg)](https://github.com/efegullkan/turventa/actions/workflows/ci.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-%E2%89%A520-5FA04E?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?logo=tailwindcss&logoColor=white)
![Tests](https://img.shields.io/badge/API_tests-397-17B26A?logo=vitest&logoColor=white)

[**Features**](#-features) &nbsp;·&nbsp; [**How it works**](#-how-a-booking-works) &nbsp;·&nbsp; [**Architecture**](#-architecture) &nbsp;·&nbsp; [**Security**](#-security-by-design) &nbsp;·&nbsp; [**Quick start**](#-quick-start) &nbsp;·&nbsp; [**Türkçe**](README.tr.md)

</div>

<img src="docs/assets/stats.svg" alt="~70k lines of TypeScript · 397 automated API tests · 223 REST API endpoints · 55 migrations · 36 data models · 82 pages" width="100%" />

## 🎯 Why Turventa?

<table>
<tr>
<td width="33%" valign="top">

#### The problem
Small and mid-sized travel agencies run on spreadsheets, WhatsApp threads and a website they cannot update. Seats get double-booked, payments are tracked by hand, and customers drift away after their first trip.

</td>
<td width="33%" valign="top">

#### The solution
One platform for the whole business: tours and dated departures, live seat capacity, bookings and payments, a customer CRM, campaigns, reports, and a branded website that takes bookings by itself.

</td>
<td width="33%" valign="top">

#### The business model
Self-serve SaaS: sign up, a 14-day trial, then a monthly plan. Plans are managed from an admin panel with per-plan limits, feature gates, offer codes and storage quotas.

</td>
</tr>
</table>

## ✨ Features

<img src="docs/assets/feature-tour.svg" alt="Feature tour: Website Studio, bookings and payments, customer CRM, reports and conversion funnel" width="100%" />

<table>
<tr>
<td width="50%" valign="top">

### 🧭 Agency dashboard
- **Tours & departures.** A rich tour editor with a day-by-day itinerary builder, media gallery, categories, and dated departures with seat capacity.
- **Bookings.** Manual and online bookings, a strict status lifecycle, partial payments, status history and idempotent requests.
- **CRM.** Customer profiles, activity timeline, notes, follow-up tasks and booking history.
- **Campaigns & discount codes.** Percentage or fixed discounts with date windows, usage caps and tour targeting.
- **Reports & analytics.** Sales, customer and campaign reports, CSV export, and a UTM-attributed visitor → booking funnel.
- **Team & permissions.** Invite staff and grant per-module *view* or *manage* rights.
- **Reviews.** Moderate customer reviews and post public replies.
- **Plan & billing.** Usage meters, plan limits, feature gates, offer codes and upgrade prompts.

</td>
<td width="50%" valign="top">

### 🌐 Website Studio & storefront
- **A branded site for every agency.** Logo, colours, curated font pairs and layout "directions".
- **Section-based home page builder.** 13 section types (hero, featured tours, gallery, FAQ, WhatsApp CTA…), reorderable, with a navigation editor and per-page SEO.
- **Online booking.** Departure picker, capacity check, discount codes, and a booking-reference lookup page.
- **Blog.** Markdown editor with categories, tags and share buttons.
- **Domain search.** Live `.com / .org / .net` availability via the registries' public RDAP.
- **Legal pages.** Privacy, KVKK and cookie consent out of the box.

### 👤 Customer portal
Per-agency sign up and sign in, "My account", favourite tours, booking tracking and tour reviews.

### 🛠 Platform admin
Agencies (status, storage quota, custom offers), plans and prices, subscriptions, offer codes, sales demo sites, the platform blog and a full **audit log**.

</td>
</tr>
</table>

<img src="docs/assets/onboarding.svg" alt="Onboarding: sign up, business details, branding, website address, first tour, live" width="100%" />

## 🔄 How a booking works

<img src="docs/assets/booking-flow.svg" alt="Browse the storefront, send a request, one locked database transaction, the agency is notified, the agency manages the booking" width="100%" />

<details>
<summary><b>Show the exact request sequence</b> (from <code>bookings.service.ts</code>)</summary>
<br/>

```mermaid
sequenceDiagram
    autonumber
    actor T as Traveller
    participant W as Storefront (Next.js)
    participant A as API (Express)
    participant DB as PostgreSQL
    participant M as Email (Resend)

    T->>W: Choose departure, travellers, discount code
    W->>A: POST /api/public/agencies/:slug/tours/:tour/bookings<br/>(idempotency key)
    A->>A: Rate limit · customer session · validate input
    A->>DB: Was this idempotency key already used?
    alt Retry of the same request
        DB-->>A: Existing booking
        A-->>W: Original booking (no duplicate)
    else New request
        A->>DB: BEGIN
        A->>DB: SELECT departure … FOR UPDATE
        A->>A: Check remaining seats · snapshot prices
        A->>DB: SELECT campaign / code … FOR UPDATE
        A->>DB: INSERT booking (pending), discount usage, status history
        A->>DB: COMMIT
        A->>DB: Dashboard notification for the agency
        A-)M: Emails to the agency and the traveller (best effort)
        A->>DB: Record booking_success (server-side analytics)
        A-->>W: 201 Created · reference TRV-XXXXXXXX
    end
```

</details>

Every status change goes through a single transition table, which the dashboard, the API and the tests all share:

```mermaid
stateDiagram-v2
    direction LR
    [*] --> pending: booking request
    pending --> confirmed
    pending --> rejected
    pending --> cancelled
    confirmed --> completed
    confirmed --> cancelled
    cancelled --> confirmed: reinstate (capacity re-checked)
    rejected --> [*]
    completed --> [*]
```

## 🏗 Architecture

```mermaid
flowchart LR
    subgraph Users
        T([Travellers])
        A([Agency staff])
        P([Platform admin])
    end

    subgraph WEB["apps/web · Next.js 15 App Router"]
        MK[Marketing site<br/>& pricing]
        SF[Agency storefront<br/>/agency/:slug]
        DB[Agency dashboard<br/>/dashboard]
        AD[Admin panel<br/>/admin]
    end

    subgraph API["apps/api · Express + TypeScript"]
        direction TB
        RT[Routes] --> MW[Middleware<br/>auth · permissions · plan gates · rate limits]
        MW --> CT[Controllers]
        CT --> SV[Services<br/>business rules]
        SV --> MD[Sequelize models]
    end

    SH[[packages/shared<br/>types · plans · permissions]]
    PG[(PostgreSQL)]
    ST[(Local disk or<br/>Cloudflare R2)]
    EM[Resend email]
    SN[Sentry]

    T --> SF
    A --> DB
    P --> AD
    MK & SF & DB & AD -- REST / JSON --> RT
    SH -.-> WEB
    SH -.-> API
    MD --> PG
    SV --> ST
    SV --> EM
    API -. errors .-> SN
```

- **Layered API:** routes → middleware → controllers → services → models. Business rules live only in services.
- **Shared contract:** types, plan definitions and the permission model live in `packages/shared`, so the UI and the API cannot drift apart.
- **One codebase, four products:** the marketing site, the agency dashboard, per-agency storefronts and the platform admin are all served by one Next.js app.

### Multi-tenancy

<img src="docs/assets/tenant-isolation.svg" alt="Three agencies share one database; each request is scoped to its own acenta_id and a cross-tenant request returns 404" width="100%" />

### Data model

<details>
<summary><b>Show the core entity relationships</b> (36 models in total)</summary>
<br/>

```mermaid
erDiagram
    AGENCY ||--o{ USER : "has staff"
    AGENCY ||--|| SUBSCRIPTION : "subscribes"
    PACKAGE ||--o{ SUBSCRIPTION : "is plan of"
    AGENCY ||--o{ TOUR : "offers"
    TOUR_CATEGORY ||--o{ TOUR : "groups"
    TOUR ||--o{ TOUR_DEPARTURE : "runs on"
    TOUR_DEPARTURE ||--o{ BOOKING : "fills"
    AGENCY ||--o{ CUSTOMER : "serves"
    CUSTOMER ||--o{ BOOKING : "makes"
    BOOKING ||--o{ BOOKING_PAYMENT : "is paid by"
    BOOKING ||--o{ BOOKING_STATUS_HISTORY : "is audited by"
    AGENCY ||--o{ CAMPAIGN : "runs"
    CAMPAIGN ||--o{ DISCOUNT_CODE : "issues"
    DISCOUNT_CODE ||--o{ DISCOUNT_USAGE : "is redeemed in"
    BOOKING ||--o| DISCOUNT_USAGE : "applies"
    CUSTOMER ||--o{ TOUR_REVIEW : "writes"
    TOUR ||--o{ TOUR_REVIEW : "receives"
    CUSTOMER ||--o{ CUSTOMER_ACTIVITY : "timeline"
    CUSTOMER ||--o{ CUSTOMER_TASK : "follow-ups"
    AGENCY ||--|| WEBSITE_SETTINGS : "is themed by"
    AGENCY ||--o{ WEBSITE_SECTION : "builds home page from"
    AGENCY ||--o{ BLOG_POST : "publishes"

    BOOKING {
        uuid id PK
        uuid acenta_id FK
        string reference "TRV-XXXXXXXX"
        enum status
        int participant_count
        decimal total_price
        decimal discount_amount
        string idempotency_key
    }
```

</details>

## 🔐 Security by design

<img src="docs/assets/security-layers.svg" alt="Seven layers: headers and CORS, rate limits, JWT, live account check, permissions, plan gates, tenant-scoped services" width="100%" />

| Area | What was done |
| --- | --- |
| **Tenant isolation** | Every agency-owned row carries `acenta_id`, and every query is scoped by it. A dedicated test suite attempts cross-tenant reads and writes. |
| **Live authorization** | JWTs carry identity only. Role, permissions, agency suspension and the user's active flag are re-read on every request, so revoked access takes effect immediately. |
| **Session revocation** | A per-user `tokenVersion` is signed into each token. Changing or resetting a password signs out every existing session. |
| **One-time tokens** | Reset and verification tokens are 256-bit random values, stored only as SHA-256 hashes, single-use, and spent atomically. |
| **Safe uploads** | Images are verified by magic-byte signature, not by MIME type or file name. SVG is rejected, names are server-generated, and each agency has a storage quota. |
| **Concurrency** | Seat capacity and discount usage are protected by `SELECT … FOR UPDATE` row locks. Booking requests are idempotent. |
| **Money** | Prices and discounts are computed in integer minor units (kuruş), so percentages never drift. |
| **Abuse protection** | Separate rate limits for login, sign-up, password reset, booking, reviews, offer codes, analytics and uploads. `helmet` headers and strict CORS. |
| **Fail-safe config** | In production the API refuses to start with a weak `JWT_SECRET` or a half-configured storage or email provider. Demo seeders refuse to run. |
| **Data integrity** | 55 forward-only migrations, never `sync()`. Analytics events are de-duplicated by a unique index. Only the server can record a successful booking. |
| **Privacy** | User text is sanitised with `sanitize-html`. Reviewer names are shortened ("Ayşe Y."). Platform admins can be created only from a trusted shell. |

See [SECURITY.md](SECURITY.md) for the security policy.

## 🧰 Tech stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Recharts, Lucide icons, react-markdown |
| **Backend** | Node.js, Express 4, TypeScript, Sequelize 6, JSON Web Tokens, bcrypt, Multer, Helmet, express-rate-limit |
| **Database** | PostgreSQL, with Sequelize CLI migrations and seeders |
| **Storage** | Local disk or Cloudflare R2 (S3-compatible API), with a repeatable migration script between them |
| **Email & monitoring** | Resend (transactional email), Sentry (error reporting) |
| **Quality** | Vitest + Supertest, ESLint, strict TypeScript, GitHub Actions CI |
| **Monorepo** | npm workspaces: `apps/web`, `apps/api`, `packages/shared` |

<details>
<summary><b>API modules</b> (223 endpoints across 21 route modules)</summary>
<br/>

| Module | Endpoints | Purpose |
| --- | ---: | --- |
| `/api/admin` | 49 | Platform admin: agencies, plans, subscriptions, offers, demo sites, blog, audit log |
| `/api/public` | 36 | Storefront API: agency site, tours, departures, bookings, customer accounts, reviews |
| `/api/website` | 23 | Website Studio: settings, sections, navigation, page meta, media |
| `/api/blog` | 18 | Agency blog posts, categories and tags |
| `/api/tours` | 14 | Tours, departures and itineraries |
| `/api/auth` | 10 | Registration, login, password reset, email verification, profile |
| `/api/customers` | 10 | CRM: customers, notes and activities |
| `/api/reports` | 10 | Sales, customer, campaign and funnel reports, CSV export |
| `/api/campaigns` | 9 | Campaigns and discount codes |
| `/api/onboarding` | 7 | Guided set-up wizard |
| `/api/bookings` | 6 | Booking list, detail, status transitions and payments |
| `/api/customer-tasks` | 6 | Follow-up tasks |
| `/api/team` | 5 | Staff users and permissions |
| `/api/billing` | 4 | Plan, usage and offer codes |
| `/api/tour-categories` | 4 | Tour categories |
| `/api/agencies` | 3 | Agency profile |
| `/api/notifications` | 3 | In-app notifications |
| `/api/reviews` | 2 | Review moderation and replies |
| `/api/uploads` | 2 | Image uploads |
| `/api/domains` | 1 | Domain availability search |
| `/api/health` | 1 | Health check |

All responses share one shape: `{ "success": true, "data": … }` or `{ "success": false, "message": "…" }`.

</details>

## 🚀 Quick start

**Prerequisites:** Node.js 20+, npm 10+ and PostgreSQL 14+ (local or Docker).

```bash
# 1. Install
git clone https://github.com/efegullkan/turventa.git
cd turventa
npm install

# 2. Start PostgreSQL
docker run --name turventa-postgres \
  -e POSTGRES_USER=turventa -e POSTGRES_PASSWORD=turventa -e POSTGRES_DB=turventa_dev \
  -p 5432:5432 -d postgres:16

# 3. Configure (the defaults work locally)
cp .env.example .env

# 4. Schema and demo data
npm run migrate
npm run seed

# 5. Run web + API
npm run dev
```

| What | Where |
| --- | --- |
| Marketing site, dashboard and storefronts | http://localhost:3000 |
| Dashboard with sample data (nothing is saved) | http://localhost:3000/dashboard-demo |
| API (health check at `/api/health`) | http://localhost:4000/api |
| Local demo login | `demo@turventa.com` / `demo1234` |

> The demo login exists only in your local database. The seeders refuse to run with `NODE_ENV=production`.
> To create a platform admin (deliberately not possible over HTTP):
> `npm run create-admin --workspace=apps/api -- --email=you@example.com --password='<strong-password>' --name="Your Name"`

## 🧪 Testing

**397 integration tests in 36 suites** run against a real PostgreSQL database through Supertest.

```bash
npm run migrate && npm test   # API test suite
npm run typecheck             # web + api
npm run lint
```

<details>
<summary><b>Test suites</b></summary>
<br/>

| Suite | Tests | Suite | Tests | Suite | Tests |
| --- | ---: | --- | ---: | --- | ---: |
| booking-management | 26 | discounts | 24 | departures | 22 |
| account-security | 21 | plan-features | 20 | public-bookings | 20 |
| customer-portal | 19 | reports | 19 | crm | 17 |
| admin | 16 | blog | 13 | analytics | 12 |
| team | 12 | website-studio | 12 | onboarding | 11 |
| storage-quota | 10 | billing | 9 | image-signature | 9 |
| offers | 9 | tour-reviews | 9 | domain-search | 8 |
| file-storage | 8 | slugify | 8 | tour-categories | 8 |
| notifications | 7 | read-only | 7 | demo-sites | 6 |
| tenant-isolation | 6 | uploads | 6 | public-blog | 5 |
| admin-blog | 4 | legacy-tour-redirect | 4 | registration-plan | 4 |
| scheduled-jobs | 4 | public-packages | 1 | rate-limit | 1 |

</details>

GitHub Actions runs type checks, linting and the full suite against PostgreSQL 16 on every push ([`ci.yml`](.github/workflows/ci.yml)).

## ⚙️ Configuration

Every setting is an environment variable. [`.env.example`](.env.example) lists them all with comments.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Token signing secret, 32+ random characters in production |
| `CORS_ORIGIN`, `WEB_URL` | The web app's public origin, for CORS and email links |
| `TRUST_PROXY` | Number of proxies in front of the API, so rate limits see real IPs |
| `MAIL_PROVIDER`, `RESEND_API_KEY`, `MAIL_FROM` | `console` (development) or `resend` (real email) |
| `STORAGE_DRIVER`, `R2_*` | `local` disk or a Cloudflare `r2` bucket |
| `SENTRY_DSN` | Optional error reporting |
| `NEXT_PUBLIC_API_URL` | API base URL used by the web app |

> 🔒 `.env` is git-ignored. Only `.env.example`, with placeholder values, belongs in the repository.

<details>
<summary><b>Deployment checklist</b></summary>
<br/>

- [ ] `NODE_ENV=production` and a strong, unique `JWT_SECRET`
- [ ] `WEB_URL` and `CORS_ORIGIN` set to the real domain
- [ ] `TRUST_PROXY=1` behind a load balancer or reverse proxy
- [ ] Email configured (`MAIL_PROVIDER=resend`, `RESEND_API_KEY`, `MAIL_FROM`)
- [ ] Cloudflare R2 storage for multi-instance deployments (`npm run storage:migrate -- --apply` moves existing files)
- [ ] `npm run migrate` on every deploy
- [ ] Optional: `SENTRY_DSN`

</details>

<details>
<summary><b>Project structure</b></summary>
<br/>

```
turventa/
├── apps/
│   ├── api/                      Express REST API
│   │   └── src/
│   │       ├── config/           env validation, database, monitoring
│   │       ├── database/         55 migrations, demo seeders
│   │       ├── middleware/       auth, permissions, plan features, rate limits, uploads
│   │       ├── routes/           21 route modules under /api
│   │       ├── controllers/      HTTP layer: parse, validate, respond
│   │       ├── services/         business rules: bookings, billing, CRM, website…
│   │       ├── models/           36 Sequelize models
│   │       ├── utils/            money, slugs, serializers, image signatures…
│   │       └── __tests__/        397 integration tests
│   └── web/                      Next.js 15 app
│       ├── app/                  marketing, /dashboard, /admin, /agency/[slug]
│       ├── components/           UI kit, dashboard, marketing, blog, billing…
│       └── lib/                  API clients, auth contexts, theming, demo data
├── packages/shared/              types, plans, permissions (web + api)
├── docs/assets/                  README visuals
└── .github/workflows/ci.yml      CI pipeline
```

</details>

## 🗺️ Roadmap

- [x] Multi-tenant core, auth, roles and permissions
- [x] Tours, departures, bookings, payments and CRM
- [x] Website Studio, storefronts, blog and customer portal
- [x] Plans, feature gates, offers and the platform admin
- [ ] Online card payments (payments are recorded manually today)
- [ ] E-invoicing
- [ ] Sales-channel management for partner agencies and other channels (screen already stubbed)

## 👋 About the author

Designed and built end to end by **[@efegullkan](https://github.com/efegullkan)**: product, UI/UX, frontend, backend, database and deployment.

> 💼 **Open to freelance and contract work.** Need a SaaS product, a booking platform, an admin dashboard or a production-ready web app? Get in touch through my [GitHub profile](https://github.com/efegullkan).

<div align="center">
<sub>© 2026 <a href="https://github.com/efegullkan">@efegullkan</a>. All rights reserved. Published for portfolio and evaluation purposes. See <a href="LICENSE">LICENSE</a>.</sub>
</div>
