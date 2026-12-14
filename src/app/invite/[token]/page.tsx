import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getUser } from "@/lib/data";
import { Logo } from "@/components/logo";
import { AcceptInviteForm } from "./accept-form";

export const metadata: Metadata = { title: "Family invite" };

export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const user = await getUser();
  const supabase = await createClient();
  const { data } = await supabase.rpc("get_invite", { p_token: token });
  const invite = Array.isArray(data) ? data[0] : null;

  if (invite?.already_member) redirect("/home");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .maybeSingle();

  let problem: string | null = null;
  if (!invite) problem = "This invite link isn't valid. Ask your family admin for a new one.";
  else if (invite.used) problem = "This invite has already been used. Each link works for one person.";
  else if (invite.expired) problem = "This invite has expired. Ask your family admin for a new one.";

  return (
    <main className="mx-auto min-h-dvh max-w-md px-4 py-6">
      <Logo href="/home" />
      <div className="card mt-10 p-6">
        {problem ? (
          <>
            <h1 className="page-title">Can&apos;t use this invite</h1>
            <p className="mt-2 text-sm text-gray-600">{problem}</p>
            <Link href="/home" className="btn-secondary mt-6">Go to FamilyVault</Link>
          </>
        ) : (
          <>
            <p className="text-sm text-gray-600">
              {invite.invited_by ? `${invite.invited_by} invited you to join` : "You're invited to join"}
            </p>
            <h1 className="page-title mt-1">{invite.family_name}</h1>
            <p className="mt-3 text-sm text-gray-600">
              Your documents stay private until you choose to share them. Joining lets you see
              what family members share with you.
            </p>
            <AcceptInviteForm token={token} defaultName={profile?.full_name ?? invite.label ?? ""} />
          </>
        )}
      </div>
    </main>
  );
}
