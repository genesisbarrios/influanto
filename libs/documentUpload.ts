// Browser side: upload a PDF and create the document row. Shared by the
// Documents tab (any PDF) and Legal Agreements (generated agreements).
export class DocumentUploadError extends Error {
  upgrade: boolean;
  constructor(message: string, upgrade = false) {
    super(message);
    this.upgrade = upgrade;
  }
}

export async function uploadDocumentPdf(file: File, title: string, kind: "upload" | "agreement" = "upload") {
  const u = await fetch("/api/documents/upload-url", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ size: file.size, kind }) });
  const ud = await u.json();
  if (!u.ok) throw new DocumentUploadError(ud.error || "Upload failed");
  const put = await fetch(ud.uploadUrl, { method: "PUT", headers: { "content-type": "application/pdf", "x-upsert": "true" }, body: file });
  if (!put.ok) throw new DocumentUploadError("Upload failed. Try again.");
  const c = await fetch("/api/documents", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title, path: ud.path }) });
  const cd = await c.json();
  if (!c.ok) throw new DocumentUploadError(cd.error || "Upload failed", !!cd.upgrade);
  return cd.data;
}
