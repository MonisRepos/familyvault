"use client";

import { useActionState, useState } from "react";
import { FormMessage, SubmitButton } from "@/components/form";
import { CATEGORIES } from "@/lib/constants";
import type { DocumentRow } from "@/lib/types";
import { deleteDocument, updateDetails, updateSharing } from "./actions";

export function SharingForm({
  familyId,
  docId,
  wholeFamily,
  sharedWith,
  members,
}: {
  familyId: string;
  docId: string;
  wholeFamily: boolean;
  sharedWith: string[];
  members: { id: string; name: string; managed: boolean }[];
}) {
  const [state, action] = useActionState(updateSharing, null);
  const [family, setFamily] = useState(wholeFamily);

  return (
    <form action={action} className="card space-y-4 p-5">
      <input type="hidden" name="family_id" value={familyId} />
      <input type="hidden" name="id" value={docId} />
      <div>
        <h2 className="font-semibold text-gray-900">Who can see this</h2>
        <p className="text-sm text-gray-600">You can always see your own documents.</p>
      </div>

      <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-gray-200 p-3">
        <span>
          <span className="block text-sm font-medium">Whole family</span>
          <span className="text-xs text-gray-600">Everyone in this family, including people who join later</span>
        </span>
        <input type="checkbox" name="whole_family" checked={family} onChange={(e) => setFamily(e.target.checked)} className="size-5" />
      </label>

      {!family && members.length > 0 && (
        <fieldset>
          <legend className="label">Or only these people</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {members.map((m) => (
              <label key={m.id} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-gray-200 px-3 has-checked:border-brand-500 has-checked:bg-brand-50">
                <input type="checkbox" name="members" value={m.id} defaultChecked={sharedWith.includes(m.id)} className="size-4" />
                <span className="text-sm">
                  {m.name}
                  {m.managed && <span className="text-xs text-gray-500"> (managed, their guardian sees it)</span>}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {/* Keep individual shares when whole-family is on, so turning it off restores them. */}
      {family && sharedWith.map((id) => <input key={id} type="hidden" name="members" value={id} />)}

      <FormMessage state={state} />
      <SubmitButton>Save sharing</SubmitButton>
    </form>
  );
}

export function DetailsForm({ familyId, doc }: { familyId: string; doc: DocumentRow }) {
  const [state, action] = useActionState(updateDetails, null);
  return (
    <details className="card group">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between px-5 font-semibold text-gray-900 [&::-webkit-details-marker]:hidden">
        Edit details
        <span className="text-sm font-normal text-gray-500 group-open:hidden">Title, category, expiry, notes</span>
      </summary>
      <form action={action} className="space-y-4 border-t border-gray-100 p-5">
        <input type="hidden" name="family_id" value={familyId} />
        <input type="hidden" name="id" value={doc.id} />
        <div>
          <label htmlFor="title" className="label">Title</label>
          <input id="title" name="title" required maxLength={120} className="input" defaultValue={doc.title} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="category" className="label">Category</label>
            <select id="category" name="category" className="input" defaultValue={doc.category}>
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="expiry" className="label">Expiry date</label>
            <input id="expiry" name="expiry" type="date" className="input" defaultValue={doc.expiry_date ?? ""} />
          </div>
        </div>
        <div>
          <label htmlFor="notes" className="label">Notes</label>
          <textarea id="notes" name="notes" maxLength={1000} rows={3} className="input py-2" defaultValue={doc.notes ?? ""} />
        </div>
        <FormMessage state={state} />
        <SubmitButton>Save details</SubmitButton>
      </form>
    </details>
  );
}

export function DeleteForm({ familyId, docId }: { familyId: string; docId: string }) {
  return (
    <form action={deleteDocument} className="pt-2">
      <input type="hidden" name="family_id" value={familyId} />
      <input type="hidden" name="id" value={docId} />
      <SubmitButton
        className="btn-danger"
        pending="Deleting…"
        confirm="Delete this document permanently? This can't be undone."
      >
        Delete document
      </SubmitButton>
    </form>
  );
}
