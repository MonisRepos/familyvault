import Link from "next/link";
import type { Metadata } from "next";
import { FileText, Image as ImageIcon, Lock, Users, Upload, Search, AlertTriangle } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getFamilyContext, memberName } from "@/lib/data";
import { CATEGORIES, categoryLabel } from "@/lib/constants";
import { expiryState, formatDate } from "@/lib/format";
import type { DocumentRow } from "@/lib/types";

export const metadata: Metadata = { title: "Documents" };

type Search = { q?: string; cat?: string; who?: string };

export default async function DocumentsPage({
  params,
  searchParams,
}: {
  params: Promise<{ familyId: string }>;
  searchParams: Promise<Search>;
}) {
  const { familyId } = await params;
  const sp = await searchParams;
  const { members, manageable } = await getFamilyContext(familyId);
  const supabase = await createClient();

  // RLS returns only documents this user is allowed to see.
  let query = supabase
    .from("documents")
    .select("*")
    .eq("family_id", familyId)
    .eq("status", "ready")
    .order("created_at", { ascending: false })
    .limit(500);

  if (sp.cat && CATEGORIES.some((c) => c.id === sp.cat)) query = query.eq("category", sp.cat);
  if (sp.who && members.some((m) => m.id === sp.who)) query = query.eq("owner_member_id", sp.who);
  const q = sp.q?.trim().slice(0, 80);
  if (q) query = query.ilike("title", `%${q.replace(/[%_\\]/g, "\\$&")}%`);

  const { data, error } = await query;
  if (error) throw error;
  const docs = (data ?? []) as DocumentRow[];

  const mine = new Set(manageable.map((m) => m.id));
  const hasFilters = Boolean(q || sp.cat || sp.who);

  const link = (patch: Partial<Search>) => {
    const next = new URLSearchParams();
    const merged = { ...sp, ...patch };
    for (const [k, v] of Object.entries(merged)) if (v) next.set(k, v);
    const s = next.toString();
    return `/f/${familyId}${s ? `?${s}` : ""}`;
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <h1 className="page-title">Documents</h1>
        <Link href={`/f/${familyId}/upload`} className="btn-primary hidden md:inline-flex">
          <Upload className="size-4" aria-hidden /> Upload
        </Link>
      </div>

      <form className="mt-4 flex flex-col gap-2 sm:flex-row" role="search">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-gray-400" aria-hidden />
          <input
            name="q"
            defaultValue={q}
            className="input pl-9"
            placeholder="Search by title, e.g. passport"
            aria-label="Search documents"
          />
        </div>
        <select name="who" defaultValue={sp.who ?? ""} className="input sm:w-48" aria-label="Whose documents">
          <option value="">Everyone</option>
          {members.map((m) => (
            <option key={m.id} value={m.id}>{m.display_name}</option>
          ))}
        </select>
        {sp.cat && <input type="hidden" name="cat" value={sp.cat} />}
        <button className="btn-secondary">Search</button>
      </form>

      <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        <Chip href={link({ cat: undefined })} active={!sp.cat}>All</Chip>
        {CATEGORIES.map((c) => (
          <Chip key={c.id} href={link({ cat: c.id })} active={sp.cat === c.id}>{c.label}</Chip>
        ))}
      </div>

      {docs.length === 0 ? (
        <div className="card mt-6 p-8 text-center">
          <FileText className="mx-auto size-10 text-gray-300" aria-hidden />
          <p className="mt-3 font-medium text-gray-900">
            {hasFilters ? "No documents match" : "No documents yet"}
          </p>
          <p className="mt-1 text-sm text-gray-600">
            {hasFilters
              ? "Try a different search or category."
              : "Upload your first document. Only you will see it until you share it."}
          </p>
          {hasFilters ? (
            <Link href={`/f/${familyId}`} className="btn-secondary mt-4">Clear filters</Link>
          ) : (
            <Link href={`/f/${familyId}/upload`} className="btn-primary mt-4">Upload a document</Link>
          )}
        </div>
      ) : (
        <ul className="mt-4 grid gap-2 lg:grid-cols-2">
          {docs.map((d) => {
            const expiry = expiryState(d.expiry_date);
            const own = mine.has(d.owner_member_id);
            return (
              <li key={d.id}>
                <Link
                  href={`/f/${familyId}/d/${d.id}`}
                  className="card flex items-center gap-3 p-3 transition hover:border-brand-200 hover:bg-brand-50/40"
                >
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-gray-100 text-gray-600">
                    {d.mime_type.startsWith("image/") ? (
                      <ImageIcon className="size-5" aria-hidden />
                    ) : (
                      <FileText className="size-5" aria-hidden />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium text-gray-900">{d.title}</span>
                    <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-gray-600">
                      <span>{memberName(members, d.owner_member_id)}</span>
                      <span aria-hidden>·</span>
                      <span>{categoryLabel(d.category)}</span>
                      {expiry && (
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium ${
                            expiry === "expired" ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-800"
                          }`}
                        >
                          <AlertTriangle className="size-3" aria-hidden />
                          {expiry === "expired" ? "Expired" : "Expires"} {formatDate(d.expiry_date)}
                        </span>
                      )}
                    </span>
                  </span>
                  {own && (
                    <span className="shrink-0 text-gray-400" title={d.shared_with_family ? "Shared with family" : "Private or shared with some"}>
                      {d.shared_with_family ? <Users className="size-4" aria-label="Shared with family" /> : <Lock className="size-4" aria-label="Private or limited sharing" />}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function Chip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "true" : undefined}
      className={`inline-flex min-h-9 shrink-0 items-center rounded-full border px-3 text-sm ${
        active
          ? "border-brand-600 bg-brand-600 text-white"
          : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
      }`}
    >
      {children}
    </Link>
  );
}
