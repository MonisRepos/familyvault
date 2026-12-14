import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { BUCKET } from "@/lib/constants";

/**
 * Storage paths of all documents owned by these member profiles.
 * Uses the service role because an admin removing a member can't see that
 * member's private documents (by design). Callers MUST check permission first.
 */
export async function storagePathsForMembers(memberIds: string[]) {
  if (!memberIds.length) return [];
  const admin = createAdminClient();
  const { data, error } = await admin.from("documents").select("storage_path").in("owner_member_id", memberIds);
  if (error) throw error;
  return (data ?? []).map((d) => d.storage_path as string);
}

export async function storagePathsForFamily(familyId: string) {
  const admin = createAdminClient();
  const { data, error } = await admin.from("documents").select("storage_path").eq("family_id", familyId);
  if (error) throw error;
  return (data ?? []).map((d) => d.storage_path as string);
}

/** Removes files with the service role. Only call after the database rows are gone. */
export async function removeFiles(paths: string[]) {
  if (!paths.length) return;
  const admin = createAdminClient();
  for (let i = 0; i < paths.length; i += 100) {
    await admin.storage.from(BUCKET).remove(paths.slice(i, i + 100));
  }
}
