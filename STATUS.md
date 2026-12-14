# FamilyVault: project status

_Last updated: 14 Dec 2026_

Use this file to pick the project back up on a fresh machine. To continue with Claude,
open this folder and say: "Read STATUS.md and README.md and continue FamilyVault."

## Where things stand

| Area | Status |
|---|---|
| Phase 1 code (all features below) | ✅ Written, type-checks, lints, production build passes |
| Public pages (landing, sign-in) | ✅ Checked visually at phone width |
| Supabase project | ❌ Not created yet |
| Signed-in features (families, upload, sharing, invites) | ⚠️ Untested: needs Supabase |
| Deployment (Vercel) | ❌ Not started |
| Privacy notice | ⚠️ Draft; needs legal review (India DPDP Act, 2023) before real users |

## Decisions already made

- **Multi-tenant:** any family can sign up; a person can belong to several families.
- **Hosting:** cloud, free tiers: Vercel (app) + Supabase (database, login, files).
- **Encryption:** server-side for v1; end-to-end later (Phase 4). `documents.encryption`
  and the `document_keys` table are already in the schema for it.
- **Web app first**, responsive for phones/tablets/desktops, installable as a PWA.
- **Privacy rule:** family admins can NOT see other adults' private documents.
- Each family gets 200 MB; each file can be up to 10 MB; photos are compressed in the browser.
- Invite links are single-use and expire in 7 days.

## Phase 1 scope (built)

Sign-in (email code + Google) · create/join families · Admin/Member roles · managed
profiles for children/elders with a guardian · upload PDF/photo (camera on phones) ·
private by default · share per document / whole family / category rules · search,
category and person filters, expiry badges · storage usage bar · leave family, delete
family, delete account.

## Next steps, in order

1. **Restore on the new machine**
   ```powershell
   git clone https://github.com/MonisRepos/familyvault.git
   cd familyvault
   npm install
   copy .env.example .env.local
   ```
   Needs Node.js 20+ (built with Node 24) and Git.
2. **Set up Supabase:** follow "Setup → 1" in [README.md](README.md): create the project
   (Mumbai region), run `supabase/migrations/0001_init.sql` in the SQL Editor, add
   `{{ .Token }}` to the Magic Link email template, add
   `http://localhost:3000/auth/callback` to Redirect URLs.
3. **Fill in `.env.local`** with the project URL, anon key and service-role key
   (Project Settings → API). Keep the service-role key secret and never commit it.
4. `npm run dev` and test end to end with two accounts: sign in → create family →
   upload → share → invite the second account → check what each can see.
5. Deploy to Vercel and point Supabase's Site URL / Redirect URLs at it.
6. Set up custom SMTP (e.g. Resend), since Supabase's built-in email sends only a few per hour.

## Roadmap

- **Phase 2:** access requests ("ask to see a document"), access log, expiry reminder
  emails, better search
- **Phase 3:** offline copies, scan-to-PDF with cropping, tags
- **Phase 4:** emergency access, time-limited links for outsiders, end-to-end encryption

## Notes for whoever continues

- All permissions are enforced in Postgres row-level security
  (`supabase/migrations/0001_init.sql`), not only in the app.
- The service-role client (`src/lib/supabase/admin.ts`) is used only after a permission
  check, for file clean-up and account deletion.
- Next.js 15 App Router; `params`/`searchParams` are Promises.
- Tailwind CSS 4: shared styles (`btn-primary`, `input`, `card`…) are `@utility`
  blocks in `src/app/globals.css`.
