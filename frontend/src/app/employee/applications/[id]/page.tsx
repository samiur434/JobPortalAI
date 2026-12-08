"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Mail, Phone, Sparkles } from "lucide-react";
import { MatchRing, RequirementList, SkillTags } from "@/components/Match";
import Page from "@/components/Page";
import { Alert, Loading, StatusBadge } from "@/components/ui";
import { api, errorMessage, useApi, useToken } from "@/lib/api";
import { formatDate, matchLabel } from "@/lib/format";
import type { Job, Match, Status } from "@/lib/types";

interface Analysis {
  status: Status;
  appliedAt: string;
  job: Job;
  applicant: { name: string; email: string; phone: string };
  cvText: string | null;
  match: Match | null;
  summary: { text: string; model: string | null } | null;
}

export default function ApplicationDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const token = useToken("employer");
  const { data, error, loading } = useApi<Analysis>(token ? `/jobs/application/${id}/analysis` : null, "employer");
  const [changed, setChanged] = useState<Status | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const status = changed ?? data?.status;

  const update = async (next: Status) => {
    if (next !== "reviewed" && !confirm(`Mark ${data!.applicant.name} as ${next === "accepted" ? "accepted" : "not selected"}? The candidate will see this and may be emailed.`)) return;
    setBusy(true);
    setActionError("");
    try {
      await api(`/jobs/application/${id}/status`, { method: "PUT", body: { status: next }, role: "employer" });
      setChanged(next);
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page role="employer" title={data?.applicant.name ?? "Application"}
      intro={data && <>Applied for <strong className="text-ink">{data.job.title}</strong> on {formatDate(data.appliedAt)}</>}
      action={<Link href="/employee/applications" className="link flex items-center gap-1.5"><ArrowLeft className="h-4 w-4" aria-hidden /> All applications</Link>}>
      {error && <Alert>{error}</Alert>}
      {loading && <Loading label="Comparing the CV with your requirements" />}
      {data && status && (
        <div className="grid items-start gap-6 lg:grid-cols-[1fr_320px]">
          <div className="min-w-0 space-y-6">
            {data.match ? (
              <section className="card p-5 sm:p-7">
                <div className="flex flex-wrap items-center gap-5 sm:flex-nowrap sm:gap-7">
                  <MatchRing score={data.match.score} size={112} />
                  <div className="min-w-0">
                    <h2 className="text-xl font-bold">{matchLabel(data.match.score)}</h2>
                    {data.summary && (
                      <>
                        <p className="mt-1.5 text-[1.0625rem] leading-relaxed">{data.summary.text}</p>
                        <p className="mt-2 flex items-center gap-1.5 text-sm text-muted">
                          {data.summary.model ? <><Sparkles className="h-4 w-4 shrink-0" aria-hidden /> Written by AI from the evidence below. Check it before you decide.</> : "Automatic summary of the evidence below."}
                        </p>
                      </>
                    )}
                  </div>
                </div>
                <h3 className="mb-4 mt-8 text-lg font-bold">Your requirements, checked against the CV</h3>
                <RequirementList match={data.match} />
                <div className="mt-6"><SkillTags match={data.match} /></div>
              </section>
            ) : (
              <Alert kind="info">{data.cvText ? "Matching is not available right now. Please try again later." : "This candidate has not uploaded a CV, so there is nothing to compare."}</Alert>
            )}
            {data.cvText && (
              <section className="card p-5 sm:p-7">
                <h2 className="mb-3 text-lg font-bold">CV text</h2>
                <pre className="max-h-[560px] overflow-auto whitespace-pre-wrap font-sans text-[.9375rem] leading-relaxed">{data.cvText}</pre>
              </section>
            )}
          </div>

          <aside className="card space-y-5 p-5 lg:sticky lg:top-[84px]">
            <StatusBadge status={status} />
            {actionError && <Alert>{actionError}</Alert>}
            <div className="grid gap-2.5">
              <button disabled={busy || status === "accepted"} onClick={() => update("accepted")} className="btn btn-primary">Accept</button>
              <button disabled={busy || status !== "pending"} onClick={() => update("reviewed")} className="btn btn-outline">Mark as reviewed</button>
              <button disabled={busy || status === "rejected"} onClick={() => update("rejected")} className="btn btn-danger">Not selected</button>
            </div>
            <div className="space-y-2.5 border-t border-line pt-5">
              <a href={`mailto:${data.applicant.email}`} className="link flex items-center gap-2 break-all"><Mail className="h-4 w-4 shrink-0" aria-hidden />{data.applicant.email}</a>
              {data.applicant.phone && <a href={`tel:${data.applicant.phone.replace(/\s/g, "")}`} className="link flex items-center gap-2"><Phone className="h-4 w-4 shrink-0" aria-hidden />{data.applicant.phone}</a>}
            </div>
          </aside>
        </div>
      )}
    </Page>
  );
}
