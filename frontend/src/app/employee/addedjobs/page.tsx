"use client";

import { useState } from "react";
import Link from "next/link";
import Page from "@/components/Page";
import { Alert, Empty, Loading } from "@/components/ui";
import { api, errorMessage, useApi, useToken } from "@/lib/api";
import { formatDate, formatDay, jobType, plural } from "@/lib/format";
import type { Job } from "@/lib/types";

export default function AddedJobsPage() {
  const token = useToken("employer");
  const { data, error, loading, reload } = useApi<{ jobs: Job[] }>(token ? "/jobs/my-jobs" : null, "employer");
  const [message, setMessage] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  const run = async (path: string, method: string, body?: unknown) => {
    try {
      const res = await api<{ message: string }>(path, { method, body, role: "employer" });
      setMessage({ kind: "success", text: res.message });
      reload();
    } catch (err) {
      setMessage({ kind: "error", text: errorMessage(err) });
    }
  };

  return (
    <Page role="employer" title="My jobs">
      <div className="space-y-4">
        {message && <Alert kind={message.kind}>{message.text}</Alert>}
        {error && <Alert>{error}</Alert>}
        {loading && <Loading label="Loading jobs" />}
        {data?.jobs.length === 0 && <Empty title="No jobs yet" action={<Link href="/employee/postjob" className="btn btn-primary">Post your first job</Link>}>Once you post a job, applicants are ranked against its requirements.</Empty>}
        {data?.jobs.map((job) => (
          <article key={job._id} className="card flex flex-wrap items-center gap-x-8 gap-y-4 p-5">
            <div className="min-w-[240px] flex-1">
              <h2 className="text-lg font-bold">{job.title}</h2>
              <p>{job.location}, {jobType(job.employmentStatus)}</p>
              <p className="mt-1 text-sm text-muted">
                <span className={`font-semibold ${job.isOpen ? "text-brand" : "text-bad"}`}>{job.isOpen ? "Open" : "Closed"}</span> · Posted {formatDate(job.createdAt)}{job.deadline && ` · Apply by ${formatDay(job.deadline)}`}
              </p>
            </div>
            <Link href={`/employee/applications?job=${job._id}`} className="link">{plural(job.applicationCount ?? 0, "application")}</Link>
            <div className="flex flex-wrap gap-2 sm:w-[230px]">
              <Link href={`/employee/addedjobs/${job._id}/edit`} className="btn btn-outline btn-sm">Edit</Link>
              <button onClick={() => run(`/jobs/${job._id}/open`, "PATCH", { isOpen: !job.isOpen })} className="btn btn-outline btn-sm">{job.isOpen ? "Close" : "Reopen"}</button>
              {!job.applicationCount && <button onClick={() => confirm(`Delete “${job.title}”? This cannot be undone.`) && run(`/jobs/${job._id}`, "DELETE")} className="btn btn-danger btn-sm">Delete</button>}
            </div>
          </article>
        ))}
      </div>
    </Page>
  );
}
