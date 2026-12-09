<div align="center">

<img src="docs/assets/banner.svg" alt="Turventa — the operating system for modern travel agencies" width="100%" />

<br />

**A production-grade, multi-tenant B2B SaaS that gives every travel agency its own booking engine, CRM, marketing tools and branded website.**

[![CI](https://github.com/efegullkan/turventa/actions/workflows/ci.yml/badge.svg)](https://github.com/efegullkan/turventa/actions/workflows/ci.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-%E2%89%A520-5FA04E?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?logo=tailwindcss&logoColor=white)
![Vitest](https://img.shields.io/badge/Tested_with-Vitest-6E9F18?logo=vitest&logoColor=white)

**English** · [Türkçe](README.tr.md)

</div>

---

## Table of contents

- [Overview](#overview)
- [Features](#features)
- [Architecture](#architecture)
- [Engineering highlights](#engineering-highlights)
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [Testing](#testing)
- [Configuration](#configuration)
- [Deployment checklist](#deployment-checklist)
- [Project structure](#project-structure)
- [About the author](#about-the-author)

## Overview

**Turventa** is an all-in-one platform for professional travel agencies. An agency signs up, picks a plan, and immediately gets:

- a **dashboard** to run tours, departures, bookings, customers, campaigns and a team,
- a **public storefront** (`/agency/<slug>`) with its own branding, pages, blog and online booking,
- a **customer portal** where travellers sign in, follow their bookings, save favourites and leave reviews.

On top of that sits a **platform admin panel** to manage agencies, subscription plans, offers and sales demos.

Everything is built as one **multi-tenant** system: one codebase and one database, with strict data isolation between agencies. The product UI is in Turkish (its launch market). The code, comments and documentation are in English.

<img src="docs/assets/stats.svg" alt="~70k lines of TypeScript · 397 automated API tests · 55 migrations · 36 data models · 82 pages · 21 REST API modules" width="100%" />

## Features

<table>
<tr>
<td width="50%" valign="top">

### 🧭 Agency dashboard
- **Tours & departures.** Rich tour editor with day-by-day itinerary builder, media gallery, categories, and dated departures with seat capacity.
- **Bookings.** Manual and online bookings, a strict status lifecycle, partial payments, status history and an idempotent cancel flow.
- **CRM.** Customer profiles, activity timeline, notes, follow-up tasks and booking history.
- **Campaigns & discount codes.** Percentage or fixed discounts with date windows, usage caps and tour targeting.
- **Reports & analytics.** Sales, customer and campaign reports, CSV export, and a visitor → booking conversion funnel.
- **Team & permissions.** Invite staff and grant per-module *view* or *manage* rights.
- **Reviews.** Moderate customer reviews and post public replies.
- **Plan & billing.** Usage meters, plan limits, feature gates, offer codes and upgrade nudges.

</td>
<td width="50%" valign="top">

### 🌐 Website Studio & storefront
- **Branded site for every agency.** Logo, colours, curated font pairs and layout "directions".
- **Section-based home page builder.** Reorderable sections, navigation editor, and per-page SEO meta.
- **Online booking.** Departure picker, live capacity check, discount codes, and a booking-reference lookup page.
- **Blog.** Markdown editor with categories, tags and share buttons.
- **Domain search.** Live `.com / .org / .net` availability via public registry RDAP.
- **Legal pages.** Privacy, KVKK and cookie consent ready out of the box.

### 👤 Customer portal
- Sign up / sign in per agency, "My account", favourite tours, booking tracking and tour reviews.

### 🛠 Platform admin
- Agencies (status, storage quota, custom offers), subscription plans and prices, subscriptions, offer codes, prospect demo sites, the platform blog and a full **audit log**.

</td>
</tr>
</table>

## Architecture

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

The request flow is always **routes → middleware → controllers → services → models**. Business rules live in services, never in route handlers or React components. Types, plan definitions and the permission model live in `packages/shared`, so the API and the UI can never disagree about them.

### Booking lifecycle

All status changes go through a single transition table, so the dashboard, the API and the tests share one source of truth:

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

## Engineering highlights

Some of the decisions that make this production-grade rather than a demo:

| Area | What was done |
| --- | --- |
| **Tenant isolation** | Every agency-owned row carries `acenta_id`, and every query is scoped by it. A dedicated test suite tries to read and modify another agency's data through every module. |
| **Live authorization** | JWTs carry identity only. Role, permissions, the agency's suspension state and the user's active flag are re-read on every request, so revoking access takes effect immediately. |
| **Session revocation** | A per-user `tokenVersion` is signed into the token. Changing or resetting a password signs out every existing session. |
| **One-time tokens** | Password-reset and email-verification tokens are 256-bit random values, stored only as SHA-256 hashes, single-use, and spent atomically so two parallel requests cannot both succeed. |
| **Safe uploads** | Images are checked by magic-byte signature, not by the client's MIME type or file name. SVG is rejected. Files get server-generated names, and each agency has a storage quota. |
| **Concurrency** | Seat capacity and discount-code usage are protected with `SELECT … FOR UPDATE` row locks, so two people cannot book the last seat or use the last redemption at the same time. |
| **Money** | All amounts are computed in integer minor units (kuruş), so percentage discounts never drift. |
| **Abuse protection** | Separate rate limits for login, registration, password reset, public booking, reviews, offer codes, analytics and uploads. `helmet` security headers. Strict CORS. |
| **Data integrity** | 55 forward-only migrations. `sequelize.sync()` is never used. Analytics events are de-duplicated by a unique index, and only the server can record a successful booking. |
| **Fail-safe config** | In production the API refuses to start with a weak or placeholder `JWT_SECRET`, or with a half-configured storage or email provider. |
| **Plans & read-only mode** | Features are gated per plan on the server. When a subscription lapses the account becomes read-only instead of losing data. An hourly job keeps subscription states accurate. |
| **Content safety** | User-written text is sanitised with `sanitize-html`, and reviewer names are shortened ("Ayşe Y.") for privacy. |

## Tech stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Recharts, Lucide icons, react-markdown |
| **Backend** | Node.js, Express 4, TypeScript, Sequelize 6, JSON Web Tokens, bcrypt, Multer, Helmet, express-rate-limit |
| **Database** | PostgreSQL, with Sequelize CLI migrations and seeders |
| **Storage** | Local disk or Cloudflare R2 (S3-compatible API), with a repeatable migration script between them |
| **Email & monitoring** | Resend (transactional email), Sentry (error reporting) |
| **Quality** | Vitest + Supertest (397 API tests), ESLint, strict TypeScript, GitHub Actions CI |
| **Monorepo** | npm workspaces: `apps/web`, `apps/api`, `packages/shared` |

## Getting started

### Prerequisites

- Node.js **20+** and npm **10+**
- PostgreSQL **14+** (local install or Docker)

### 1. Install

```bash
git clone https://github.com/efegullkan/turventa.git
cd turventa
npm install
```

### 2. Start PostgreSQL

```bash
docker run --name turventa-postgres \
  -e POSTGRES_USER=turventa -e POSTGRES_PASSWORD=turventa -e POSTGRES_DB=turventa_dev \
  -p 5432:5432 -d postgres:16
```

### 3. Configure the environment

```bash
cp .env.example .env
```

The defaults work for local development. For anything beyond your own machine, set a long random `JWT_SECRET` (for example `openssl rand -hex 32`). One `.env` file at the repository root is read by both apps.

### 4. Create the schema and demo data

```bash
npm run migrate
npm run seed
```

The seed creates a demo agency with tours, customers and bookings. You can sign in at `/login` with:

| Email | Password |
| --- | --- |
| `demo@turventa.com` | `demo1234` |

> These credentials exist only in your local database. The seeders refuse to run when `NODE_ENV=production`.

To create a platform admin account (there is deliberately no HTTP endpoint for this):

```bash
npm run create-admin --workspace=apps/api -- --email=you@example.com --password='<strong-password>' --name="Your Name"
```

### 5. Run

```bash
npm run dev
```

| App | URL |
| --- | --- |
| Web (marketing, dashboard, storefronts) | http://localhost:3000 |
| Dashboard with sample data, nothing saved | http://localhost:3000/dashboard-demo |
| API | http://localhost:4000/api (health check: `/api/health`) |

## Testing

The API has **397 integration tests across 36 suites**. They run against a real PostgreSQL database through Supertest and cover tenant isolation, auth and account security, bookings and capacity, discounts, plans and feature gates, uploads, rate limits, the website studio, the blog, reports and scheduled jobs.

```bash
npm run migrate   # the tests need an up-to-date schema
npm test
npm run typecheck
npm run lint
```

GitHub Actions runs the type checks, linting and the full test suite against PostgreSQL 16 on every push and pull request (see [`.github/workflows/ci.yml`](.github/workflows/ci.yml)).

## Configuration

All settings are environment variables. [`.env.example`](.env.example) lists them all with comments. The most important ones:

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Token signing secret. Must be 32+ random characters in production. |
| `CORS_ORIGIN`, `WEB_URL` | The web app's public origin, used for CORS and for links in emails |
| `TRUST_PROXY` | Number of reverse proxies in front of the API, so rate limits see real client IPs |
| `MAIL_PROVIDER`, `RESEND_API_KEY`, `MAIL_FROM` | `console` (development) or `resend` (real email) |
| `STORAGE_DRIVER`, `R2_*` | `local` disk or a Cloudflare `r2` bucket |
| `SENTRY_DSN` | Optional error reporting |
| `NEXT_PUBLIC_API_URL` | API base URL used by the web app |
| `NEXT_PUBLIC_LEGAL_*` | Company details shown on the legal pages |

> 🔒 **Never commit `.env`.** It is git-ignored, and only `.env.example` (with placeholder values) belongs in the repository. See [SECURITY.md](SECURITY.md).

## Deployment checklist

- [ ] `NODE_ENV=production` and a strong, unique `JWT_SECRET`
- [ ] `WEB_URL` and `CORS_ORIGIN` set to the real domain
- [ ] `TRUST_PROXY=1` when running behind a load balancer or reverse proxy
- [ ] Email configured (`MAIL_PROVIDER=resend`, `RESEND_API_KEY`, `MAIL_FROM`)
- [ ] File storage on R2 for multi-instance deployments (`npm run storage:migrate -- --apply` moves existing files)
- [ ] `npm run migrate` as part of every deploy
- [ ] Optional: `SENTRY_DSN` for error monitoring

## Project structure

```
turventa/
├── apps/
│   ├── api/                      Express REST API
│   │   └── src/
│   │       ├── config/           env validation, database, monitoring
│   │       ├── database/         migrations (55) and demo seeders
│   │       ├── middleware/       auth, permissions, plan features, rate limits, uploads
│   │       ├── routes/           21 route modules mounted under /api
│   │       ├── controllers/      HTTP layer: parse, validate, respond
│   │       ├── services/         business rules: bookings, billing, CRM, website...
│   │       ├── models/           36 Sequelize models
│   │       ├── utils/            money, slugs, serializers, image signatures...
│   │       └── __tests__/        397 integration tests
│   └── web/                      Next.js 15 app
│       ├── app/                  marketing, /dashboard, /admin, /agency/[slug] storefronts
│       ├── components/           UI kit, dashboard, marketing, blog, billing...
│       └── lib/                  API clients, auth contexts, theming, demo data
├── packages/
│   └── shared/                   types, plans, permissions shared by web and api
├── docs/assets/                  README visuals
└── .github/workflows/ci.yml      CI pipeline
```

## About the author

Built by **[@efegullkan](https://github.com/efegullkan)**, a full-stack TypeScript developer covering product design, frontend, backend, database and deployment.

💼 **Open to freelance and contract work.** If you need a SaaS product, a booking platform, an admin dashboard or a production-ready web app, get in touch through my [GitHub profile](https://github.com/efegullkan).

## License

© 2026 [@efegullkan](https://github.com/efegullkan). All rights reserved. The source is published for portfolio and evaluation purposes. See [LICENSE](LICENSE).
