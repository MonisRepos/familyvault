import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getMyMemberships, getUser } from "@/lib/data";
import { Logo } from "@/components/logo";
import { OnboardingForms } from "./forms";

export const metadata: Metadata = { title: "Set up your family" };

export default async function Onboarding() {
  const user = await getUser();
  const memberships = await getMyMemberships();
  const supabase = await createClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .maybeSingle();

  return (
    <main className="mx-auto min-h-dvh max-w-xl px-4 py-6">
      <div className="flex items-center justify-between">
        <Logo href="/home" />
        {memberships.length > 0 && (
          <Link href="/home" className="btn-ghost">Back</Link>
        )}
      </div>
      <h1 className="page-title mt-8">
        {memberships.length ? "Create or join another family" : "Welcome to FamilyVault"}
      </h1>
      <p className="mt-1 text-sm text-gray-600">
        Start a new family vault, or join one a family member invited you to.
      </p>
      <OnboardingForms defaultName={profile?.full_name ?? ""} />
    </main>
  );
}
