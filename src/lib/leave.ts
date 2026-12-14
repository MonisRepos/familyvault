import "server-only";
import { createClient } from "@/lib/supabase/server";
import { removeFiles, storagePathsForFamily, storagePathsForMembers } from "@/lib/cleanup";

/**
 * Removes the signed-in user from a family and permanently deletes their
 * documents there. If they're the last person in it, the whole family
 * (including managed profiles) is deleted.
 * Returns an error message, or null on success.
 */
export async function leaveFamily(familyId: string, userId: string): Promise<string | null> {
  const supabase = await createClient();
  const { data: members, error } = await supabase
    .from("family_members")
    .select("id, user_id, role")
    .eq("family_id", familyId);
  if (error) return error.message;

  const me = members?.find((m) => m.user_id === userId);
  if (!me) return null; // already gone
  const otherPeople = (members ?? []).filter((m) => m.user_id && m.user_id !== userId);

  if (otherPeople.length === 0) {
    const paths = await storagePathsForFamily(familyId);
    const { data, error } = await supabase.from("families").delete().eq("id", familyId).select("id");
    if (error) return error.message;
    if (!data?.length) return "Couldn't delete the family.";
    await removeFiles(paths);
    return null;
  }

  if (me.role === "admin" && !otherPeople.some((m) => m.role === "admin")) {
    return "You're the only admin. Make someone else an admin on the Members page before leaving.";
  }

  const paths = await storagePathsForMembers([me.id]);
  const { data, error: delError } = await supabase
    .from("family_members")
    .delete()
    .eq("id", me.id)
    .select("id");
  if (delError) return delError.message;
  if (!data?.length) return "Couldn't leave the family.";
  await removeFiles(paths);
  return null;
}
