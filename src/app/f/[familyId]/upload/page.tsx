import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getFamilyContext } from "@/lib/data";
import { formatBytes } from "@/lib/format";
import { UploadForm } from "./upload-form";

export const metadata: Metadata = { title: "Upload" };

export default async function UploadPage({
  params,
  searchParams,
}: {
  params: Promise<{ familyId: string }>;
  searchParams: Promise<{ for?: string }>;
}) {
  const { familyId } = await params;
  const { for: forMember } = await searchParams;
  const { family, me, manageable } = await getFamilyContext(familyId);
  const supabase = await createClient();
  const { data: used } = await supabase.rpc("family_storage_used", { fid: familyId });
  const remaining = Math.max(0, family.storage_quota_bytes - Number(used ?? 0));

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="page-title">Upload a document</h1>
      <p className="mt-1 text-sm text-gray-600">
        PDF or photo, up to 10 MB. Photos are compressed automatically. {formatBytes(remaining)} of
        family storage left.
      </p>
      <UploadForm
        familyId={familyId}
        owners={manageable.map((m) => ({
          id: m.id,
          name: m.id === me.id ? `${m.display_name} (you)` : m.display_name,
        }))}
        defaultOwner={manageable.some((m) => m.id === forMember) ? forMember! : me.id}
      />
    </div>
  );
}
