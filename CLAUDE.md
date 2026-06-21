# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

> **IMPORTANT — Next.js version note**: This project uses the latest Next.js (App Router). APIs, conventions, and file structure may differ from training data. Read `node_modules/next/dist/docs/` when in doubt. Heed deprecation notices.

---

## Version History

| Version | Date | Summary |
|---------|------|---------|
| **v2.1.0** | 2026-06-21 | Website lead capture: public API endpoint, API key management, Integrations settings page |
| v2.0.0 | 2026-06-21 | Multi-tenant SaaS: Organizations, Registration, Plans & Subscriptions, Super Admin panel |
| v1.6.0 | 2026-06-21 | Full mobile-responsive design (sidebar drawer, card lists, responsive grids) |
| v1.5.0 | 2026-06-20 | Team management & role-based access control (ADMIN/MANAGER/SALES) |
| v1.4.0 | 2026-06-20 | Follow-ups per lead + follow-up dashboard + email reminder cron |
| v1.3.0 | 2026-06-20 | Email provider config (multi-provider) + notification settings |
| v1.2.0 | 2026-06-20 | Settings: Sources, Statuses, Products, Labels, Scoring system |
| v1.1.0 | 2026-06-20 | Leads CRUD, bulk upload, export, lead detail + history, lead groups |
| v1.0.0 | 2026-06-20 | Project bootstrap: Next.js 16, MySQL, Prisma 5, NextAuth, Tailwind v4 |

> **Current version: v2.1.0**

---

## Project Overview

**LeadSM** — A multi-tenant SaaS Lead Management System built with Next.js (App Router) and MySQL. Each organization registers and gets their own isolated workspace. A super admin manages all organizations and subscription plans.

## Tech Stack

- **Framework**: Next.js 14+ (App Router, TypeScript)
- **Database**: MySQL via Prisma ORM
- **Auth**: NextAuth.js (role-based: ADMIN / MANAGER / SALES — extensible enum)
- **UI**: Tailwind CSS + shadcn/ui components
- **File Upload**: react-dropzone (bulk CSV upload)
- **Email**: Nodemailer (multi-provider: Gmail, Hostinger, SMTP)
- **Validation**: Zod (shared between client + server)

## Commands

```bash
# Dev server
npm run dev

# Build & lint
npm run build
npm run lint

# Prisma
npx prisma generate          # Regenerate client after schema changes — MUST restart dev server after
npx prisma db push           # Push schema changes to DB without migrations (dev only)
npx prisma migrate dev       # Apply migrations in development
npx prisma migrate deploy    # Apply migrations in production
npx prisma studio            # GUI for DB inspection
```

> **CRITICAL**: After any `prisma generate` or `prisma db push`, you MUST restart the Next.js dev server (`npm run dev`). Hot reload does NOT pick up a new Prisma client — the old module stays cached and `prisma.newModel` will be `undefined`, causing "Cannot read properties of undefined" at runtime.

## Architecture

### Role Permission Matrix

| Action | ADMIN | MANAGER | SALES |
|--------|-------|---------|-------|
| Manage team (add/edit/deactivate) | ✅ | ❌ | ❌ |
| All settings (sources, statuses…) | ✅ | ❌ | ❌ |
| Email config | ✅ | ❌ | ❌ |
| Manage API keys (integrations) | ✅ | ❌ | ❌ |
| View all leads | ✅ | ✅ | own only |
| Assign leads to any user | ✅ | ✅ | ❌ |
| Delete leads | ✅ | ✅ | ❌ |
| Update lead details | ✅ | ✅ | ✅ |
| Log interactions / follow-ups | ✅ | ✅ | ✅ |
| View groups | ✅ | ✅ | ✅ |

Role checks are enforced in every API route (server-side). `session.user.role` is in the JWT.

### Super Admin vs Org Admin

- **Super admin** (`isSuperAdmin: true`, `organizationId: null`): manages organizations, plans, and all users via `/super-admin`. Has no org-scoped data — cannot use Settings, Integrations, Leads, etc.
- **Org ADMIN** (`role: "ADMIN"`, `organizationId: <id>`): manages their org's team, settings, API keys, leads.
- A user can be both `isSuperAdmin: true` AND belong to an org (by having a non-null `organizationId`). In that case they can access both panels.

### First-Login & Password Reset Flow

1. Admin creates user → `mustResetPassword: true`, random temp password set.
2. Admin can optionally send a "Set Password" email (password reset token link).
3. On login, if `mustResetPassword` is true → redirect to `/change-password`.
4. Forgot password: user submits email → `PasswordResetToken` created → email sent with link.
5. Reset link: `/reset-password?token=xxx` → validates token (1h TTL), sets new password.

### Directory Structure

```
/app                          # Next.js App Router pages
  /api                        # API route handlers
    /leads/                   # Lead CRUD, bulk upload, export
    /groups/                  # Lead groups
    /followups/               # Follow-up CRUD
    /settings/                # Sources, statuses, labels, scoring, email config
      /api-keys/              # API key CRUD (Admin only)
      /subscription/          # Org subscription info
    /team/                    # Team CRUD (Admin), password reset trigger
    /auth/                    # forgot-password, reset-password, change-password
    /public/leads/            # CORS-enabled public lead capture endpoint (no auth, API key only)
    /super-admin/             # Super admin APIs (orgs, plans, users, stats)
    /cron/reminders/          # Follow-up email reminder cron
  /(auth)/                    # Public auth pages (no sidebar)
    /login/
    /register/                # New org self-registration
    /forgot-password/
    /reset-password/
    /change-password/         # First-login forced reset
  /(dashboard)/               # Authenticated layout (org users)
    /dashboard/               # Follow-up overview
    /leads/                   # Leads list with pagination
      /[id]/                  # Lead detail + history timeline
      /groups/                # Group management
    /settings/
      /team/                  # Team management (Admin only)
      /leads/                 # Sources, Status, Products, Labels, Scoring
      /notifications/         # Email notification config
      /email/                 # Email provider configuration (Admin only)
      /subscription/          # Org plan & usage (Admin only)
      /integrations/          # API keys + code snippets for website lead capture (Admin only)
  /(super-admin)/             # Super admin layout (isSuperAdmin only)
    /super-admin/             # Dashboard, organizations, users, plans

/components                   # Reusable UI components
/lib
  /db.ts                      # Prisma client singleton
  /auth.ts                    # NextAuth config
  /email.ts                   # Nodemailer multi-provider abstraction
  /validations/               # Zod schemas (shared client+server)
/prisma
  /schema.prisma              # Database schema (source of truth)
  /migrations/                # Auto-generated migration files
```

### Key Architectural Decisions

**API Routes follow REST**: All data operations go through `/app/api/` route handlers. Client components call these via fetch — no direct DB access from client components.

**Multi-tenant isolation**: Every DB query in org-scoped routes filters by `organizationId` taken from `session.user.organizationId` (never from the request body). This prevents cross-org data leakage.

**Prisma as the ORM**: All DB queries live in `/lib/` helper files or directly in API routes. The schema in `/prisma/schema.prisma` is the single source of truth.

**Defensive fetch pattern**: All client-side `fetch` calls use `.then(r => r.ok ? r.json() : null)` + `Array.isArray()` guards. Never call `.json()` unconditionally — a non-200 response may have an empty body or an error object, causing `SyntaxError` or `items.map is not a function`.

**Prisma `_count` unreliability**: Avoid `include: { _count: { select: { ... } } }` for counts that are returned to the client — the `_count` field doesn't always serialize reliably. Instead use explicit `prisma.model.count({ where: ... })` calls and merge the result manually.

**Website Lead Capture**: `POST /api/public/leads` accepts JSON or form-encoded bodies from any origin (CORS `*`). Authenticated by `x-api-key` header (or `?apiKey=` param) matching an `ApiKey` record. ~40 field-name aliases (name, first_name, email, mobile, company…) are normalized to Lead fields. Unmapped fields go to `Lead.metadata` (JSON). Super-admin has no org so cannot use this endpoint.

**Lead History**: Every mutation to a lead record writes an entry to a `LeadHistory` table (field changed, old value, new value, actor, timestamp). The lead detail page renders this as a timeline.

**Bulk Upload**: CSV files are parsed server-side in the `/api/leads/bulk` route. Rows are validated with Zod then batch-inserted via Prisma `createMany`. Errors per row are returned to the client.

**Email multi-provider**: The `EmailConfig` table stores provider credentials (encrypted). `/lib/email.ts` reads the active provider config and builds the Nodemailer transporter at send time. Admin sets the active provider; all team notifications route through it.

**Scoring System**: Lead score is recalculated on each interaction (call logged, email sent, note added, status changed). Score rules are stored in the `ScoringRule` table (configurable by admin).

**Plan currency**: The `Plan` model has a `currency String @default("USD")` field. The UI uses a `CURRENCIES` array (USD, INR, EUR, GBP, AUD, CAD, SGD, AED) and a `currencySymbol()` helper to display amounts correctly.

### Database Tables (core)

| Table | Purpose |
|---|---|
| `Organization` | Tenant — each org is isolated |
| `Plan` | Subscription plans (name, price, currency, limits) |
| `Subscription` | Links org → plan with status |
| `ApiKey` | Org-scoped keys for the public lead-capture endpoint |
| `Lead` | Core lead record (`metadata Json?` for unmapped web-capture fields) |
| `LeadHistory` | Immutable audit log of every change |
| `LeadSource` | Configurable source values (Google, Facebook…) |
| `LeadStatus` | Configurable status values |
| `LeadLabel` | Hot / Warm / Cold labels |
| `Product` | Products & services list |
| `LeadGroup` | Named groups of leads |
| `LeadGroupMember` | Many-to-many: leads ↔ groups |
| `ScoringRule` | Rules for scoring interactions |
| `EmailConfig` | Multi-provider email settings (admin) |
| `NotificationSetting` | Per-user email notification preferences |
| `FollowUp` | Scheduled follow-ups per lead with reminder config |
| `User` | Team members — role (ADMIN/MANAGER/SALES), isActive, mustResetPassword, isSuperAdmin |
| `PasswordResetToken` | Secure tokens for email-based password reset (TTL: 1 hour) |

## Follow-up Reminder Cron

`GET /api/cron/reminders` checks for due reminders and sends emails. Call it every 5 minutes via:

- **Vercel Cron** (`vercel.json`):
  ```json
  { "crons": [{ "path": "/api/cron/reminders", "schedule": "*/5 * * * *" }] }
  ```
- **External cron** (cURL):
  ```bash
  curl -H "x-cron-secret: $CRON_SECRET" https://your-domain.com/api/cron/reminders
  ```
- **Local dev**: call the URL manually in the browser, or use a tool like `node-cron` in a separate process.

Set `CRON_SECRET` in `.env` to secure the endpoint in production.

## Website Lead Capture — Quick Reference

**Endpoint**: `POST /api/public/leads`  
**Auth**: `x-api-key: lsm_<key>` header (or `?apiKey=` query param)  
**CORS**: open (`*`) — safe to call from any browser  
**Body**: JSON or `application/x-www-form-urlencoded`

Manage keys at `/settings/integrations` (ADMIN only). The integrations page also provides ready-to-paste JS snippet, HTML form, and cURL examples with the selected key pre-filled.

## Environment Variables

```
DATABASE_URL=mysql://user:password@localhost:3306/leadsm
NEXTAUTH_SECRET=your-secret-here
NEXTAUTH_URL=http://localhost:3000
```

Email provider credentials are stored in the DB (not env vars) to allow runtime admin configuration.

## Feature Status Tracking

See **FEATURES.md** for the complete feature list and completion status.
