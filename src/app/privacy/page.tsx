import type { Metadata } from "next";
import { Logo } from "@/components/logo";

export const metadata: Metadata = { title: "Privacy notice" };

// DRAFT: have this reviewed for compliance with India's DPDP Act, 2023 before launch.
export default function PrivacyPage() {
  return (
    <main className="mx-auto min-h-dvh max-w-2xl px-4 py-6">
      <Logo />
      <article className="mt-8 space-y-4 text-sm leading-6 text-gray-700">
        <h1 className="page-title">Privacy notice</h1>
        <p className="rounded-xl bg-amber-50 px-3 py-2 text-amber-900">
          Draft. This notice has not yet been legally reviewed.
        </p>
        <h2 className="font-semibold text-gray-900">What we store</h2>
        <p>
          Your email address, the name you give, the families you belong to, and the documents you
          upload with their details (title, category, expiry date, notes).
        </p>
        <h2 className="font-semibold text-gray-900">Why</h2>
        <p>
          Only to let you and the family members you choose store and view documents. We do not
          sell your data, show ads, or read your documents.
        </p>
        <h2 className="font-semibold text-gray-900">Who can see your documents</h2>
        <p>
          Only you, until you share. You choose who can see each document or category. Family
          admins cannot see your private documents. Documents of a managed profile (for example a
          child) can be seen by that profile&apos;s guardian and the family admins.
        </p>
        <h2 className="font-semibold text-gray-900">Where it is stored</h2>
        <p>
          With our hosting providers (Supabase for the database and files, Vercel for the app).
          Files are encrypted at rest and only reachable through short-lived links after a
          permission check.
        </p>
        <h2 className="font-semibold text-gray-900">Your rights</h2>
        <p>
          You can edit or delete any document, leave a family, or delete your account at any time
          from the app. Deleting removes your documents permanently.
        </p>
      </article>
    </main>
  );
}
