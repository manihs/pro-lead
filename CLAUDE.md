# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

> **IMPORTANT — Next.js version note**: This project uses the latest Next.js (App Router). APIs, conventions, and file structure may differ from training data. Read `node_modules/next/dist/docs/` when in doubt. Heed deprecation notices.

## Project Overview

**LeadSM** — A full-featured Lead Management System built with Next.js (App Router) and MySQL. Designed for sales teams to capture, manage, and nurture leads from multiple sources (web forms, Facebook, Google Ads, manual entry).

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
npx prisma generate          # Regenerate client after schema changes
npx prisma migrate dev       # Apply migrations in development
npx prisma migrate deploy    # Apply migrations in production
npx prisma studio            # GUI for DB inspection
```

## Architecture

### Role Permission Matrix

| Action | ADMIN | MANAGER | SALES |
|--------|-------|---------|-------|
| Manage team (add/edit/deactivate) | ✅ | ❌ | ❌ |
| All settings (sources, statuses…) | ✅ | ❌ | ❌ |
| Email config | ✅ | ❌ | ❌ |
| View all leads | ✅ | ✅ | own only |
| Assign leads to any user | ✅ | ✅ | ❌ |
| Delete leads | ✅ | ✅ | ❌ |
| Update lead details | ✅ | ✅ | ✅ |
| Log interactions / follow-ups | ✅ | ✅ | ✅ |
| View groups | ✅ | ✅ | ✅ |

Role checks are enforced in every API route (server-side). `session.user.role` is in the JWT.

### First-Login & Password Reset Flow

1. Admin creates user → `mustResetPassword: true`, random temp password set.
2. Admin can optionally send a "Set Password" email (password reset token link).
3. On login, if `mustResetPassword` is true → redirect to `/change-password`.
4. Forgot password: user submits email → `PasswordResetToken` created → email sent with link.
5. Reset link: `/reset-password?token=xxx` → validates token (1h TTL), sets new password.

### Directory Structure

```
/app                        # Next.js App Router pages
  /api                      # API route handlers
    /leads/                 # Lead CRUD, bulk upload, export
    /groups/                # Lead groups
    /settings/              # Sources, statuses, labels, scoring, email config
    /team/                  # Team CRUD (Admin), password reset trigger
    /auth/                  # forgot-password, reset-password, change-password
  /(auth)/                  # Public auth pages (no sidebar)
    /login/
    /forgot-password/
    /reset-password/
    /change-password/       # First-login forced reset
  /(dashboard)/             # Authenticated layout
    /dashboard/             # Follow-up overview
    /leads/                 # Leads list with pagination
      /[id]/                # Lead detail + history timeline
      /groups/              # Group management
    /settings/
      /team/                # Team management (Admin only)
      /leads/               # Sources, Status, Products, Labels, Scoring
      /notifications/       # Email notification config
      /email/               # Email provider configuration (Admin only)

/components                 # Reusable UI components
/lib
  /db.ts                    # Prisma client singleton
  /auth.ts                  # NextAuth config
  /email.ts                 # Nodemailer multi-provider abstraction
  /validations/             # Zod schemas (shared client+server)
/prisma
  /schema.prisma            # Database schema (source of truth)
  /migrations/              # Auto-generated migration files
```

### Key Architectural Decisions

**API Routes follow REST**: All data operations go through `/app/api/` route handlers. Client components call these via fetch — no direct DB access from client components.

**Prisma as the ORM**: All DB queries live in `/lib/` helper files or directly in API routes. The schema in `/prisma/schema.prisma` is the single source of truth.

**Lead History**: Every mutation to a lead record writes an entry to a `LeadHistory` table (field changed, old value, new value, actor, timestamp). The lead detail page renders this as a timeline.

**Bulk Upload**: CSV files are parsed server-side in the `/api/leads/bulk` route. Rows are validated with Zod then batch-inserted via Prisma `createMany`. Errors per row are returned to the client.

**Email multi-provider**: The `EmailConfig` table stores provider credentials (encrypted). `/lib/email.ts` reads the active provider config and builds the Nodemailer transporter at send time. Admin sets the active provider; all team notifications route through it.

**Scoring System**: Lead score is recalculated on each interaction (call logged, email sent, note added, status changed). Score rules are stored in the `ScoringRule` table (configurable by admin).

### Database Tables (core)

| Table | Purpose |
|---|---|
| `Lead` | Core lead record |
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
| `User` | Team members — role (ADMIN/MANAGER/SALES), isActive, mustResetPassword |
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

## Feature Status Tracking

See **FEATURES.md** for the complete feature list and completion status.

## Environment Variables

```
DATABASE_URL=mysql://user:password@localhost:3306/leadsm
NEXTAUTH_SECRET=your-secret-here
NEXTAUTH_URL=http://localhost:3000
```

Email provider credentials are stored in the DB (not env vars) to allow runtime admin configuration.
