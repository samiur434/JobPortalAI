"use client";

import Link from "next/link";
import { FileText } from "lucide-react";
import JobCard from "@/components/JobCard";
import Page from "@/components/Page";
import { Alert, Empty, Loading, StatusBadge } from "@/components/ui";
import { useApi, useToken } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { Cv, Job, MyApplication } from "@/lib/types";

const JOBS = "/user/available-jobs";

export default function DashboardPage() {
  const token = useToken("candidate");
  const load = (path: string) => (token ? path : null);
  const me = useApi<{ user: { firstName: string } }>(load("/auth/me"), "candidate").data;
  const recommended = useApi<{ hasCv: boolean; jobs: Job[] }>(load("/jobs/recommended"), "candidate");
  const applications = useApi<{ applications: MyApplication[] }>(load("/jobs/my-applications"), "candidate").data?.applications;
  const cv = useApi<{ cv: Cv | null }>(load("/cv/me"), "candidate").data?.cv;

  const applied = new Set(applications?.map((a) => a.job?._id));
  const ranked = recommended.data?.jobs.filter((j) => !applied.has(j._id)) ?? [];
  const good = ranked.filter((j) => j.matchScore! >= 50);
  const matches = good.length ? good.slice(0, 5) : ranked.slice(0, 3);

  return (
    <Page role="candidate" title={me ? `Hello, ${me.user.firstName}` : "Dashboard"}>
      <div className="grid items-start gap-8 lg:grid-cols-[1fr_340px]">
        <section className="min-w-0">
          <div className="mb-4 flex items-baseline justify-between gap-4">
            <h2 className="text-xl font-bold">{good.length ? "Jobs that fit your CV" : "Closest jobs to your CV"}</h2>
            {matches.length > 0 && <Link href={`${JOBS}?sort=match`} className="link">See all</Link>}
          </div>
          {recommended.loading && <Loading label="Comparing jobs with your CV" />}
          {recommended.error && <Alert>{recommended.error}</Alert>}
          {recommended.data && !recommended.data.hasCv && (
            <Empty title="Add your CV to get matches" action={<Link href="/dashboard/upload" className="btn btn-primary">Upload CV</Link>}>We’ll compare it with every open job and show where you fit best.</Empty>
          )}
          {recommended.data?.hasCv && (matches.length
            ? <div className="grid gap-3">{matches.map((job) => <JobCard key={job._id} job={job} score={job.matchScore} href={`${JOBS}?job=${job._id}`} />)}</div>
            : <Empty title="No new matches right now" action={<Link href={JOBS} className="btn btn-outline">Browse all jobs</Link>}>New jobs are compared with your CV as soon as they’re posted.</Empty>)}
        </section>

        <div className="space-y-8">
          <section>
            <div className="mb-4 flex items-baseline justify-between"><h2 className="text-xl font-bold">Applications</h2><Link href="/dashboard/applications" className="link">See all</Link></div>
            <div className="card divide-y divide-line">
              {!applications && <p className="p-4">Loading…</p>}
              {applications?.slice(0, 4).map((a) => (
                <div key={a._id} className="p-4">
                  <p className="font-semibold text-ink">{a.job?.title ?? "Job removed"}</p>
                  <p className="mb-2 text-sm">{a.job?.company}</p>
                  <StatusBadge status={a.status} />
                </div>
              ))}
              {applications?.length === 0 && <p className="p-4">You haven’t applied to any jobs yet.</p>}
            </div>
          </section>
          <section>
            <div className="mb-4 flex items-baseline justify-between"><h2 className="text-xl font-bold">Your CV</h2><Link href="/dashboard/upload" className="link">{cv ? "Update" : "Upload"}</Link></div>
            <div className="card p-4">
              {cv ? (
                <>
                  <p className="flex items-center gap-2 font-semibold text-ink"><FileText className="h-5 w-5 shrink-0 text-brand" aria-hidden /><span className="truncate">{cv.fileName}</span></p>
                  <p className="mt-1 text-sm text-muted">Added {formatDate(cv.updatedAt)}</p>
                  {cv.skills.length > 0 && <ul className="mt-3 flex flex-wrap gap-1.5 text-sm">{cv.skills.map((s) => <li key={s} className="rounded-md bg-canvas px-2 py-0.5">{s}</li>)}</ul>}
                </>
              ) : <p>{cv === null ? "No CV yet." : "Loading…"}</p>}
            </div>
          </section>
        </div>
      </div>
    </Page>
  );
}
