"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/lib/types";

export async function acceptInvite(_: ActionState, form: FormData): Promise<ActionState> {
  const token = String(form.get("token") ?? "");
  const displayName = String(form.get("display_name") ?? "").trim();
  if (!displayName || displayName.length > 60) return { error: "Enter your name (up to 60 characters)." };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("accept_invite", {
    p_token: token,
    p_display_name: displayName,
  });
  if (error) return { error: error.message };
  redirect(`/f/${data}`);
}
