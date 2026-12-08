"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import ApplicationRow from "@/components/ApplicationRow";
import Page from "@/components/Page";
import { Alert, Empty, Loading, statusLabel } from "@/components/ui";
import { useApi, useToken } from "@/lib/api";
import type { Application, Status } from "@/lib/types";

const STATUSES: (Status | "")[] = ["", "pending", "reviewed", "accepted", "rejected"];

function Applications() {
  const router = useRouter();
  const params = useSearchParams();
  const [job, status, sort] = ["job", "status", "sort"].map((k) => params.get(k) || "");
  const token = useToken("employer");
  const { data, error, loading } = useApi<{ applications: Application[] }>(token ? "/jobs/applications" : null, "employer");

  const set = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    router.replace(`/employee/applications?${next}`, { scroll: false });
  };

  const all = data?.applications ?? [];
  const jobs = [...new Map(all.map((a) => [a.jobId._id, a.jobId.title]))];
  const forJob = all.filter((a) => !job || a.jobId._id === job);
  const list = forJob.filter((a) => !status || a.status === status);
  if (sort !== "newest") list.sort((a, b) => (b.matchScore ?? -1) - (a.matchScore ?? -1));

  return (
    <Page role="employer" title="Applications" intro="Match scores help you decide whose CV to read first. They don’t replace reading it.">
      {error && <Alert>{error}</Alert>}
      {loading && <Loading label="Loading applications" />}
      {data && (all.length === 0 ? <Empty title="No applications yet">They will appear here as candidates apply to your jobs.</Empty> : (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-2.5">
            <div role="group" aria-label="Status" className="flex flex-wrap gap-1.5">
              {STATUSES.map((s) => (
                <button key={s} aria-pressed={status === s} onClick={() => set("status", s)} className={`btn btn-sm ${status === s ? "bg-forest text-white" : "btn-outline"}`}>
                  {s ? statusLabel(s) : "All"} <span className="tabular-nums opacity-75">{s ? forJob.filter((a) => a.status === s).length : forJob.length}</span>
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2.5 sm:ml-auto">
              <select aria-label="Job" value={job} onChange={(e) => set("job", e.target.value)} className="btn btn-outline btn-sm max-w-[240px]">
                <option value="">All jobs</option>
                {jobs.map(([id, title]) => <option key={id} value={id}>{title}</option>)}
              </select>
              <select aria-label="Order" value={sort} onChange={(e) => set("sort", e.target.value)} className="btn btn-outline btn-sm">
                <option value="">Best match first</option>
                <option value="newest">Newest first</option>
              </select>
            </div>
          </div>
          {list.length ? <div className="card divide-y divide-line overflow-hidden">{list.map((a) => <ApplicationRow key={a._id} application={a} />)}</div> : <Empty title="No applications match these filters" />}
        </>
      ))}
    </Page>
  );
}

export default function ApplicationsPage() {
  return <Suspense fallback={<Loading />}><Applications /></Suspense>;
}
