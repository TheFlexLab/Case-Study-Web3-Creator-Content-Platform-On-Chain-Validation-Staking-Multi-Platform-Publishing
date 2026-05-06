# XValid

## 🚀 Project Overview

This is a case study of a production-level Web3 creator and content-validation platform developed by FlexLab for a client.

Due to client confidentiality (NDA), the full source code is not publicly available.  
However, this repository highlights the system architecture, features, and our engineering approach.

---

## 🧠 Key Features

- Wallet-based identity and user/admin dashboards for creators and operators
- Content pipeline with hashing, status workflows, and AI-assisted video, image, and text analysis
- Social integrations and publishing workflows (YouTube, TikTok, Instagram) and streaming slot bookings
- On-chain token economy: staking, rewards, validation, and related smart-contract interactions

---

## 🛠 Tech Stack

- **Backend:** Next.js API routes (Node.js), Prisma
- **Frontend:** React / Next.js
- **Database:** MongoDB
- **Others:** Wagmi / Ethers, Cloudinary, OAuth for social platforms, cron jobs, Web3 contracts (Solidity artifacts in-repo)

---

## 🧩 Our Role

We handled:

- Full system architecture
- Backend + frontend development
- Performance optimization
- Deployment & scaling

---

## 🔒 Note

This project was developed for a client.  
Source code remains private under NDA.

---

## Local development

### Portfolio / demo mode

Set `NEXT_PUBLIC_PORTFOLIO_DEMO=true` in `.env.local` (see `.env.example`). In this mode:

- Bookings use an in-memory store (`db.ts`) instead of MongoDB.
- Content list APIs return empty arrays unless you disable demo mode and configure `DATABASE_URL`.
- Analyze routes return mocked responses without OpenAI or IPFS.
- OAuth routes redirect back to admin screens with a query flag instead of exchanging real tokens.
- Cron jobs are no-ops (`lib/cron.ts`).
- Marketing home sections and the root feed route are reduced to placeholders (`app/page.tsx`, `app/home/...`).

### Full product setup

1. Copy `.env.example` → `.env.local` and fill real values.
2. Set `NEXT_PUBLIC_PORTFOLIO_DEMO=false` (or remove it).
3. Run Prisma:

```bash
npm install @prisma/client
npm install prisma --save-dev
npx prisma generate
npx prisma db push
```

### Run dev server

```bash
npm install
npm run dev
```

Core demo routes: `/user/dashboard`, `/user/dashboard/contents`, `/user/dashboard/youtube`, `/admin/dashboard`, `/admin/dashboard/contents`, `/admin/dashboard/youtube`, `/admin/dashboard/tiktok`, `/admin/dashboard/instagram`.
