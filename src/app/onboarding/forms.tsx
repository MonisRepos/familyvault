"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton } from "@/components/form";
import { createFamily, openInvite } from "./actions";

export function OnboardingForms({ defaultName }: { defaultName: string }) {
  const [createState, createAction] = useActionState(createFamily, null);
  const [joinState, joinAction] = useActionState(openInvite, null);

  return (
    <div className="mt-6 space-y-4">
      <form action={createAction} className="card space-y-4 p-5">
        <h2 className="font-semibold text-gray-900">Start a new family</h2>
        <div>
          <label htmlFor="family_name" className="label">Family name</label>
          <input id="family_name" name="family_name" required maxLength={80} className="input" placeholder="The Sharma Family" />
        </div>
        <div>
          <label htmlFor="display_name" className="label">Your name</label>
          <input id="display_name" name="display_name" required maxLength={60} className="input" defaultValue={defaultName} placeholder="Ravi" />
        </div>
        <FormMessage state={createState} />
        <SubmitButton pending="Creating…" className="btn-primary w-full sm:w-auto">Create family</SubmitButton>
      </form>

      <form action={joinAction} className="card space-y-4 p-5">
        <h2 className="font-semibold text-gray-900">Join with an invite</h2>
        <p className="text-sm text-gray-600">Paste the invite link a family admin sent you.</p>
        <input name="invite" required className="input" placeholder="https://…/invite/…" />
        <FormMessage state={joinState} />
        <SubmitButton pending="Opening…" className="btn-secondary w-full sm:w-auto">Continue</SubmitButton>
      </form>
    </div>
  );
}
