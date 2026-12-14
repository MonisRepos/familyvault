"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { CATEGORY_IDS } from "@/lib/constants";
import type { ActionState } from "@/lib/types";

export async function addCategoryShare(_: ActionState, form: FormData): Promise<ActionState> {
  const familyId = String(form.get("family_id"));
  const owner = String(form.get("owner"));
  const category = String(form.get("category"));
  const grantee = String(form.get("grantee") ?? "");
  if (category !== "all" && !CATEGORY_IDS.includes(category as never)) return { error: "Pick a category." };
  if (grantee && grantee === owner) return { error: "Pick someone else to share with." };

  const supabase = await createClient();
  const { error } = await supabase.from("category_shares").insert({
    family_id: familyId,
    owner_member_id: owner,
    category,
    grantee_member_id: grantee || null,
  });
  if (error) {
    if (error.code === "23505") return { error: "That rule already exists." };
    return { error: error.message };
  }
  revalidatePath(`/f/${familyId}`, "layout");
  return { ok: "Sharing rule added." };
}

export async function removeCategoryShare(_: ActionState, form: FormData): Promise<ActionState> {
  const familyId = String(form.get("family_id"));
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("category_shares")
    .delete()
    .eq("id", String(form.get("id")))
    .eq("family_id", familyId)
    .select("id");
  if (error) return { error: error.message };
  if (!data?.length) return { error: "You can't remove this rule." };
  revalidatePath(`/f/${familyId}`, "layout");
  return { ok: "Removed." };
}
