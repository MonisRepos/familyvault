import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Family, Member } from "@/lib/types";

export const getUser = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return user;
});

export type Membership = Member & { families: Pick<Family, "id" | "name"> };

export const getMyMemberships = cache(async (): Promise<Membership[]> => {
  const user = await getUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("family_members")
    .select("*, families(id, name)")
    .eq("user_id", user.id)
    .order("created_at");
  if (error) throw error;
  return (data ?? []) as Membership[];
});

/**
 * Everything a family page needs. 404s if the user isn't a member
 * (RLS would hide the family anyway; this just gives a clean page).
 */
export const getFamilyContext = cache(async (familyId: string) => {
  if (!/^[0-9a-f-]{36}$/i.test(familyId)) notFound();
  const user = await getUser();
  const supabase = await createClient();

  const [{ data: family }, { data: members }] = await Promise.all([
    supabase.from("families").select("*").eq("id", familyId).maybeSingle(),
    supabase.from("family_members").select("*").eq("family_id", familyId).order("created_at"),
  ]);
  if (!family || !members) notFound();

  const me = (members as Member[]).find((m) => m.user_id === user.id);
  if (!me) notFound();

  const isAdmin = me.role === "admin";
  // Profiles this user can upload for and manage: themself + managed profiles they guard
  // (admins look after every managed profile).
  const manageable = (members as Member[]).filter(
    (m) =>
      m.id === me.id ||
      (m.user_id === null && (m.managed_by === user.id || isAdmin)),
  );

  return {
    user,
    family: family as Family,
    members: members as Member[],
    me,
    isAdmin,
    manageable,
  };
});

export function memberName(members: Member[], id: string | null) {
  if (!id) return "Everyone";
  return members.find((m) => m.id === id)?.display_name ?? "Former member";
}
