"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/lib/types";

export async function createFamily(_: ActionState, form: FormData): Promise<ActionState> {
  const name = String(form.get("family_name") ?? "").trim();
  const displayName = String(form.get("display_name") ?? "").trim();
  if (!name || name.length > 80) return { error: "Enter a family name (up to 80 characters)." };
  if (!displayName || displayName.length > 60) return { error: "Enter your name (up to 60 characters)." };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_family", {
    p_name: name,
    p_display_name: displayName,
  });
  if (error) return { error: error.message };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) {
    await supabase.from("profiles").update({ full_name: displayName }).eq("id", user.id).is("full_name", null);
  }
  redirect(`/f/${data}`);
}

/** Accepts a pasted invite link or the bare token. */
export async function openInvite(_: ActionState, form: FormData): Promise<ActionState> {
  const raw = String(form.get("invite") ?? "").trim();
  const match = raw.match(/([a-f0-9]{64})/i);
  if (!match) return { error: "That doesn't look like a FamilyVault invite link." };
  redirect(`/invite/${match[1].toLowerCase()}`);
}
