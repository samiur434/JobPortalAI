"use client";

import Link from "next/link";
import { Check, X } from "lucide-react";
import Page from "@/components/Page";
import { Alert, CompanyMark, Empty, Loading } from "@/components/ui";
import { useApi, useToken } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { MyApplication, Status } from "@/lib/types";

/** Sent, reviewed, decision. A decision implies the review step is done. */
function Progress({ status }: { status: Status }) {
  const done = { pending: 1, reviewed: 2, accepted: 3, rejected: 3 }[status];
  const steps = ["Sent", "Reviewed", status === "accepted" ? "Accepted" : status === "rejected" ? "Not selected" : "Decision"];
  return (
    <ol className="mt-5 grid max-w-xl grid-cols-[2fr_2fr_1fr]">
      {steps.map((label, i) => {
        const reached = i < done;
        const rejected = i === 2 && status === "rejected";
        return (
          <li key={label} aria-current={i === done - 1 ? "step" : undefined} className="relative text-sm">
            {i < 2 && <span aria-hidden className={`absolute left-6 right-0 top-[11px] h-0.5 ${i + 1 < done ? "bg-brand" : "bg-line"}`} />}
            <span aria-hidden className={`relative grid h-6 w-6 place-items-center rounded-full ${rejected ? "bg-bad text-white" : reached ? "bg-brand text-white" : "border-2 border-line bg-white"}`}>
              {rejected ? <X className="h-3.5 w-3.5" strokeWidth={3} /> : reached && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
            </span>
            <span className={`mt-1.5 block whitespace-nowrap ${reached ? "font-semibold text-ink" : "text-muted"}`}>{label}</span>
          </li>
        );
      })}
    </ol>
  );
}

export default function MyApplicationsPage() {
  const token = useToken("candidate");
  const { data, error, loading } = useApi<{ applications: MyApplication[] }>(token ? "/jobs/my-applications" : null, "candidate");
  return (
    <Page narrow role="candidate" title="My applications">
      {loading && <Loading label="Loading applications" />}
      {error && <Alert>{error}</Alert>}
      {data?.applications.length === 0 && <Empty title="No applications yet" action={<Link href="/user/available-jobs" className="btn btn-primary">Find jobs</Link>}>Jobs you apply to will appear here with their status.</Empty>}
      <div className="grid gap-4">
        {data?.applications.map((a) => (
          <article key={a._id} className="card p-5">
            <div className="flex items-start gap-4">
              <CompanyMark name={a.job?.company ?? "?"} />
              <div className="min-w-0 flex-1">
                <h2 className="text-lg font-bold">{a.job ? <Link href={`/user/available-jobs?job=${a.job._id}`} className="hover:text-brand">{a.job.title}</Link> : "This job was removed"}</h2>
                {a.job && <p>{a.job.company}, {a.job.location}</p>}
                <p className="mt-0.5 text-sm text-muted">Applied {formatDate(a.appliedAt)}</p>
              </div>
            </div>
            <Progress status={a.status} />
          </article>
        ))}
      </div>
    </Page>
  );
}
