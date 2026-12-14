export type Role = "admin" | "member";

export type Family = {
  id: string;
  name: string;
  storage_quota_bytes: number;
  created_at: string;
};

export type Member = {
  id: string;
  family_id: string;
  user_id: string | null;
  managed_by: string | null;
  display_name: string;
  relation: string | null;
  role: Role;
  created_at: string;
};

export type DocumentRow = {
  id: string;
  family_id: string;
  owner_member_id: string;
  title: string;
  category: string;
  file_name: string;
  storage_path: string;
  mime_type: string;
  size_bytes: number;
  status: "pending" | "ready";
  expiry_date: string | null;
  notes: string | null;
  shared_with_family: boolean;
  created_at: string;
  updated_at: string;
};

export type CategoryShare = {
  id: string;
  family_id: string;
  owner_member_id: string;
  category: string;
  grantee_member_id: string | null;
};

export type Invite = {
  id: string;
  token: string;
  label: string | null;
  role: Role;
  expires_at: string;
  accepted_at: string | null;
  created_at: string;
};

export type ActionState = { error?: string; ok?: string } | null;
