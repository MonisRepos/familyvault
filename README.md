# FamilyVault

A private document vault for families. Each member stores their own documents
(Aadhaar, PAN, passport, marksheets, medical reports, insurance…) and can see
other members' documents only when they share them.

> Picking this up again? Start with [STATUS.md](STATUS.md).

**Stack:** Next.js 15 (App Router) · Tailwind CSS 4 · Supabase (Postgres, Auth, Storage) · deploys on Vercel.

## Phase 1 features

- Sign in with an emailed 6-digit code or Google
- Create a family, or several; invite people with single-use links (7-day expiry)
- Roles: **Admin** (manages members/invites) and **Member**; admins can't see private documents
- **Managed profiles** for children/elders, looked after by a guardian
- Upload PDFs or photos (camera on phones); photos are compressed in the browser
- Documents are **private by default**; share with specific people, with the whole family,
  or by category rules ("Mom sees all my Medical documents")
- Search, category filters, expiry badges
- Per-family storage quota (200 MB), 10 MB per file
- Leave a family, delete a family, delete your account (all permanently delete files)
- Responsive: bottom tab bar on phones, sidebar on tablets/desktops; installable (PWA)

## How security works

- **Row-level security (RLS)** in Postgres enforces every permission, so even a bug in
  the app can't leak another family's or another member's documents. See
  [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql).
- Files live in a **private** storage bucket with the same rules. The app hands out
  links that expire after 60 seconds.
- The real file size is read from storage (not trusted from the browser) before the
  quota check.
- The service-role key is used on the server only, after a permission check, for
  clean-up the user's own access can't do (removing another member's files, deleting a login).

## Setup

### 1. Create a Supabase project (free)

1. Go to [supabase.com](https://supabase.com) → **New project**. Pick a region near
   your users (e.g. Mumbai `ap-south-1`).
2. **SQL Editor** → paste the whole of `supabase/migrations/0001_init.sql` → **Run**.
3. **Authentication → Email templates → Magic Link**: make sure the template includes
   the code, e.g. add `<p>Your code: <strong>{{ .Token }}</strong></p>`.
4. **Authentication → URL configuration**: set **Site URL** to `http://localhost:3000`
   (later your Vercel URL) and add `http://localhost:3000/auth/callback` to **Redirect URLs**.
5. *(Optional)* **Authentication → Providers → Google**: enable it with a Google OAuth
   client ID and secret. The Google redirect URI is shown on that page.

### 2. Configure and run

```bash
cp .env.example .env.local   # then fill in the values from Project Settings → API
npm install
npm run dev
```

Open http://localhost:3000.

### 3. Deploy to Vercel (free)

Import the repo in Vercel, add the same environment variables (plus
`NEXT_PUBLIC_SITE_URL`), deploy, then add `https://<your-app>/auth/callback` to
Supabase's Redirect URLs and update its Site URL.

## Free-tier notes

- Supabase's built-in email sends only a few emails per hour. Before real users, set up
  custom SMTP (e.g. Resend, free 3,000/month) under **Authentication → SMTP Settings**.
- Free Supabase projects **pause after 7 days without activity**.
- Storage is 1 GB on the free plan; each family is capped at 200 MB
  (`families.storage_quota_bytes`). All file access goes through `src/lib/constants.ts`
  `BUCKET` + Supabase Storage, so moving to Cloudflare R2 later is contained.

## Roadmap

- **Phase 2:** access requests, access log, expiry reminder emails, better search
- **Phase 3:** offline copies, scan-to-PDF with cropping, tags
- **Phase 4:** emergency access, time-limited links for outsiders, end-to-end encryption
  (`documents.encryption` and the `document_keys` table are already in place)
- Before public launch: legal review of the privacy notice (DPDP Act, 2023)
