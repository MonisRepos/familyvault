"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import imageCompression from "browser-image-compression";
import { Camera, FileUp, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { ALLOWED_MIME, BUCKET, CATEGORIES, MAX_FILE_BYTES } from "@/lib/constants";
import { formatBytes, errorMessage } from "@/lib/format";
import { createDocumentRecord, discardDocument, finalizeDocument } from "./actions";

type Owner = { id: string; name: string };

/** Shrinks phone photos (often 3–6 MB) to roughly 300–800 KB while keeping text readable. */
async function prepareFile(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.size < 400 * 1024) return file;
  const compressed = await imageCompression(file, {
    maxSizeMB: 0.8,
    maxWidthOrHeight: 2400,
    useWebWorker: true,
    fileType: "image/jpeg",
    initialQuality: 0.85,
  });
  const name = file.name.replace(/\.[^.]+$/, "") + ".jpg";
  return new File([compressed], name, { type: "image/jpeg" });
}

export function UploadForm({
  familyId,
  owners,
  defaultOwner,
}: {
  familyId: string;
  owners: Owner[];
  defaultOwner: string;
}) {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function pick(f: File | undefined) {
    setError(null);
    if (!f) return;
    if (!ALLOWED_MIME.includes(f.type)) {
      setError(
        f.type.includes("heic") || f.type.includes("heif")
          ? "HEIC photos aren't supported yet. Use \"Take photo\" or change your camera to JPG."
          : "Only PDF, JPG, PNG or WebP files are supported.",
      );
      return;
    }
    setFile(f);
    if (!title) setTitle(f.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").slice(0, 120));
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!file) return setError("Choose a file or take a photo first.");
    const form = new FormData(e.currentTarget);
    setError(null);

    try {
      setStatus("Preparing file…");
      const ready = await prepareFile(file);
      if (ready.size > MAX_FILE_BYTES) {
        setStatus(null);
        return setError(`This file is ${formatBytes(ready.size)}. The limit is 10 MB.`);
      }

      setStatus("Saving details…");
      const created = await createDocumentRecord({
        familyId,
        ownerMemberId: String(form.get("owner")),
        title: String(form.get("title")),
        category: String(form.get("category")),
        expiryDate: String(form.get("expiry") || "") || null,
        notes: String(form.get("notes") || "") || null,
        sharedWithFamily: form.get("visibility") === "family",
        fileName: ready.name,
        mimeType: ready.type,
        size: ready.size,
      });
      if (!created.ok) {
        setStatus(null);
        return setError(created.error);
      }

      setStatus("Uploading…");
      const supabase = createClient();
      const { error: uploadError } = await supabase.storage
        .from(BUCKET)
        .upload(created.data.path, ready, { contentType: ready.type, upsert: false });
      if (uploadError) {
        await discardDocument(created.data.id);
        setStatus(null);
        return setError("Upload failed: " + uploadError.message);
      }

      setStatus("Finishing…");
      const done = await finalizeDocument(familyId, created.data.id);
      if (!done.ok) {
        setStatus(null);
        return setError(done.error);
      }
      router.push(`/f/${familyId}/d/${created.data.id}?uploaded=1`);
      router.refresh();
    } catch (err) {
      setStatus(null);
      setError(errorMessage(err));
    }
  }

  const busy = status !== null;

  return (
    <form onSubmit={submit} className="card mt-5 space-y-5 p-5">
      <div>
        <span className="label">File</span>
        {file ? (
          <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-gray-50 p-3">
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium text-gray-900">{file.name}</span>
              <span className="text-xs text-gray-600">{formatBytes(file.size)}</span>
            </span>
            <button type="button" className="btn-ghost px-2" onClick={() => setFile(null)} disabled={busy} aria-label="Remove file">
              <X className="size-5" aria-hidden />
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className="btn-secondary min-h-20 flex-col" onClick={() => fileInput.current?.click()}>
              <FileUp className="size-6" aria-hidden /> Choose file
            </button>
            <button type="button" className="btn-secondary min-h-20 flex-col" onClick={() => cameraInput.current?.click()}>
              <Camera className="size-6" aria-hidden /> Take photo
            </button>
          </div>
        )}
        <input ref={fileInput} type="file" hidden accept={ALLOWED_MIME.join(",")} onChange={(e) => pick(e.target.files?.[0])} />
        <input ref={cameraInput} type="file" hidden accept="image/*" capture="environment" onChange={(e) => pick(e.target.files?.[0])} />
      </div>

      <div>
        <label htmlFor="title" className="label">Title</label>
        <input id="title" name="title" required maxLength={120} className="input" placeholder="e.g. Passport" value={title} onChange={(e) => setTitle(e.target.value)} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="owner" className="label">Whose document?</label>
          <select id="owner" name="owner" className="input" defaultValue={defaultOwner}>
            {owners.map((o) => (
              <option key={o.id} value={o.id}>{o.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="category" className="label">Category</label>
          <select id="category" name="category" className="input" defaultValue="identity">
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>{c.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="expiry" className="label">Expiry date <span className="font-normal text-gray-500">(optional)</span></label>
        <input id="expiry" name="expiry" type="date" className="input" />
      </div>

      <div>
        <label htmlFor="notes" className="label">Notes <span className="font-normal text-gray-500">(optional)</span></label>
        <textarea id="notes" name="notes" maxLength={1000} rows={2} className="input py-2" placeholder="e.g. Original is in the steel almirah" />
      </div>

      <fieldset>
        <legend className="label">Who can see it?</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-gray-200 p-3 has-checked:border-brand-500 has-checked:bg-brand-50">
            <input type="radio" name="visibility" value="private" defaultChecked className="mt-1" />
            <span>
              <span className="block text-sm font-medium">Only me</span>
              <span className="text-xs text-gray-600">Share with specific people later</span>
            </span>
          </label>
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-gray-200 p-3 has-checked:border-brand-500 has-checked:bg-brand-50">
            <input type="radio" name="visibility" value="family" className="mt-1" />
            <span>
              <span className="block text-sm font-medium">Whole family</span>
              <span className="text-xs text-gray-600">Every member can view it</span>
            </span>
          </label>
        </div>
      </fieldset>

      {error && (
        <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
      )}

      <button className="btn-primary w-full" disabled={busy}>
        {status ?? "Upload document"}
      </button>
    </form>
  );
}
