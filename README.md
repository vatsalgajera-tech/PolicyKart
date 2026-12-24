# PolicyKart — Insure with "Trust"!

**PolicyKart** is a web-based, agent-centric insurance sales and management platform built with **Next.js 16 (App Router)**, **React 19**, **Tailwind CSS v4**, and **PostgreSQL**. It moves the agent-customer relationship from phone calls, WhatsApp messages, and paper forms onto one unified digital system.

Unlike marketplaces where customers browse and buy alone, PolicyKart keeps the advisor in control: the agent adds customers, selects from policies automatically filtered for their eligibility, shares them as a personalized link (or sends them via email), and manages the sale through to policy issuance and claims. Insurance companies are added by the admin or self-onboard via `/company-register` for admin verification, while policy catalogues and categories are managed by the admin.

It covers the full insurance lifecycle—agent and company onboarding, policy catalogue management, eligibility-based policy filtering, personalized link sharing, proposal & DB document submission, payment, agent approval, customer password activation & email password reset, claims, agent earnings/commissions, and CSV/PDF reporting—across **Life, Vehicle, and Health** insurance.

---

## Table of Contents

- [Product Overview](#product-overview)
- [Revenue Model](#revenue-model)
- [Roles and Responsibilities](#roles-and-responsibilities)
- [Key Features](#key-features)
- [Tech Stack & Architecture](#tech-stack--architecture)
- [Database Schema](#database-schema)
- [Web Application Pages](#web-application-pages)
- [API Overview](#api-overview)
- [Getting Started](#getting-started)
- [Project Scripts](#project-scripts)

---

## Product Overview

PolicyKart is a web portal with **three connected parts**:

| Role | What they do on the platform |
| --- | --- |
| **Admin** | Adds/verifies insurance companies and policies, configures platform/tax/registration rates, verifies agents company by company, and monitors agents, customers, applications, payments, claims, and revenue. |
| **Agent** | Selects partner companies, adds customers and curates eligible policies, generates and emails personalized policy links, reviews applications (approve/query/reject) and claims, and tracks net commissions. |
| **Customer** | Reviews eligible policies through the link, submits proposal & KYC documents, pays online, activates/manages their account, and tracks applications, policies, payments, receipts, and claims from a personal dashboard. |

### Revenue Model

| Who | How they earn |
| --- | --- |
| **Agent** | Commission on each approved policy sold (`v_application_commissions`): **Gross Commission** = `Premium × Commission Rate %`. First, **Platform Charge** (`Gross × Platform Charge Rate %`) is deducted; then **GST** and **TDS** are calculated on `(Gross − Platform Charge)` and deducted; the remaining amount is the agent's **Net Commission**. |
| **PolicyKart** | One-time, non-refundable **Registration Fee** from each onboarding agent (`payment_type = 'registration_fee'`) plus the **Platform Charge** on each approved policy sold. *(The remaining `Premium − Gross Commission` is the insurer's **Company Payable** amount.)* |

---

## Roles and Responsibilities

### Administrator
- **Agent Onboarding & Management:** Review self-registered agents (`/register`), add new agents directly, and manage, suspend, reactivate, or soft-delete registered agent accounts.
- **Verification:** Review IRDAI license/KYC documents, verify registration fee payments, approve/reject partner companies one by one before activating an agent, and review subsequent partnership requests and self-registered insurers.
- **Company, Category & Policy Management:** Add, edit, activate/deactivate, or delete insurance companies and categories (`Life`, `Vehicle`, `Health`), and manage policies with commission rates and eligibility rules.
- **Activity & Document Oversight:** Monitor customers, applications, payments, and claims across all agents, verify/reject uploaded application and claim documents, and export platform CSVs and payment receipts.
- **Revenue & Rate Management:** Configure versioned platform charge, GST, TDS, and registration fee rates (`/admin/profile`), and monitor registration fees, gross/net commissions, and platform revenue.

### Insurance Agent
- **Company Partnerships & Catalogue:** Select partner companies on registration, request additional partner companies or re-apply for rejected ones, and view active policies from approved companies.
- **Customer Management:** Add customers with basic details and insurance requirements (with mobile-number deduplication), and update or remove customer records.
- **Eligibility-Filtered Recommendations & Link Management:** Generate personalized `nanoid(10)` links auto-filtered by customer eligibility, track link opens, and extend, regenerate, revoke, or restore links.
- **Personalized Communication:** Customize the recommendation message template and email policy links directly to customers via SMTP (`/api/v1/agent/links/send-email`).
- **Document & Report Generation:** Generate printable Application PDFs, Policy Certificates, and Payment Receipts, and export role-scoped CSV datasets.
- **Application Processing & Decisions:** Review customer proposals and DB-stored documents, verify/reject documents, approve applications (issuing a unique `policy_number` and snapshotting commission rates), raise clarification queries, or reject with a reason.
- **Claim Management:** Verify claim documents, calculate settlement deductions (assessed amount, depreciation, deductible), record insurer approval/rejection decisions, or raise claim queries.
- **Earnings:** Track gross commissions, platform charges, GST/TDS deductions, and net payouts from `v_application_commissions`.

### Customer
- **Account Management:** Set a personal password immediately after checkout on `/link/[token]` (or sign in as an existing customer), reset forgotten passwords via email (`/reset-password/[token]`), and manage personal profile details and password.
- **Policy Recommendations:** Open personalized `/link/[token]` links from advisors to compare eligible plans.
- **Policy Application & Payment:** Complete proposal forms, upload KYC/supporting documents (PDF/JPG/PNG stored in PostgreSQL), and complete checkout (or pay/remove unpaid draft applications).
- **Application Tracking & Query Replies:** Monitor status timelines, download Application PDFs, and reply to advisor queries with messages and supporting documents.
- **Policy Management & Receipts:** View active policies from all agents, download printable Policy Certificates and Payment Receipts, and export personal CSVs and uploaded files.
- **Claim Submission & Tracking:** Submit claims on active policies (1 active claim per policy, with draft support and document upload), track settlement breakdowns/timelines, and reply to claim queries with messages and extra documents.

---

## Key Features

- **Role-Based Auth (`JWT` + `bcryptjs`)**: Dedicated portals for `Admin`, `Agent`, and `Customer` using `HS256` JWTs (`jose`) stored in `httpOnly`, `sameSite: "lax"` cookies (`policyKart_token`), enforced by Server Component layout guards (`requireRole()`) and API route guards (`getApiUser()`).
- **Email Password Reset Flow**: `POST /api/v1/auth/forgot-password` generates a single-use `nanoid(20)` token, stores its bcrypt hash in `users.reset_token_hash` (10-minute expiry), and emails `/reset-password/[token]` via SMTP (`nodemailer`) without exposing user IDs in the URL.
- **Guided Customer Link Journey (`/link/[token]`)**: Step-gated flow (Compare Eligible Policies → Proposal Form & DB Document Upload → Payment → Password Setup / Sign-In) with automatic link expiration after payment.
- **Application & Claim Query Threads**: Multi-turn clarification threads (`queries` table) supporting text replies and supporting document uploads, backed by audit timelines (`tracking_history`).
- **Dashboard Analytics & Site-Wide Pagination**: Consistent `MetricBarChart` and interactive `StatusPieChart` visualizations across dashboards, plus reusable bottom-centered `Pagination` (`10` records/page across tables & grids; `8`/page on Link History).
- **Dark & Light Theme**: Site-wide Sun/Moon `ThemeToggle` across all panels and auth/public pages, persisted in `localStorage` (`pk-theme`) with zero-flash pre-hydration setup and white-background print sheets (`@media print`).
- **Centralized Reports Center**: Role-authorized CSV exports, printable policy certificates, application PDFs, payment receipts, and downloadable DB-stored documents (`/api/v1/reports` & `/api/v1/documents/[id]`).

---

## Tech Stack & Architecture

- **Framework & UI**: Next.js `16.5.2` (App Router + `@tailwindcss/turbopack`), React `19.3.1`, Tailwind CSS `4.3.3`
- **Database**: PostgreSQL (`pg`) — 16 relational tables + `v_application_commissions` view
- **Auth & Validation**: `jose` (JWT `httpOnly` cookies), `bcryptjs`, `zod` (`lib/validators/*`)
- **Email & Utilities**: `nodemailer` (SMTP), `nanoid`, `pdfkit`
- **Request Architecture**:
  - **Layout Guards (`app/{admin,agent,customer}/layout.js`)**: Enforce session and role via `requireRole(role)` (`lib/auth.js`) and render `components/layout/PanelShell.js`.
  - **API Controllers (`app/api/v1/**/route.js`)**: Validate inputs via `parseWithSchema` (`lib/validators/parse.js`), authorize via `getApiUser()` / `getCurrentUser()`, execute parameterized PostgreSQL queries (`lib/db.js`), and log events (`lib/tracking.js`).

---

## Database Schema

PostgreSQL (`public` schema) includes **16 base tables** and **1 view**:

- **Users & Onboarding**: `users`, `companies`, `agent_companies`, `customer_insure_require`, `settings`
- **Catalogue**: `categories`, `policies`
- **Links & Applications**: `shared_links`, `shared_link_policies`, `applications`
- **Claims, Docs & Audit**: `claims`, `queries`, `documents` (`file_data BYTEA`), `tracking_history`
- **Payments & Revenue**: `payments`, `refunds`, `v_application_commissions` *(view)*

---

## Web Application Pages

### Common Pages
- `/login` — Role-tabbed sign-in (`Admin`, `Agent`, `Customer`) + Forgot/Reset Password modal + Agent Registration link
- `/reset-password/[token]` — Token-only email password reset page
- `/register` — Agent onboarding with KYC upload, company selection & registration fee
- `/company-register` — Insurance company self-onboarding form
- `/link/[token]` — Personalized customer comparison, proposal, document upload, payment, and password setup/sign-in flow

### Admin Panel (`/admin/*`)
`dashboard`, `agents`, `company-requests`, `companies`, `policies`, `categories`, `customers`, `applications`, `payments`, `claims`, `revenue` (Agent Commissions), `platform-revenue`, `reports`, `profile` (Profile, Password & Platform Rate Settings)

### Agent Panel (`/agent/*`)
`dashboard`, `companies`, `policies`, `customers`, `control-panel` (Link Generation), `link-history`, `applications`, `payments`, `earnings`, `claims`, `reports`, `profile`

### Customer Panel (`/customer/*`)
`dashboard`, `applications`, `policies`, `payments`, `claims`, `reports` (Reports & Documents), `profile`

---

## API Overview

All API routes (except `/logout`) are served under `/api/v1/...`:

- **Auth & Public**:
  - `POST /api/v1/auth/login`, `POST /logout`, `POST /api/v1/auth/register`
  - `POST /api/v1/auth/forgot-password`, `GET / POST /api/v1/auth/reset-password`
  - `GET /api/v1/public/onboarding-meta`, `GET / POST /api/v1/public/company-register`, `POST /api/v1/public/upload`
  - `GET / POST /api/v1/public/link/[token]`
- **Admin**:
  - `GET /api/v1/admin/dashboard`, `GET /api/v1/admin/agents`, `PATCH / DELETE /api/v1/admin/agents/[id]`
  - `GET / PATCH /api/v1/admin/company-requests`, `GET / POST /api/v1/admin/companies`, `GET / PATCH / DELETE /api/v1/admin/companies/[id]`
  - `GET / POST /api/v1/admin/categories`, `PATCH / DELETE /api/v1/admin/categories/[id]`
  - `GET / POST /api/v1/admin/policies`, `PATCH /api/v1/admin/policies/[id]`
  - `GET /api/v1/admin/customers`, `GET /api/v1/admin/applications`, `GET /api/v1/admin/payments`, `GET /api/v1/admin/claims`, `GET /api/v1/admin/revenue`
  - `GET / PATCH /api/v1/admin/profile` (also updates platform `settings` rates)
- **Agent**:
  - `GET /api/v1/agent/dashboard`, `GET / POST /api/v1/agent/companies`, `GET /api/v1/agent/policies`
  - `GET / POST / DELETE /api/v1/agent/customers`
  - `GET / POST / PATCH /api/v1/agent/links`, `POST /api/v1/agent/links/send-email`
  - `GET / PATCH /api/v1/agent/applications`, `GET /api/v1/agent/payments`, `GET /api/v1/agent/earnings`, `GET / PATCH /api/v1/agent/claims`
  - `PATCH /api/v1/agent/documents` *(Agent & Admin document verification)*, `GET / PATCH /api/v1/agent/profile`
- **Customer & Shared**:
  - `GET / POST / DELETE /api/v1/customer/applications`, `GET /api/v1/customer/policies`, `GET /api/v1/customer/payments`, `GET / POST / PATCH /api/v1/customer/claims`, `GET / PATCH /api/v1/customer/profile`
  - `GET /api/v1/documents/[id]`, `GET /api/v1/reports`

---

## Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Create `.env.local` in the project root:
```env
DATABASE_URL=postgresql://postgres:your_password@localhost:5432/PolicyKartDB
JWT_SECRET=your_super_secret_jwt_key
NEXT_PUBLIC_APP_URL=http://localhost:3000

# SMTP configuration (used for password reset & policy link emails)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your_email@example.com
SMTP_PASS=your_app_password
SMTP_FROM="PolicyKart" <your_email@example.com>
```

### 3. Seed Database (Optional)
Once your PostgreSQL schema is initialized, seed sample users, policies, and demo records using the scripts in `scripts/`:
```bash
node --env-file=.env.local scripts/seed-users.js
node --env-file=.env.local scripts/seed-policies.js
node --env-file=.env.local scripts/seed-sample-data.js
```

### 4. Run Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Project Scripts

- `npm run dev` — Start Next.js development server
- `npm run build` — Build production bundle
- `npm run start` — Start production server
- `npm run lint` — Run ESLint
