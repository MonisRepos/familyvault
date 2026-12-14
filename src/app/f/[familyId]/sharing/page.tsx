import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getFamilyContext, memberName } from "@/lib/data";
import { categoryLabel } from "@/lib/constants";
import type { CategoryShare } from "@/lib/types";
import { ActionButton } from "@/components/action-button";
import { removeCategoryShare } from "./actions";
import { AddRuleForm } from "./add-rule-form";

export const metadata: Metadata = { title: "Sharing" };

export default async function SharingPage({ params }: { params: Promise<{ familyId: string }> }) {
  const { familyId } = await params;
  const { members, manageable, user } = await getFamilyContext(familyId);
  const supabase = await createClient();
  const { data } = await supabase
    .from("category_shares")
    .select("*")
    .eq("family_id", familyId)
    .order("created_at");
  const rules = (data ?? []) as CategoryShare[];

  const mineIds = new Set(manageable.map((m) => m.id));
  const myRules = rules.filter((r) => mineIds.has(r.owner_member_id));
  const reachesMe = (id: string | null) => {
    if (!id) return true;
    const g = members.find((m) => m.id === id);
    return !!g && (g.user_id === user.id || (g.user_id === null && g.managed_by === user.id));
  };
  const withMe = rules.filter((r) => !mineIds.has(r.owner_member_id) && reachesMe(r.grantee_member_id));

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="page-title">Sharing rules</h1>
        <p className="mt-1 text-sm text-gray-600">
          Share a whole category at once, e.g. &ldquo;Mom can see all my Medical documents&rdquo;. It also covers
          documents you add later. To share a single document, open it and use &ldquo;Who can see this&rdquo;.
        </p>
      </div>

      <section className="card p-5">
        <h2 className="font-semibold text-gray-900">Add a rule</h2>
        <AddRuleForm
          familyId={familyId}
          owners={manageable.map((m) => ({ id: m.id, name: m.display_name }))}
          members={members.map((m) => ({ id: m.id, name: m.display_name }))}
        />
      </section>

      <section className="card divide-y divide-gray-100">
        <h2 className="px-5 py-4 font-semibold text-gray-900">Your rules</h2>
        {myRules.length === 0 && <p className="px-5 py-4 text-sm text-gray-500">No rules yet. Your documents are private.</p>}
        {myRules.map((r) => (
          <div key={r.id} className="flex items-center justify-between gap-3 px-5 py-3">
            <p className="flex min-w-0 flex-wrap items-center gap-x-2 text-sm">
              <span className="font-medium">{memberName(members, r.owner_member_id)}&apos;s {categoryLabel(r.category)}</span>
              <ArrowRight className="size-4 text-gray-400" aria-label="visible to" />
              <span>{r.grantee_member_id ? memberName(members, r.grantee_member_id) : "Whole family"}</span>
            </p>
            <ActionButton
              action={removeCategoryShare}
              fields={{ family_id: familyId, id: r.id }}
              className="btn-ghost text-red-700"
            >
              Remove
            </ActionButton>
          </div>
        ))}
      </section>

      <section className="card divide-y divide-gray-100">
        <h2 className="px-5 py-4 font-semibold text-gray-900">Shared with you</h2>
        {withMe.length === 0 && <p className="px-5 py-4 text-sm text-gray-500">Nobody has shared a category with you yet.</p>}
        {withMe.map((r) => (
          <p key={r.id} className="px-5 py-3 text-sm">
            <span className="font-medium">{memberName(members, r.owner_member_id)}</span> shares their{" "}
            <span className="font-medium">{categoryLabel(r.category)}</span> documents
            {r.grantee_member_id ? " with you" : " with the whole family"}.
          </p>
        ))}
      </section>
    </div>
  );
}
