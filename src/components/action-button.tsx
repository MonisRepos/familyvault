"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/form";
import type { ActionState } from "@/lib/types";

/** A one-button form for small actions (make admin, remove, revoke) with inline errors. */
export function ActionButton({
  action,
  fields,
  children,
  className = "btn-secondary",
  pending,
  confirm,
}: {
  action: (state: ActionState, form: FormData) => Promise<ActionState>;
  fields: Record<string, string>;
  children: React.ReactNode;
  className?: string;
  pending?: string;
  confirm?: string;
}) {
  const [state, formAction] = useActionState(action, null);
  return (
    <form action={formAction} className="inline-flex flex-col items-start">
      {Object.entries(fields).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <SubmitButton className={className} pending={pending ?? "…"} confirm={confirm}>
        {children}
      </SubmitButton>
      {state?.error && <span role="alert" className="mt-1 text-xs text-red-700">{state.error}</span>}
    </form>
  );
}
