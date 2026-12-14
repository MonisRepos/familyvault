"use client";

import { useActionState, useState } from "react";
import { Copy, Check, Share2 } from "lucide-react";
import { FormMessage, SubmitButton } from "@/components/form";
import { addManagedProfile, createInvite, setGuardian, updateMember } from "./actions";

type Guardian = { userId: string; name: string };

export function InviteForm({ familyId }: { familyId: string }) {
  const [state, action] = useActionState(createInvite, null);
  const [copied, setCopied] = useState(false);
  const link = state?.link;

  async function copy() {
    if (!link) return;
    await navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function share() {
    if (!link) return;
    const text = `Join our family on FamilyVault: ${link}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: "FamilyVault invite", text });
      } catch {
        /* user cancelled */
      }
    } else {
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
    }
  }

  return (
    <div className="space-y-3">
      <form action={action} className="grid gap-3 sm:grid-cols-[1fr_10rem_auto] sm:items-end">
        <input type="hidden" name="family_id" value={familyId} />
        <div>
          <label htmlFor="label" className="label">Who is it for? <span className="font-normal text-gray-500">(optional)</span></label>
          <input id="label" name="label" maxLength={60} className="input" placeholder="e.g. Priya" />
        </div>
        <div>
          <label htmlFor="role" className="label">Role</label>
          <select id="role" name="role" className="input" defaultValue="member">
            <option value="member">Member</option>
            <option value="admin">Admin</option>
          </select>
        </div>
        <SubmitButton pending="Creating…">Create link</SubmitButton>
      </form>
      <FormMessage state={state} />
      {link && (
        <div className="flex flex-col gap-2 rounded-xl border border-brand-200 bg-brand-50 p-3 sm:flex-row sm:items-center">
          <code className="min-w-0 flex-1 truncate text-xs text-gray-800">{link}</code>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={copy} className="btn-secondary">
              {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
              {copied ? "Copied" : "Copy"}
            </button>
            <button type="button" onClick={share} className="btn-primary">
              <Share2 className="size-4" aria-hidden /> Share
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function AddManagedForm({
  familyId,
  guardians,
  defaultGuardian,
}: {
  familyId: string;
  guardians: Guardian[];
  defaultGuardian: string;
}) {
  const [state, action] = useActionState(addManagedProfile, null);
  return (
    <details className="group">
      <summary className="btn-secondary cursor-pointer list-none [&::-webkit-details-marker]:hidden">
        Add a managed profile
      </summary>
      <form action={action} className="mt-3 grid gap-3 sm:grid-cols-3">
        <input type="hidden" name="family_id" value={familyId} />
        <div>
          <label htmlFor="mp_name" className="label">Name</label>
          <input id="mp_name" name="display_name" required maxLength={60} className="input" placeholder="e.g. Dadi" />
        </div>
        <div>
          <label htmlFor="mp_relation" className="label">Relation <span className="font-normal text-gray-500">(optional)</span></label>
          <input id="mp_relation" name="relation" maxLength={40} className="input" placeholder="Grandmother" />
        </div>
        <div>
          <label htmlFor="mp_guardian" className="label">Guardian</label>
          <select id="mp_guardian" name="managed_by" className="input" defaultValue={defaultGuardian}>
            {guardians.map((g) => (
              <option key={g.userId} value={g.userId}>{g.name}</option>
            ))}
          </select>
        </div>
        <div className="space-y-2 sm:col-span-3">
          <FormMessage state={state} />
          <SubmitButton pending="Adding…">Add profile</SubmitButton>
        </div>
      </form>
    </details>
  );
}

export function GuardianSelect({
  familyId,
  memberId,
  current,
  guardians,
}: {
  familyId: string;
  memberId: string;
  current: string | null;
  guardians: Guardian[];
}) {
  const [state, action] = useActionState(setGuardian, null);
  return (
    <form action={action} className="flex items-end gap-2">
      <input type="hidden" name="family_id" value={familyId} />
      <input type="hidden" name="member_id" value={memberId} />
      <div className="flex-1">
        <label className="label" htmlFor={`g-${memberId}`}>Guardian</label>
        <select id={`g-${memberId}`} name="managed_by" className="input" defaultValue={current ?? ""}>
          <option value="">Family admins</option>
          {guardians.map((g) => (
            <option key={g.userId} value={g.userId}>{g.name}</option>
          ))}
        </select>
        {state?.error && <span role="alert" className="mt-1 block text-xs text-red-700">{state.error}</span>}
      </div>
      <SubmitButton className="btn-secondary">Save</SubmitButton>
    </form>
  );
}

export function EditMemberForm({
  familyId,
  memberId,
  name,
  relation,
}: {
  familyId: string;
  memberId: string;
  name: string;
  relation: string | null;
}) {
  const [state, action] = useActionState(updateMember, null);
  return (
    <form action={action} className="flex items-end gap-2">
      <input type="hidden" name="family_id" value={familyId} />
      <input type="hidden" name="member_id" value={memberId} />
      <input type="hidden" name="relation" value={relation ?? ""} />
      <div className="flex-1">
        <label className="label" htmlFor={`n-${memberId}`}>Name</label>
        <input id={`n-${memberId}`} name="display_name" required maxLength={60} className="input" defaultValue={name} />
        {state?.error && <span role="alert" className="mt-1 block text-xs text-red-700">{state.error}</span>}
      </div>
      <SubmitButton className="btn-secondary">Save</SubmitButton>
    </form>
  );
}
