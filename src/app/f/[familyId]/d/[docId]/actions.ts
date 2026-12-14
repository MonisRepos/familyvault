"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { BUCKET, CATEGORY_IDS, type CategoryId } from "@/lib/constants";
import type { ActionState } from "@/lib/types";

export async function updateDetails(_: ActionState, form: FormData): Promise<ActionState> {
  const familyId = String(form.get("family_id"));
  const id = String(form.get("id"));
  const title = String(form.get("title") ?? "").trim();
  const category = String(form.get("category"));
  const expiry = String(form.get("expiry") ?? "") || null;
  const notes = String(form.get("notes") ?? "").trim() || null;

  if (!title || title.length > 120) return { error: "Enter a title (up to 120 characters)." };
  if (!CATEGORY_IDS.includes(category as CategoryId)) return { error: "Pick a category." };
  if (expiry && !/^\d{4}-\d{2}-\d{2}$/.test(expiry)) return { error: "Invalid expiry date." };
  if (notes && notes.length > 1000) return { error: "Notes can be up to 1000 characters." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("documents")
    .update({ title, category, expiry_date: expiry, notes })
    .eq("id", id)
    .select("id");
  if (error) return { error: error.message };
  if (!data?.length) return { error: "You can't edit this document." };

  revalidatePath(`/f/${familyId}`, "layout");
  return { ok: "Saved." };
}

export async function updateSharing(_: ActionState, form: FormData): Promise<ActionState> {
  const familyId = String(form.get("family_id"));
  const id = String(form.get("id"));
  const wholeFamily = form.get("whole_family") === "on";
  const memberIds = form.getAll("members").map(String);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("documents")
    .update({ shared_with_family: wholeFamily })
    .eq("id", id)
    .select("id");
  if (error) return { error: error.message };
  if (!data?.length) return { error: "You can't change sharing for this document." };

  const { data: current } = await supabase.from("document_shares").select("member_id").eq("document_id", id);
  const have = new Set((current ?? []).map((r) => r.member_id as string));
  const want = new Set(memberIds);

  const toAdd = [...want].filter((m) => !have.has(m));
  const toRemove = [...have].filter((m) => !want.has(m));

  if (toAdd.length) {
    const { error } = await supabase
      .from("document_shares")
      .insert(toAdd.map((member_id) => ({ document_id: id, member_id })));
    if (error) return { error: error.message };
  }
  if (toRemove.length) {
    const { error } = await supabase
      .from("document_shares")
      .delete()
      .eq("document_id", id)
      .in("member_id", toRemove);
    if (error) return { error: error.message };
  }

  revalidatePath(`/f/${familyId}`, "layout");
  return { ok: "Sharing updated." };
}

export async function deleteDocument(form: FormData) {
  const familyId = String(form.get("family_id"));
  const id = String(form.get("id"));
  const supabase = await createClient();

  const { data: doc } = await supabase.from("documents").select("storage_path").eq("id", id).maybeSingle();
  if (doc) {
    // File first: the storage permission check looks up the document row.
    // Storage RLS only lets the owner (or guardian) remove it.
    const { data: removed } = await supabase.storage.from(BUCKET).remove([doc.storage_path]);
    if (removed?.length) {
      await supabase.from("documents").delete().eq("id", id);
    }
  }
  revalidatePath(`/f/${familyId}`, "layout");
  redirect(`/f/${familyId}`);
}
