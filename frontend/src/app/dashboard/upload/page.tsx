"use client";

import { DragEvent, useState } from "react";
import Link from "next/link";
import { FileText, Upload } from "lucide-react";
import Page from "@/components/Page";
import { Alert } from "@/components/ui";
import { api, errorMessage, useApi, useToken } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { Cv } from "@/lib/types";

export default function UploadCVPage() {
  const token = useToken("candidate");
  const stored = useApi<{ cv: Cv | null }>(token ? "/cv/me" : null, "candidate").data?.cv;
  const [uploaded, setUploaded] = useState<Cv | null>(null);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const cv = uploaded ?? stored;

  const upload = async (file?: File) => {
    if (!file || busy) return;
    setError("");
    if (!/\.pdf$/i.test(file.name)) return setError("Please choose a PDF file.");
    if (file.size > 5 * 1024 * 1024) return setError("The file is larger than 5 MB.");
    const body = new FormData();
    body.append("cv", file);
    setBusy(true);
    try {
      setUploaded((await api<{ cv: Cv }>("/cv/upload", { method: "POST", body, role: "candidate" })).cv);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page narrow role="candidate" title="My CV" intro="Used to match you with jobs, and shown to employers you apply to.">
      <div className="space-y-6">
        {error && <Alert>{error}</Alert>}
        {uploaded && <Alert kind="success">Your CV is ready. <Link href="/user/available-jobs?sort=match" className="underline">See your best matches</Link></Alert>}

        <label
          onDragOver={(e: DragEvent) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e: DragEvent) => { e.preventDefault(); setDragging(false); upload(e.dataTransfer.files[0]); }}
          className={`flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed px-6 py-12 text-center transition-colors focus-within:border-brand ${dragging ? "border-brand bg-brand-soft" : "border-[#a9b9b1] bg-white hover:border-brand"}`}>
          <Upload className="h-8 w-8 text-brand" aria-hidden />
          <span className="mt-3 text-lg font-bold text-ink">{busy ? "Reading your CV…" : cv ? "Replace your CV" : "Choose your CV"}</span>
          <span className="mt-1">Drop a PDF here or click to browse. 5 MB at most.</span>
          <input type="file" accept="application/pdf,.pdf" disabled={busy} className="sr-only" onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ""; }} />
        </label>

        {cv && (
          <section className="card p-5 sm:p-6">
            <p className="flex items-center gap-2 text-lg font-bold text-ink"><FileText className="h-5 w-5 shrink-0 text-brand" aria-hidden /><span className="truncate">{cv.fileName}</span></p>
            <p className="text-sm text-muted">Added {formatDate(cv.updatedAt)}</p>
            <h2 className="mt-6 font-bold">Skills we recognised</h2>
            {cv.skills.length
              ? <ul className="mt-2.5 flex flex-wrap gap-2 text-sm font-medium">{cv.skills.map((s) => <li key={s} className="rounded-md bg-brand-soft px-2.5 py-1 text-brand-dark">{s}</li>)}</ul>
              : <p className="mt-1.5">None by name. Matching still uses the full text of your CV.</p>}
            <details className="mt-6">
              <summary className="link">Check the text we read from your PDF</summary>
              <pre className="mt-3 max-h-96 overflow-auto whitespace-pre-wrap rounded-lg bg-canvas p-4 font-sans text-[.9375rem]">{cv.text}</pre>
            </details>
          </section>
        )}
      </div>
    </Page>
  );
}
