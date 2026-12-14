"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton } from "@/components/form";
import { deleteFamily, leave, renameFamily, updateMyName } from "./actions";

export function MyNameForm({ familyId, name, relation }: { familyId: string; name: string; relation: string | null }) {
  const [state, action] = useActionState(updateMyName, null);
  return (
    <form action={action} className="mt-3 space-y-3">
      <input type="hidden" name="family_id" value={familyId} />
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="display_name" className="label">Your name</label>
          <input id="display_name" name="display_name" required maxLength={60} className="input" defaultValue={name} />
        </div>
        <div>
          <label htmlFor="relation" className="label">Relation <span className="font-normal text-gray-500">(optional)</span></label>
          <input id="relation" name="relation" maxLength={40} className="input" defaultValue={relation ?? ""} placeholder="e.g. Father" />
        </div>
      </div>
      <FormMessage state={state} />
      <SubmitButton>Save</SubmitButton>
    </form>
  );
}

export function RenameForm({ familyId, name }: { familyId: string; name: string }) {
  const [state, action] = useActionState(renameFamily, null);
  return (
    <form action={action} className="mt-3 space-y-3">
      <input type="hidden" name="family_id" value={familyId} />
      <input name="name" required maxLength={80} className="input" defaultValue={name} aria-label="Family name" />
      <FormMessage state={state} />
      <SubmitButton>Save</SubmitButton>
    </form>
  );
}

export function LeaveForm({ familyId, lastPerson }: { familyId: string; lastPerson: boolean }) {
  const [state, action] = useActionState(leave, null);
  const warning = lastPerson
    ? "You're the only person in this family. Leaving deletes the family and every document in it, including managed profiles. This can't be undone."
    : "Your documents in this family will be permanently deleted. This can't be undone.";
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="family_id" value={familyId} />
      <p className="text-sm text-gray-700"><strong>Leave family.</strong> {warning}</p>
      <FormMessage state={state} />
      <SubmitButton className="btn-danger" pending="Leaving…" confirm={`Leave this family? ${warning}`}>
        Leave family
      </SubmitButton>
    </form>
  );
}

export function DeleteFamilyForm({ familyId, familyName }: { familyId: string; familyName: string }) {
  const [state, action] = useActionState(deleteFamily, null);
  return (
    <form action={action} className="space-y-2 border-t border-red-100 pt-5">
      <input type="hidden" name="family_id" value={familyId} />
      <p className="text-sm text-gray-700">
        <strong>Delete family.</strong> Removes everyone and permanently deletes every document in this
        family. Type <strong>{familyName}</strong> to confirm.
      </p>
      <input name="confirm_name" required className="input" autoComplete="off" aria-label="Type the family name to confirm" />
      <FormMessage state={state} />
      <SubmitButton className="btn-danger" pending="Deleting…" confirm="Permanently delete this family and all its documents?">
        Delete family
      </SubmitButton>
    </form>
  );
}
