"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getFamilyContext } from "@/lib/data";
import { siteUrl } from "@/lib/site-url";
import { removeFiles, storagePathsForMembers } from "@/lib/cleanup";
import type { ActionState } from "@/lib/types";

type InviteState = (ActionState & { link?: string }) | null;

export async function createInvite(_: InviteState, form: FormData): Promise<InviteState> {
  const familyId = String(form.get("family_id"));
  const label = String(form.get("label") ?? "").trim() || null;
  const role = form.get("role") === "admin" ? "admin" : "member";
  if (label && label.length > 60) return { error: "Name can be up to 60 characters." };

  const { isAdmin, user } = await getFamilyContext(familyId);
  if (!isAdmin) return { error: "Only family admins can invite people." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("invites")
    .insert({ family_id: familyId, label, role, created_by: user.id })
    .select("token")
    .single();
  if (error) return { error: error.message };

  revalidatePath(`/f/${familyId}/members`);
  return { ok: "Invite link created. It works once and expires in 7 days.", link: `${await siteUrl()}/invite/${data.token}` };
}

export async function revokeInviteState(_: ActionState, form: FormData): Promise<ActionState> {
  const familyId = String(form.get("family_id"));
  const supabase = await createClient();
  const { error } = await supabase.from("invites").delete().eq("id", String(form.get("id"))).eq("family_id", familyId);
  if (error) return { error: error.message };
  revalidatePath(`/f/${familyId}/members`);
  return { ok: "Revoked." };
}

export async function addManagedProfile(_: ActionState, form: FormData): Promise<ActionState> {
  const familyId = String(form.get("family_id"));
  const name = String(form.get("display_name") ?? "").trim();
  const relation = String(form.get("relation") ?? "").trim() || null;
  const guardian = String(form.get("managed_by") ?? "") || null;
  if (!name || name.length > 60) return { error: "Enter a name (up to 60 characters)." };
  if (relation && relation.length > 40) return { error: "Relation can be up to 40 characters." };

  const { isAdmin, members } = await getFamilyContext(familyId);
  if (!isAdmin) return { error: "Only family admins can add profiles." };
  if (guardian && !members.some((m) => m.user_id === guardian)) return { error: "Pick a guardian from this family." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("family_members")
    .insert({ family_id: familyId, display_name: name, relation, managed_by: guardian, user_id: null });
  if (error) return { error: error.message };

  revalidatePath(`/f/${familyId}`, "layout");
  return { ok: `${name} added. You or their guardian can now upload documents for them.` };
}

export async function setRole(_: ActionState, form: FormData): Promise<ActionState> {
  const familyId = String(form.get("family_id"));
  const role = form.get("role") === "admin" ? "admin" : "member";
  const supabase = await createClient();
  // The database refuses this unless the caller is an admin, and keeps at least one admin.
  const { error } = await supabase
    .from("family_members")
    .update({ role })
    .eq("id", String(form.get("member_id")))
    .eq("family_id", familyId);
  if (error) return { error: error.message };
  revalidatePath(`/f/${familyId}`, "layout");
  return { ok: role === "admin" ? "Now an admin." : "No longer an admin." };
}

export async function setGuardian(_: ActionState, form: FormData): Promise<ActionState> {
  const familyId = String(form.get("family_id"));
  const guardian = String(form.get("managed_by") ?? "") || null;
  const supabase = await createClient();
  const { error } = await supabase
    .from("family_members")
    .update({ managed_by: guardian })
    .eq("id", String(form.get("member_id")))
    .eq("family_id", familyId)
    .is("user_id", null);
  if (error) return { error: error.message };
  revalidatePath(`/f/${familyId}`, "layout");
  return { ok: "Guardian updated." };
}

export async function updateMember(_: ActionState, form: FormData): Promise<ActionState> {
  const familyId = String(form.get("family_id"));
  const name = String(form.get("display_name") ?? "").trim();
  const relation = String(form.get("relation") ?? "").trim() || null;
  if (!name || name.length > 60) return { error: "Enter a name (up to 60 characters)." };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("family_members")
    .update({ display_name: name, relation })
    .eq("id", String(form.get("member_id")))
    .eq("family_id", familyId)
    .select("id");
  if (error) return { error: error.message };
  if (!data?.length) return { error: "You can't edit this member." };
  revalidatePath(`/f/${familyId}`, "layout");
  return { ok: "Saved." };
}

/** Admin removes someone (or a managed profile). Their documents in this family are deleted. */
export async function removeMember(_: ActionState, form: FormData): Promise<ActionState> {
  const familyId = String(form.get("family_id"));
  const memberId = String(form.get("member_id"));
  const { isAdmin, me, members } = await getFamilyContext(familyId);
  if (!isAdmin) return { error: "Only family admins can remove members." };
  if (memberId === me.id) return { error: "Use Settings → Leave family to remove yourself." };
  if (!members.some((m) => m.id === memberId)) return { error: "Member not found." };

  const paths = await storagePathsForMembers([memberId]);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("family_members")
    .delete()
    .eq("id", memberId)
    .eq("family_id", familyId)
    .select("id");
  if (error) return { error: error.message };
  if (!data?.length) return { error: "Couldn't remove this member." };
  await removeFiles(paths);
  revalidatePath(`/f/${familyId}`, "layout");
  return { ok: "Removed." };
}
