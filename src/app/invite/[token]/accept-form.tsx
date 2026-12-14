"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton } from "@/components/form";
import { acceptInvite } from "./actions";

export function AcceptInviteForm({ token, defaultName }: { token: string; defaultName: string }) {
  const [state, action] = useActionState(acceptInvite, null);
  return (
    <form action={action} className="mt-5 space-y-3">
      <input type="hidden" name="token" value={token} />
      <div>
        <label htmlFor="display_name" className="label">Your name in this family</label>
        <input id="display_name" name="display_name" required maxLength={60} className="input" defaultValue={defaultName} />
      </div>
      <FormMessage state={state} />
      <SubmitButton pending="Joining…" className="btn-primary w-full">Join family</SubmitButton>
    </form>
  );
}
