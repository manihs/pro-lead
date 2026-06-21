# LeadSM — Feature Specification & Progress Tracker

> Updated: 2026-06-20
> Stack: Next.js 16 (App Router, TypeScript) · MySQL · Prisma 5 · Tailwind CSS v4

---

## Legend
- [ ] Not started
- [~] In progress
- [x] Completed

---

## PHASE 1 — Project Bootstrap

- [x] **F-001** Initialize Next.js 16 project with TypeScript, Tailwind CSS, ESLint
- [x] **F-002** Core dependencies installed (Prisma 5, NextAuth 4, Zod, Nodemailer, react-dropzone, papaparse)
- [x] **F-003** Define Prisma schema (all core tables — see prisma/schema.prisma)
- [ ] **F-004** MySQL database connection + first migration (requires MySQL running locally)
- [x] **F-005** NextAuth.js setup (credentials provider, role: ADMIN / MEMBER, JWT strategy)
- [x] **F-006** Authenticated layout shell (sidebar navigation, header, user menu, session provider)

---

## PHASE 2 — Leads Core

### F-010 · Lead List Page (`/leads`)
- [x] Paginated table (server-side) — 25 / 50 / 100 rows per page
- [x] Columns: Name, Phone, Email, Source, Status, Label, Score, Assigned To, Created At
- [x] Search bar (name, phone, email, company)
- [x] Filter panel: Source, Status, Label (expandable)
- [x] Sort by any column (asc/desc)
- [x] Row selection (checkboxes) for bulk actions
- [x] Export selected or all leads
- [ ] Date range filter (planned)
- [ ] Bulk assign to group (planned)

### F-011 · Add Lead (`/leads/new`)
- [x] Form: First Name, Last Name, Email, Phone, Company, Website, Address, Source, Status, Label, Products, Assigned To, Notes
- [x] All dropdown values pulled from Settings tables (dynamic)
- [x] Client-side + server-side Zod validation
- [x] On success: redirect to Lead Detail page

### F-012 · Lead Detail Page (`/leads/[id]`)
- [x] Editable lead info card (full edit form in tab)
- [x] All changes write to `LeadHistory` with field-level diff
- [x] Timeline / Activity History tab — every change shown with actor + timestamp + old→new value
- [x] Interaction log — log notes, calls, emails, meetings (each updates score)
- [x] Score badge (color-coded: red/orange/green)
- [x] Lead header with contact links, status/label badges, products

### F-013 · Bulk Upload (`/leads/upload`)
- [x] Drag-and-drop CSV upload (react-dropzone)
- [x] Downloadable CSV template
- [x] Server-side parse, validate, and batch insert via Prisma `createMany`
- [x] Per-row error reporting returned to client
- [x] Success / partial-success / fail summary with counts

### F-014 · Export Leads
- [x] Export all leads as CSV with current filters applied
- [x] Export selected leads from list page
- [x] Fields included: all lead fields

---

## PHASE 3 — Lead Groups

### F-020 · Groups List (`/leads/groups`)
- [x] Card grid of all groups: name, description, lead count, date
- [x] Create group (name + description) — inline form
- [x] Delete group (with confirmation)

### F-021 · Group Detail (`/leads/groups/[id]`)
- [x] Table of leads inside the group
- [x] Remove leads from group
- [x] Export group as CSV
- [ ] Add leads to group via search modal (planned)

---

## PHASE 4 — Settings: Leads

### F-030 · Lead Sources (`/settings/leads/sources`)
- [x] CRUD table: Source name, description, active toggle
- [x] Default seeds: Google, Facebook, Campaign, Manual, Website, Referral

### F-031 · Lead Statuses (`/settings/leads/statuses`)
- [x] CRUD table: Status name, color picker, sort order, active toggle
- [x] Default seeds: New, Contacted, Not Contacted, Qualified, Lost

### F-032 · Products & Services (`/settings/leads/products`)
- [x] CRUD table: Name, description, active toggle

### F-033 · Lead Labels (`/settings/leads/labels`)
- [x] CRUD table: Label name, color, active toggle
- [x] Default seeds: Hot, Warm, Cold

### F-034 · Scoring System (`/settings/leads/scoring`)
- [x] List of scoring rules: Interaction type, Points awarded
- [x] Interaction types: NOTE, CALL, EMAIL, MEETING, FORM_SUBMISSION, STATUS_CHANGE
- [x] Admin can add/edit/delete rules and set point values
- [x] Score recalculates on every interaction log

---

## PHASE 5 — Settings: Notifications

### F-040 · Email Notifications for Leads (`/settings/notifications/leads`)
- [x] Toggle notifications: New lead assigned, Lead status changed, Lead score threshold reached
- [x] Per-user preference (team member controls own notifications)
- [x] Score threshold value configurable per user

---

## PHASE 6 — Settings: Email Configuration (Admin Only)

### F-050 · Email Provider Config (`/settings/email`)
- [x] List of configured email providers
- [x] Add provider: Google (App Password), Hostinger (SMTP), Generic SMTP, Other
- [x] Per-provider fields: host, port, user, password/token, from name, from address, SSL toggle
- [x] Set active provider (only one active at a time, deactivates others)
- [x] Send test email button (sends to logged-in admin's email)
- [x] Password stored in DB (Admin only — RBAC enforced in API)
- [ ] Credential encryption at rest (planned — currently plaintext in DB)

---

## PHASE 7 — Follow-ups & Dashboard

### F-070 · Follow-up Scheduling (Lead Detail → Follow-ups tab)
- [x] Schedule follow-up with date + time on any lead
- [x] Per follow-up note / purpose
- [x] Configurable reminder: at time, 15m, 30m, 1h, 2h, 6h, 1 day, 2 days before
- [x] Edit / reschedule follow-up (resets reminder sent flag)
- [x] Mark follow-up as completed (with timestamp)
- [x] Delete follow-up
- [x] Completed follow-ups shown in collapsible section
- [x] Follow-up create/complete logged in lead history timeline

### F-071 · Follow-up Dashboard (`/dashboard`)
- [x] Summary cards: Overdue / Due Today / Upcoming (7 days) with counts
- [x] Overdue follow-ups listed in red — with lead name, company, phone, email
- [x] Today's follow-ups section
- [x] Upcoming (next 7 days) section
- [x] One-click "mark complete" from dashboard
- [x] Refresh button to reload
- [x] Direct links to lead detail from each card

### F-072 · Email Reminder System (`/api/cron/reminders`)
- [x] Cron-friendly API endpoint: `GET /api/cron/reminders`
- [x] Checks follow-ups where `scheduledAt - reminderMinutesBefore ≤ now` and reminder not yet sent
- [x] Sends rich HTML email to assigned team member (or creator)
- [x] Marks `reminderSentAt` after sending — no duplicate reminders
- [x] Secured with `CRON_SECRET` env var header check
- [ ] Vercel Cron / external scheduler setup (see CLAUDE.md for instructions)

### F-073 · Sidebar Navigation
- [x] Dashboard as top-level flat link in sidebar
- [x] Follow-up actions appear in lead history timeline

---

## PHASE 9 — Team Management & Access Control

### F-090 · Schema & Auth Updates
- [x] Change `Role` enum: `ADMIN / MEMBER` → `ADMIN / MANAGER / SALES`
- [x] Add `isActive Boolean @default(true)` to User model
- [x] Add `mustResetPassword Boolean @default(false)` to User model
- [x] Add `PasswordResetToken` model (token, userId, expiresAt, usedAt)
- [x] Run migration: `npx prisma db push --accept-data-loss`
- [x] Update NextAuth: block inactive users, carry `mustResetPassword` in JWT
- [x] Add Next.js middleware for route-level role guards

### F-091 · Team Management UI (`/settings/team` — Admin only)
- [x] List all team members (name, email, role, active status, pending-setup badge)
- [x] Add new team member (name, email, role)
- [x] Generate temporary password + flag `mustResetPassword: true`
- [x] Optionally send "Set Password" email with reset link
- [x] Copy temp password button (shown when email not sent)
- [x] Edit team member (name, role) inline
- [x] Deactivate / reactivate team member (`isActive` toggle)
- [x] Delete team member
- [x] Team link visible in sidebar only for ADMIN role
- [x] Role permission legend on page

### F-092 · Password Reset Flow (public pages — no auth required)
- [x] Forgot Password page (`/forgot-password`) — submit email → send reset link
- [x] Reset Password page (`/reset-password?token=xxx`) — enter new password
- [x] `POST /api/auth/forgot-password` — create `PasswordResetToken`, send email
- [x] `POST /api/auth/reset-password` — validate token (1h TTL), hash + save new password
- [x] Link to forgot password from login page

### F-093 · First-Login Forced Password Change
- [x] Change Password page (`/change-password`) — shows for `mustResetPassword: true` users
- [x] `POST /api/auth/change-password` — validates current session, updates password, clears flag
- [x] Middleware redirects `mustResetPassword` users to `/change-password`
- [x] After reset: signs out → redirects to login (fresh JWT without flag)

### F-094 · Role-Based Access Control
- [x] ADMIN: full access — team, all settings, all leads
- [x] MANAGER: leads + groups; no team or email config settings
- [x] SALES: leads only; no settings, no upload
- [x] Sidebar hides items the current role cannot access
- [x] API routes enforce role on every request (server-side)
- [x] Role badge shown at bottom of sidebar

### F-095 · Seed Updates
- [x] Add example MANAGER user: `manager@leadsm.com / manager123`
- [x] Add example SALES user: `sales@leadsm.com / sales123`

---

## PHASE 8 — Future / Planned (Not in scope now)

### F-080 · Website Form Capture (Dynamic Forms)
- [ ] Admin creates embeddable HTML forms
- [ ] Form submissions POST to `/api/leads/capture` and auto-create leads
- [ ] Source set to "Website"

### F-081 · Facebook Lead Ads Integration
- [ ] OAuth connect Facebook Business account
- [ ] Webhook receiver for Lead Gen form submissions
- [ ] Auto-map Facebook fields → Lead fields

### F-082 · Google Ads Integration
- [ ] Capture leads from Google Ads lead form extensions via webhook/API

---

## Build Order (recommended sequence)

```
Phase 1 → Phase 2 (F-011 → F-010 → F-012 → F-013 → F-014) → Phase 3 → Phase 4 → Phase 5 → Phase 6
```

Start with Settings tables first (Phase 4) so dropdowns in the Add Lead form have real data.

---

## Completed Features Log

| Feature | Completed Date | Notes |
|---------|---------------|-------|
| F-001 Project Bootstrap | 2026-06-20 | Next.js 16, TypeScript, Tailwind v4, Prisma 5 |
| F-005 NextAuth setup | 2026-06-20 | JWT, credentials provider, role ADMIN/MEMBER |
| F-006 Layout shell | 2026-06-20 | Sidebar, header, session provider |
| F-010 Leads list | 2026-06-20 | Paginated, filterable, sortable, selectable |
| F-011 Add lead | 2026-06-20 | Full form with dynamic dropdowns |
| F-012 Lead detail | 2026-06-20 | Edit form, history timeline, interaction logger |
| F-013 Bulk upload | 2026-06-20 | CSV drag-drop, template download, row errors |
| F-014 Export leads | 2026-06-20 | CSV export, filtered or selected |
| F-020 Groups list | 2026-06-20 | Card grid, create, delete |
| F-021 Group detail | 2026-06-20 | Lead table, remove, export |
| F-030 Sources settings | 2026-06-20 | CRUD + seed data |
| F-031 Statuses settings | 2026-06-20 | CRUD + color + sort order |
| F-032 Products settings | 2026-06-20 | CRUD |
| F-033 Labels settings | 2026-06-20 | CRUD + color |
| F-034 Scoring system | 2026-06-20 | Rules CRUD, auto score on interaction |
| F-040 Notifications | 2026-06-20 | Per-user toggles + threshold |
| F-050 Email config | 2026-06-20 | Multi-provider, active toggle, test send |
| F-070 Follow-up scheduling | 2026-06-20 | Date/time, per-lead, reminder options, history log |
| F-071 Follow-up dashboard | 2026-06-20 | Overdue/today/upcoming, mark complete, lead links |
| F-072 Email reminder cron | 2026-06-20 | /api/cron/reminders — call every 5 min externally |
| F-073 Sidebar navigation | 2026-06-20 | Dashboard as top-level link |
| F-090 Schema & auth updates | 2026-06-20 | Role enum ADMIN/MANAGER/SALES, isActive, mustResetPassword, PasswordResetToken |
| F-091 Team management UI | 2026-06-20 | /settings/team — add/edit/deactivate/delete members, temp password, invite email |
| F-092 Password reset flow | 2026-06-20 | /forgot-password, /reset-password, 1h token TTL |
| F-093 First-login password change | 2026-06-20 | /change-password — forced on mustResetPassword, signs out after |
| F-094 Role-based access control | 2026-06-20 | Middleware + sidebar role guards for ADMIN/MANAGER/SALES |
| F-095 Seed example users | 2026-06-20 | manager@leadsm.com / sales@leadsm.com added |
