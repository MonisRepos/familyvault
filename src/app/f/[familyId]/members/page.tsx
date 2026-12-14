import type { Metadata } from "next";
import Link from "next/link";
import { Upload } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getFamilyContext } from "@/lib/data";
import { formatDate } from "@/lib/format";
import type { Invite } from "@/lib/types";
import { ActionButton } from "@/components/action-button";
import { removeMember, revokeInviteState, setRole } from "./actions";
import { AddManagedForm, InviteForm, GuardianSelect, EditMemberForm } from "./forms";

export const metadata: Metadata = { title: "Members" };

export default async function MembersPage({ params }: { params: Promise<{ familyId: string }> }) {
  const { familyId } = await params;
  const { members, me, isAdmin, manageable } = await getFamilyContext(familyId);

  let invites: Invite[] = [];
  if (isAdmin) {
    const supabase = await createClient();
    const { data } = await supabase
      .from("invites")
      .select("*")
      .eq("family_id", familyId)
      .is("accepted_at", null)
      .gt("expires_at", new Date().toISOString())
      .order("created_at", { ascending: false });
    invites = (data ?? []) as Invite[];
  }

  const people = members.filter((m) => m.user_id);
  const managed = members.filter((m) => !m.user_id);
  const canManageIds = new Set(manageable.map((m) => m.id));
  const guardians = people.map((p) => ({ userId: p.user_id!, name: p.display_name }));

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="page-title">Members</h1>
        <p className="mt-1 text-sm text-gray-600">
          Admins manage members and invites. Being an admin does <strong>not</strong> let anyone
          see other members&apos; private documents.
        </p>
      </div>

      <section className="card divide-y divide-gray-100">
        <h2 className="px-5 py-4 font-semibold text-gray-900">People ({people.length})</h2>
        {people.map((m) => (
          <div key={m.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="font-medium text-gray-900">
                {m.display_name}
                {m.id === me.id && <span className="text-gray-500"> (you)</span>}
              </p>
              <p className="text-sm text-gray-600">
                {m.relation ? `${m.relation} · ` : ""}
                {m.role === "admin" ? "Admin" : "Member"} · joined {formatDate(m.created_at)}
              </p>
            </div>
            {isAdmin && m.id !== me.id && (
              <div className="flex flex-wrap gap-2">
                <ActionButton
                  action={setRole}
                  fields={{ family_id: familyId, member_id: m.id, role: m.role === "admin" ? "member" : "admin" }}
                >
                  {m.role === "admin" ? "Remove admin" : "Make admin"}
                </ActionButton>
                <ActionButton
                  action={removeMember}
                  fields={{ family_id: familyId, member_id: m.id }}
                  className="btn-danger"
                  confirm={`Remove ${m.display_name} from the family? Their documents in this family will be permanently deleted.`}
                >
                  Remove
                </ActionButton>
              </div>
            )}
          </div>
        ))}
      </section>

      <section className="card divide-y divide-gray-100">
        <div className="px-5 py-4">
          <h2 className="font-semibold text-gray-900">Managed profiles ({managed.length})</h2>
          <p className="text-sm text-gray-600">
            For children or elders who won&apos;t use the app. Their guardian (and admins) upload and manage their documents.
          </p>
        </div>
        {managed.length === 0 && <p className="px-5 py-4 text-sm text-gray-500">None yet.</p>}
        {managed.map((m) => (
          <div key={m.id} className="space-y-3 px-5 py-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-medium text-gray-900">{m.display_name}</p>
                <p className="text-sm text-gray-600">
                  {m.relation ? `${m.relation} · ` : ""}
                  Guardian: {people.find((p) => p.user_id === m.managed_by)?.display_name ?? "Family admins"}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {canManageIds.has(m.id) && (
                  <Link href={`/f/${familyId}/upload?for=${m.id}`} className="btn-secondary">
                    <Upload className="size-4" aria-hidden /> Upload for {m.display_name}
                  </Link>
                )}
                {isAdmin && (
                  <ActionButton
                    action={removeMember}
                    fields={{ family_id: familyId, member_id: m.id }}
                    className="btn-danger"
                    confirm={`Remove ${m.display_name}? Their documents will be permanently deleted.`}
                  >
                    Remove
                  </ActionButton>
                )}
              </div>
            </div>
            {isAdmin && (
              <div className="grid gap-3 sm:grid-cols-2">
                <GuardianSelect familyId={familyId} memberId={m.id} current={m.managed_by} guardians={guardians} />
                <EditMemberForm familyId={familyId} memberId={m.id} name={m.display_name} relation={m.relation} />
              </div>
            )}
          </div>
        ))}
        {isAdmin && (
          <div className="px-5 py-4">
            <AddManagedForm familyId={familyId} guardians={guardians} defaultGuardian={me.user_id!} />
          </div>
        )}
      </section>

      {isAdmin && (
        <section className="card space-y-4 p-5">
          <div>
            <h2 className="font-semibold text-gray-900">Invite someone</h2>
            <p className="text-sm text-gray-600">
              Create a link and send it on WhatsApp or email. Each link works for one person and expires in 7 days.
            </p>
          </div>
          <InviteForm familyId={familyId} />
          {invites.length > 0 && (
            <div>
              <h3 className="label">Unused invites</h3>
              <ul className="divide-y divide-gray-100 rounded-xl border border-gray-200">
                {invites.map((i) => (
                  <li key={i.id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{i.label || "Unnamed invite"}</span>
                      <span className="text-xs text-gray-600">
                        {i.role === "admin" ? "Admin" : "Member"} · expires {formatDate(i.expires_at)}
                      </span>
                    </span>
                    <ActionButton action={revokeInviteState} fields={{ family_id: familyId, id: i.id }} className="btn-ghost text-red-700">
                      Revoke
                    </ActionButton>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
