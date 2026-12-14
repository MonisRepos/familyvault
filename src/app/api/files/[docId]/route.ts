import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { BUCKET, SIGNED_URL_SECONDS } from "@/lib/constants";

/**
 * Opens a document. Permission is checked twice by the database (row-level
 * security on the document row and on the storage object); the browser then
 * gets a link that stops working after SIGNED_URL_SECONDS.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ docId: string }> }) {
  const { docId } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(docId)) return new NextResponse("Not found", { status: 404 });

  const supabase = await createClient();
  const { data: doc } = await supabase
    .from("documents")
    .select("storage_path, file_name, status")
    .eq("id", docId)
    .maybeSingle();
  if (!doc || doc.status !== "ready") return new NextResponse("Not found", { status: 404 });

  const download = request.nextUrl.searchParams.get("download") === "1";
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(doc.storage_path, SIGNED_URL_SECONDS, download ? { download: doc.file_name } : undefined);
  if (error || !data) return new NextResponse("Not found", { status: 404 });

  const res = NextResponse.redirect(data.signedUrl, 302);
  res.headers.set("Cache-Control", "private, no-store");
  res.headers.set("Referrer-Policy", "no-referrer");
  return res;
}
