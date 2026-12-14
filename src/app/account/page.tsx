import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getMyMemberships, getUser } from "@/lib/data";
import { Logo } from "@/components/logo";
import { DeleteAccountForm, ProfileForm } from "./forms";

export const metadata: Metadata = { title: "Your account" };

export default async function AccountPage() {
  const user = await getUser();
  const memberships = await getMyMemberships();
  const supabase = await createClient();
  const { data: profile } = await supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle();

  return (
    <main className="mx-auto min-h-dvh max-w-2xl space-y-6 px-4 py-6">
      <div className="flex items-center justify-between">
        <Logo href="/home" />
        <Link href="/home" className="btn-ghost"><ArrowLeft className="size-4" aria-hidden /> Back</Link>
      </div>
      <h1 className="page-title">Your account</h1>

      <section className="card p-5">
        <p className="text-sm text-gray-600">Signed in as</p>
        <p className="font-medium break-all text-gray-900">{user.email}</p>
        <ProfileForm name={profile?.full_name ?? ""} />
      </section>

      <section className="card divide-y divide-gray-100">
        <h2 className="px-5 py-4 font-semibold text-gray-900">Your families</h2>
        {memberships.map((m) => (
          <Link key={m.family_id} href={`/f/${m.family_id}`} className="flex min-h-12 items-center justify-between px-5 text-sm hover:bg-gray-50">
            <span>{m.families.name}</span>
            <span className="text-gray-500">{m.role === "admin" ? "Admin" : "Member"}</span>
          </Link>
        ))}
        <Link href="/onboarding" className="flex min-h-12 items-center px-5 text-sm text-brand-700 hover:bg-gray-50">
          Create or join a family
        </Link>
      </section>

      <form action="/auth/signout" method="post">
        <button className="btn-secondary w-full sm:w-auto">Sign out</button>
      </form>

      <section className="card border-red-200 p-5">
        <h2 className="font-semibold text-red-800">Delete account</h2>
        <p className="mt-1 text-sm text-gray-700">
          Leaves every family and permanently deletes all your documents and your login. Families
          where you are the only person are deleted entirely. If you&apos;re the only admin of a family
          with other people, make someone else admin first.
        </p>
        <DeleteAccountForm />
      </section>

      <p className="text-center text-xs text-gray-500">
        <Link href="/privacy" className="underline">Privacy notice</Link>
      </p>
    </main>
  );
}
