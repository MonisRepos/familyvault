import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Download, ExternalLink, FileText } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getFamilyContext, memberName } from "@/lib/data";
import { categoryLabel } from "@/lib/constants";
import { expiryState, formatBytes, formatDate } from "@/lib/format";
import type { DocumentRow } from "@/lib/types";
import { DetailsForm, SharingForm, DeleteForm } from "./forms";

export const metadata: Metadata = { title: "Document" };

export default async function DocumentPage({
  params,
  searchParams,
}: {
  params: Promise<{ familyId: string; docId: string }>;
  searchParams: Promise<{ uploaded?: string }>;
}) {
  const { familyId, docId } = await params;
  const { uploaded } = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(docId)) notFound();

  const { members, manageable } = await getFamilyContext(familyId);
  const supabase = await createClient();
  const { data } = await supabase
    .from("documents")
    .select("*")
    .eq("id", docId)
    .eq("family_id", familyId)
    .maybeSingle();
  if (!data) notFound();
  const doc = data as DocumentRow;

  const canManage = manageable.some((m) => m.id === doc.owner_member_id);
  let sharedWith: string[] = [];
  if (canManage) {
    const { data: shares } = await supabase.from("document_shares").select("member_id").eq("document_id", doc.id);
    sharedWith = (shares ?? []).map((s) => s.member_id as string);
  }

  const fileUrl = `/api/files/${doc.id}`;
  const isImage = doc.mime_type.startsWith("image/");
  const expiry = expiryState(doc.expiry_date);

  return (
    <div className="mx-auto max-w-3xl">
      <Link href={`/f/${familyId}`} className="btn-ghost -ml-3 px-3">
        <ArrowLeft className="size-4" aria-hidden /> Documents
      </Link>

      {uploaded && (
        <p role="status" className="mt-2 rounded-xl bg-green-50 px-3 py-2 text-sm text-green-800">
          Uploaded. {doc.shared_with_family ? "Your whole family can see it." : "Only you can see it until you share it below."}
        </p>
      )}

      <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="page-title break-words">{doc.title}</h1>
          <p className="mt-1 text-sm text-gray-600">
            {memberName(members, doc.owner_member_id)} · {categoryLabel(doc.category)} · {formatBytes(doc.size_bytes)}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <a href={fileUrl} target="_blank" rel="noopener noreferrer" className="btn-primary">
            <ExternalLink className="size-4" aria-hidden /> Open
          </a>
          <a href={`${fileUrl}?download=1`} className="btn-secondary">
            <Download className="size-4" aria-hidden /> Download
          </a>
        </div>
      </div>

      <div className="card mt-4 overflow-hidden">
        {isImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={fileUrl} alt={doc.title} className="max-h-[70vh] w-full bg-gray-100 object-contain" />
        ) : (
          <a href={fileUrl} target="_blank" rel="noopener noreferrer" className="flex flex-col items-center gap-2 p-10 text-gray-600 hover:bg-gray-50">
            <FileText className="size-12 text-gray-300" aria-hidden />
            <span className="text-sm">{doc.file_name}</span>
            <span className="text-sm font-medium text-brand-700">Tap to open PDF</span>
          </a>
        )}
      </div>

      <dl className="card mt-4 grid gap-4 p-5 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-gray-500">Expiry</dt>
          <dd className={`mt-0.5 font-medium ${expiry === "expired" ? "text-red-700" : expiry === "soon" ? "text-amber-700" : "text-gray-900"}`}>
            {doc.expiry_date ? `${formatDate(doc.expiry_date)}${expiry === "expired" ? " (expired)" : ""}` : "None"}
          </dd>
        </div>
        <div>
          <dt className="text-gray-500">Added</dt>
          <dd className="mt-0.5 font-medium text-gray-900">{formatDate(doc.created_at)}</dd>
        </div>
        {doc.notes && (
          <div className="sm:col-span-2">
            <dt className="text-gray-500">Notes</dt>
            <dd className="mt-0.5 whitespace-pre-wrap text-gray-900">{doc.notes}</dd>
          </div>
        )}
      </dl>

      {canManage ? (
        <div className="mt-6 space-y-4">
          <SharingForm
            familyId={familyId}
            docId={doc.id}
            wholeFamily={doc.shared_with_family}
            sharedWith={sharedWith}
            members={members
              .filter((m) => m.id !== doc.owner_member_id)
              .map((m) => ({ id: m.id, name: m.display_name, managed: m.user_id === null }))}
          />
          <DetailsForm familyId={familyId} doc={doc} />
          <DeleteForm familyId={familyId} docId={doc.id} />
        </div>
      ) : (
        <p className="mt-6 text-sm text-gray-600">
          {memberName(members, doc.owner_member_id)} shared this with you. Only they can change or delete it.
        </p>
      )}
    </div>
  );
}
