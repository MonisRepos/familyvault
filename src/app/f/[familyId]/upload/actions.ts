"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { ALLOWED_MIME, BUCKET, CATEGORY_IDS, MAX_FILE_BYTES, type CategoryId } from "@/lib/constants";

type NewDocument = {
  familyId: string;
  ownerMemberId: string;
  title: string;
  category: string;
  expiryDate: string | null;
  notes: string | null;
  sharedWithFamily: boolean;
  fileName: string;
  mimeType: string;
  size: number;
};

type Result<T> = { ok: true; data: T } | { ok: false; error: string };

/** Step 1: create the document record. Returns the storage path the browser uploads to. */
export async function createDocumentRecord(
  input: NewDocument,
): Promise<Result<{ id: string; path: string }>> {
  const title = input.title.trim();
  if (!title || title.length > 120) return { ok: false, error: "Enter a title (up to 120 characters)." };
  if (!CATEGORY_IDS.includes(input.category as CategoryId)) return { ok: false, error: "Pick a category." };
  if (!ALLOWED_MIME.includes(input.mimeType)) return { ok: false, error: "Only PDF, JPG, PNG or WebP files are supported." };
  if (!(input.size > 0) || input.size > MAX_FILE_BYTES) return { ok: false, error: "Files must be 10 MB or smaller." };
  if (input.expiryDate && !/^\d{4}-\d{2}-\d{2}$/.test(input.expiryDate)) return { ok: false, error: "Invalid expiry date." };
  const notes = input.notes?.trim() || null;
  if (notes && notes.length > 1000) return { ok: false, error: "Notes can be up to 1000 characters." };

  const supabase = await createClient();

  const { data: fits } = await supabase.rpc("check_quota", { fid: input.familyId, p_size: input.size });
  if (!fits) return { ok: false, error: "Your family's storage is full. Delete some documents to make room." };

  const fileName = input.fileName.slice(-150) || "document";
  const { data, error } = await supabase
    .from("documents")
    .insert({
      family_id: input.familyId,
      owner_member_id: input.ownerMemberId,
      title,
      category: input.category,
      expiry_date: input.expiryDate || null,
      notes,
      shared_with_family: input.sharedWithFamily,
      file_name: fileName,
      mime_type: input.mimeType,
      size_bytes: input.size,
      storage_path: "set-by-database", // the database trigger sets the real path
    })
    .select("id, storage_path")
    .single();

  if (error) return { ok: false, error: "Couldn't save the document. " + error.message };
  return { ok: true, data: { id: data.id, path: data.storage_path } };
}

/** Step 3: confirm the upload; the database checks the real file size and the quota. */
export async function finalizeDocument(familyId: string, id: string): Promise<Result<null>> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("finalize_document", { p_id: id });
  if (error) {
    await discardDocument(id);
    return { ok: false, error: error.message };
  }
  revalidatePath(`/f/${familyId}`);
  return { ok: true, data: null };
}

/** Clean up after a failed upload. */
export async function discardDocument(id: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("documents").select("storage_path").eq("id", id).maybeSingle();
  if (data) {
    await supabase.storage.from(BUCKET).remove([data.storage_path]);
    await supabase.from("documents").delete().eq("id", id);
  }
}
