# PolicyKart — Insure with "Trust"!

An agent-centric, full-stack insurance sales and management platform built with **Next.js** and **PostgreSQL**. PolicyKart digitizes the end-to-end insurance lifecycle across **Life**, **Vehicle**, and **Health** insurance—keeping the insurance agent in control while giving admins platform-wide oversight and customers a unified self-service dashboard.

---

## Core Modules & Roles

| Role | Responsibilities |
| --- | --- |
| **Admin** | Onboards & verifies insurance companies, approves/rejects agent KYC documents and company partnerships, manages policy catalogues & eligibility rules, configures platform/GST/TDS rates, and monitors applications, payments, claims, and revenue. |
| **Agent** | Requests insurer partnerships, manages customers with mobile deduplication, generates eligibility-filtered `nanoid(10)` recommendation links (up to 10 policies), reviews paid applications (approve/query/reject), processes claims, and tracks net commissions. |
| **Customer** | Compares eligible policies via personalized links, completes proposal forms with DB-stored KYC/supporting documents, pays online, sets a personal password, and tracks policies, applications, payments, receipts, and claims from one dashboard. |

---

## Key Features

- **Role-Based Auth (`JWT` + `bcryptjs`)**: Dedicated portals for `Admin`, `Agent`, and `Customer`, with strict approval gating for agents.
- **Eligibility-Filtered Policy Links**: Generates unique `nanoid(10)` links filtered by customer age, income, and required insurance types from the agent's approved companies, with open tracking, expiry/revocation, and automatic post-payment revocation.
- **3-Step Guided Customer Journey**: Policy comparison -> Proposal form + DB document upload (`BYTEA`) -> Online payment -> Account password setup (or existing-customer sign-in).
- **Application & Claim Workflows**: Full approve, query/reply thread, and reject lifecycle with status timelines (`tracking_history`) and printable PDFs.
- **Commission & Revenue Engine**: Dynamic SQL view (`v_application_commissions`) computing Gross Commission, Platform Charge, GST, TDS, and Net Agent Earnings from versioned `settings` snapshots.
- **Centralized Reports Center**: Role-authorized CSV exports, printable policy certificates, application PDFs, payment receipts, and downloadable uploaded documents (`/api/v1/reports`).
- **Responsive UI**: Mobile, tablet, and desktop layouts with slide-out drawer navigation and horizontally scrollable tables.

---

## Tech Stack

- **Frontend & Backend**: Next.js 16, React 19, Tailwind CSS v4
- **Database**: PostgreSQL (`pg`) — 16 relational tables + `v_application_commissions` view
- **Auth & Security**: `jose` / JWT HTTP-only cookies, `bcryptjs`
- **Utilities**: `nanoid`, `zod`, `pdfkit`, `razorpay`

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
```

### 3. Initialize Database & Seed Data
Run the unified schema and seed script in PostgreSQL:
```bash
psql -U postgres -h localhost -p 5432 -d PolicyKartDB -f policykart.sql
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

---

## API Overview

All backend endpoints are served under `/api/v1/...`:
- **Auth & Onboarding**: `/api/v1/auth/login`, `/api/v1/auth/register`, `/logout`, `/api/v1/public/company-register`, `/api/v1/public/onboarding-meta`, `/api/v1/public/upload`
- **Policy Link Flow**: `/api/v1/public/link/[token]`
- **Admin**: `/api/v1/admin/{dashboard,agents,company-requests,companies,categories,policies,customers,applications,payments,claims,revenue,profile}`
- **Agent**: `/api/v1/agent/{dashboard,companies,policies,customers,links,applications,payments,earnings,claims,documents,profile}`
- **Customer**: `/api/v1/customer/{applications,policies,payments,claims,profile}`
- **Shared**: `/api/v1/documents/[id]`, `/api/v1/reports`
