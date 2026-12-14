"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getMyMemberships, getUser } from "@/lib/data";
import { leaveFamily } from "@/lib/leave";
import type { ActionState } from "@/lib/types";

export async function updateProfile(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await getUser();
  const name = String(form.get("full_name") ?? "").trim();
  if (name.length > 80) return { error: "Name can be up to 80 characters." };
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ full_name: name || null }).eq("id", user.id);
  if (error) return { error: error.message };
  revalidatePath("/account");
  return { ok: "Saved." };
}

/** Leaves every family (deleting the user's documents), then deletes the login itself. */
export async function deleteAccount(_: ActionState, form: FormData): Promise<ActionState> {
  if (form.get("confirm") !== "DELETE") return { error: "Type DELETE to confirm." };
  const user = await getUser();
  const memberships = await getMyMemberships();

  for (const m of memberships) {
    const err = await leaveFamily(m.family_id, user.id);
    if (err) return { error: `${m.families.name}: ${err}` };
  }

  const admin = createAdminClient();
  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) return { error: error.message };

  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
