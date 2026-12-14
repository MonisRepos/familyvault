import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getFamilyContext } from "@/lib/data";
import { formatBytes } from "@/lib/format";
import { DeleteFamilyForm, LeaveForm, MyNameForm, RenameForm } from "./forms";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage({ params }: { params: Promise<{ familyId: string }> }) {
  const { familyId } = await params;
  const { family, me, isAdmin, members } = await getFamilyContext(familyId);
  const supabase = await createClient();
  const { data: usedRaw } = await supabase.rpc("family_storage_used", { fid: familyId });
  const used = Number(usedRaw ?? 0);
  const pct = Math.min(100, Math.round((used / family.storage_quota_bytes) * 100));
  const lastPerson = members.filter((m) => m.user_id).length === 1;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="page-title">Family settings</h1>

      <section className="card p-5">
        <h2 className="font-semibold text-gray-900">Storage</h2>
        <div
          className="mt-3 h-3 overflow-hidden rounded-full bg-gray-100"
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Family storage used"
        >
          <div
            className={`h-full rounded-full ${pct > 90 ? "bg-red-500" : pct > 70 ? "bg-amber-500" : "bg-brand-600"}`}
            style={{ width: `${pct}%` }}
          />
        </div>
        <p className="mt-2 text-sm text-gray-600">
          {formatBytes(used)} of {formatBytes(family.storage_quota_bytes)} used by the whole family ({pct}%).
        </p>
      </section>

      <section className="card p-5">
        <h2 className="font-semibold text-gray-900">You in this family</h2>
        <MyNameForm familyId={familyId} name={me.display_name} relation={me.relation} />
      </section>

      {isAdmin && (
        <section className="card p-5">
          <h2 className="font-semibold text-gray-900">Family name</h2>
          <RenameForm familyId={familyId} name={family.name} />
        </section>
      )}

      <section className="card border-red-200 p-5">
        <h2 className="font-semibold text-red-800">Danger zone</h2>
        <div className="mt-3 space-y-5">
          <LeaveForm familyId={familyId} lastPerson={lastPerson} />
          {isAdmin && <DeleteFamilyForm familyId={familyId} familyName={family.name} />}
        </div>
      </section>
    </div>
  );
}
