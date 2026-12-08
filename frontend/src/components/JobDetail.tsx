"use client";

import { useState } from "react";
import Link from "next/link";
import { Bookmark, CircleCheck } from "lucide-react";
import { api, errorMessage, loginUrl, useApi, useToken } from "@/lib/api";
import { formatDay, jobType, matchLabel, plural, toLines } from "@/lib/format";
import type { Job, Match } from "@/lib/types";
import { MatchRing, RequirementList, SkillTags } from "./Match";
import { Alert, CompanyMark, Loading } from "./ui";

const Lines = ({ text }: { text: string }) => {
  const lines = toLines(text);
  return lines.length > 1
    ? <ul className="list-disc space-y-1.5 pl-5 marker:text-brand">{lines.map((l, i) => <li key={i}>{l}</li>)}</ul>
    : <p className="whitespace-pre-wrap">{text}</p>;
};

const limited = (value?: string) => value && value.toLowerCase() !== "any";

export default function JobDetail({ job, applied, onApplied, saved, onToggleSave }: {
  job: Job; applied: boolean; onApplied: () => void; saved: boolean; onToggleSave: () => void;
}) {
  const token = useToken("candidate");
  const { data, loading, error: matchError } = useApi<{ hasCv: boolean; match: Match | null }>(token ? `/jobs/${job._id}/match` : null, "candidate");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const login = loginUrl("candidate", `/user/available-jobs?job=${job._id}`);

  const apply = async () => {
    setBusy(true);
    setError("");
    try {
      await api("/jobs/apply", { method: "POST", body: { jobId: job._id }, role: "candidate" });
      onApplied();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const facts: [string, string][] = [
    ["Salary", job.salary],
    ["Experience", job.experience],
    ["Job type", jobType(job.employmentStatus)],
    ["Workplace", job.jobLocation],
    ["Vacancies", String(job.vacancy)],
    ["Apply by", job.deadline ? formatDay(job.deadline) : "No closing date"],
  ];
  if (limited(job.age)) facts.push(["Age", job.age]);
  if (limited(job.gender)) facts.push(["Gender", job.gender]);

  return (
    <article>
      <div className="border-b border-line p-5 sm:p-7">
        <div className="flex items-start gap-4">
          <CompanyMark name={job.company} size={56} />
          <div className="min-w-0">
            <h2 className="text-2xl font-extrabold leading-tight tracking-tight">{job.title}</h2>
            <p className="mt-1 font-medium">{job.company}, {job.location}</p>
          </div>
        </div>
        <div className="mt-5 flex flex-wrap gap-2.5">
          {applied ? (
            <Link href="/dashboard/applications" className="btn bg-brand-soft text-brand-dark"><CircleCheck className="h-5 w-5" aria-hidden /> Applied. See status</Link>
          ) : !job.isOpen ? (
            <span className="btn bg-canvas text-muted">No longer accepting applications</span>
          ) : !token ? (
            <Link href={login} className="btn btn-primary">Log in to apply</Link>
          ) : data && !data.hasCv ? (
            <Link href="/dashboard/upload" className="btn btn-primary">Add your CV to apply</Link>
          ) : (
            <button onClick={apply} disabled={busy || loading} className="btn btn-primary">{busy ? "Sending…" : "Apply with my CV"}</button>
          )}
          <button onClick={onToggleSave} aria-pressed={saved} className="btn btn-outline"><Bookmark className={`h-[18px] w-[18px] ${saved ? "fill-brand text-brand" : ""}`} aria-hidden /> {saved ? "Saved" : "Save"}</button>
        </div>
        {error && <div className="mt-4"><Alert>{error}</Alert></div>}
      </div>

      <div className="space-y-8 p-5 sm:p-7">
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">
          {facts.map(([k, v]) => <div key={k}><dt className="text-sm text-muted">{k}</dt><dd className="font-semibold text-ink first-letter:uppercase">{v}</dd></div>)}
        </dl>

        <section className="rounded-xl border border-line p-5">
          <h3 className="text-lg font-bold">How your CV matches</h3>
          {token === null && <p className="mt-1.5"><Link href={login} className="link">Log in</Link> and add your CV to see which requirements you meet.</p>}
          {token && loading && <Loading label="Comparing your CV" />}
          {matchError && <div className="mt-3"><Alert>{matchError}</Alert></div>}
          {data && !data.hasCv && <p className="mt-1.5"><Link href="/dashboard/upload" className="link">Upload your CV</Link> to see which requirements you meet.</p>}
          {data?.hasCv && !data.match && <p className="mt-1.5">Matching is not available right now. You can still apply.</p>}
          {data?.match && (
            <div className="mt-4 space-y-5">
              <div className="flex items-center gap-4">
                <MatchRing score={data.match.score} size={80} />
                <div>
                  <p className="text-lg font-bold text-ink">{matchLabel(data.match.score)}</p>
                  <p>{data.match.requirements.filter((r) => r.status === "met").length} of {plural(data.match.requirements.length, "requirement")} clearly met</p>
                </div>
              </div>
              <SkillTags match={data.match} />
              <RequirementList match={data.match} />
              <p className="text-sm text-muted">An automatic estimate from the text of your CV. It can miss things, so use your own judgement.</p>
            </div>
          )}
        </section>

        {/* The match list above already shows each requirement */}
        {!data?.match && <section><h3 className="mb-2.5 text-lg font-bold">Requirements</h3><Lines text={job.requirements} /></section>}
        <section><h3 className="mb-2.5 text-lg font-bold">Responsibilities</h3><Lines text={job.responsibilities} /></section>
        <section><h3 className="mb-2.5 text-lg font-bold">About {job.company}</h3><Lines text={job.companyInfo} /></section>
      </div>
    </article>
  );
}
