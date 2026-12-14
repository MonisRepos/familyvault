"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getFamilyContext } from "@/lib/data";
import { leaveFamily } from "@/lib/leave";
import { removeFiles, storagePathsForFamily } from "@/lib/cleanup";
import type { ActionState } from "@/lib/types";

export async function renameFamily(_: ActionState, form: FormData): Promise<ActionState> {
  const familyId = String(form.get("family_id"));
  const name = String(form.get("name") ?? "").trim();
  if (!name || name.length > 80) return { error: "Enter a family name (up to 80 characters)." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("families").update({ name }).eq("id", familyId).select("id");
  if (error) return { error: error.message };
  if (!data?.length) return { error: "Only admins can rename the family." };
  revalidatePath("/", "layout");
  return { ok: "Saved." };
}

export async function updateMyName(_: ActionState, form: FormData): Promise<ActionState> {
  const familyId = String(form.get("family_id"));
  const name = String(form.get("display_name") ?? "").trim();
  const relation = String(form.get("relation") ?? "").trim() || null;
  if (!name || name.length > 60) return { error: "Enter your name (up to 60 characters)." };
  if (relation && relation.length > 40) return { error: "Relation can be up to 40 characters." };
  const { me } = await getFamilyContext(familyId);
  const supabase = await createClient();
  const { error } = await supabase
    .from("family_members")
    .update({ display_name: name, relation })
    .eq("id", me.id);
  if (error) return { error: error.message };
  revalidatePath(`/f/${familyId}`, "layout");
  return { ok: "Saved." };
}

export async function leave(_: ActionState, form: FormData): Promise<ActionState> {
  const familyId = String(form.get("family_id"));
  const { user } = await getFamilyContext(familyId);
  const err = await leaveFamily(familyId, user.id);
  if (err) return { error: err };
  revalidatePath("/", "layout");
  redirect("/home");
}

export async function deleteFamily(_: ActionState, form: FormData): Promise<ActionState> {
  const familyId = String(form.get("family_id"));
  const typed = String(form.get("confirm_name") ?? "").trim();
  const { family, isAdmin } = await getFamilyContext(familyId);
  if (!isAdmin) return { error: "Only admins can delete the family." };
  if (typed !== family.name) return { error: "Type the family name exactly to confirm." };

  const paths = await storagePathsForFamily(familyId);
  const supabase = await createClient();
  const { data, error } = await supabase.from("families").delete().eq("id", familyId).select("id");
  if (error) return { error: error.message };
  if (!data?.length) return { error: "Couldn't delete the family." };
  await removeFiles(paths);
  revalidatePath("/", "layout");
  redirect("/home");
}
