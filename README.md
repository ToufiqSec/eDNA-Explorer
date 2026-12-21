# eDNA Explorer

**Identifying Taxonomy and Assessing Biodiversity from Environmental DNA Datasets.**

**Live Production Deployment:** [https://college-project-bice.vercel.app/](https://college-project-bice.vercel.app/)  
**Repository:** [https://github.com/ToufiqSec/eDNA-Explorer](https://github.com/ToufiqSec/eDNA-Explorer)

---

## Architecture Overview

eDNA Explorer is a full-stack scientific platform built with a React + Vite frontend, an Express API backend (deployed via Vercel Serverless Functions at `api/index.ts`), Drizzle ORM + PostgreSQL on Supabase, Supabase Auth (Email/Password + Google OAuth), and Supabase Storage for persistent dataset persistence.

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Motion (`motion/react`), Recharts, jsPDF, Lucide Icons
- **Backend:** Express.js (`src/backend/routes/api.ts`), Multer memory upload (30 MB cap), per-user/IP rate limiting
- **Database:** PostgreSQL with Drizzle ORM (`src/db/schema.ts`, `src/db/index.ts`)
- **Authentication:** Supabase Auth (`@supabase/supabase-js`) with server-side Bearer token verification (`src/backend/middleware/auth.ts`) and RBAC (`USER` / `ADMIN`)
- **Object Storage:** Supabase Storage REST API (`edna-datasets` & `edna-reports` buckets in `src/integrations/supabase/client.ts`)
- **Scientific Pipeline:**
  - Strict FASTA, FASTQ, CSV, and TSV validation (`src/backend/services/sequenceParser.ts`)
  - Marker-compatible reference routing (COI → BOLD/NCBI, 16S/18S → SILVA/NCBI, ITS → UNITE/NCBI) and live NCBI `blastn` probing (`src/backend/services/taxonomyMatcher.ts`)
  - Alpha-diversity indices: Species Richness ($S$), Shannon ($H'$), Simpson ($1 - D$), and Pielou Evenness ($J'$) (`src/backend/services/biodiversityCalc.ts`)
  - Optional Gemini AI ecological interpretation grounded strictly on verified payload metrics (`src/backend/services/geminiService.ts`)

---

## Local Installation

```bash
npm install
cp .env.example .env
# Fill in DATABASE_URL, VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, SUPABASE_URL, and SUPABASE_SERVICE_ROLE_KEY
npm run dev
```

---

## Environment Variables

Configure these in `.env` locally and in **Vercel → Project Settings → Environment Variables** for production (never commit real secrets):

| Variable | Scope | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Server | PostgreSQL connection string (Supabase pooler URL) |
| `VITE_SUPABASE_URL` | Client & Server | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Client & Server | Supabase publishable/anon key |
| `SUPABASE_URL` | Server | Supabase project URL for Storage & Auth |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only | Required for persistent Supabase Storage (`edna-datasets`) and account deletion |
| `ADMIN_BOOTSTRAP_EMAIL` | Server only | Optional verified email to auto-elevate to `ADMIN` |
| `GEMINI_API_KEY` | Server only | Optional Google Gemini API key for report summaries |
| `NCBI_CONTACT_EMAIL` | Server only | Contact email sent with NCBI BLAST queries |

---

## Database & Supabase Storage Setup

1. **Database Schema:** Run `database/supabase_migration.sql` (or `npx drizzle-kit push`) against your Supabase PostgreSQL instance.
2. **Supabase Storage Buckets:** Create private bucket `edna-datasets` (and optionally `edna-reports`) in Supabase Storage. The backend accesses them via `SUPABASE_SERVICE_ROLE_KEY` scoped by `${user.uid}/${storedFilename}` so users can only access their own files.

---

## Testing & Build Verification

```bash
npm run lint     # TypeScript type-checking (tsc --noEmit)
npm run build    # Vite production bundle
```

---

## Deployment (Vercel)

1. Push approved changes to `main` on GitHub (`git push origin main`).
2. Vercel automatically builds using `vercel.json` (`/api/(.*)` → `/api/index`, SPA fallback → `/index.html`).
3. Verify `DATABASE_URL`, `SUPABASE_URL`, and `SUPABASE_SERVICE_ROLE_KEY` are configured in Vercel Environment Variables.
