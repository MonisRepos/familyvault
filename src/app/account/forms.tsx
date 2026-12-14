"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton } from "@/components/form";
import { deleteAccount, updateProfile } from "./actions";

export function ProfileForm({ name }: { name: string }) {
  const [state, action] = useActionState(updateProfile, null);
  return (
    <form action={action} className="mt-4 space-y-3">
      <div>
        <label htmlFor="full_name" className="label">Your name</label>
        <input id="full_name" name="full_name" maxLength={80} className="input" defaultValue={name} />
      </div>
      <FormMessage state={state} />
      <SubmitButton>Save</SubmitButton>
    </form>
  );
}

export function DeleteAccountForm() {
  const [state, action] = useActionState(deleteAccount, null);
  return (
    <form action={action} className="mt-4 space-y-3">
      <div>
        <label htmlFor="confirm" className="label">Type DELETE to confirm</label>
        <input id="confirm" name="confirm" required autoComplete="off" className="input" />
      </div>
      <FormMessage state={state} />
      <SubmitButton className="btn-danger" pending="Deleting…" confirm="Permanently delete your account and all your documents? This can't be undone.">
        Delete my account
      </SubmitButton>
    </form>
  );
}
