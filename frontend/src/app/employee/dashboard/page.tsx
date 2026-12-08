"use client";

import Link from "next/link";
import ApplicationRow from "@/components/ApplicationRow";
import Page from "@/components/Page";
import { Alert, Empty, Loading } from "@/components/ui";
import { useApi, useToken } from "@/lib/api";
import type { Application, Job } from "@/lib/types";

export default function EmployeeDashboard() {
  const token = useToken("employer");
  const jobs = useApi<{ jobs: Job[] }>(token ? "/jobs/my-jobs" : null, "employer");
  const apps = useApi<{ applications: Application[] }>(token ? "/jobs/applications" : null, "employer");
  const list = apps.data?.applications ?? [];
  const waiting = list.filter((a) => a.status === "pending").sort((a, b) => (b.matchScore ?? -1) - (a.matchScore ?? -1));
  const error = jobs.error || apps.error;

  const stats: [string, number, string][] = [
    ["Open jobs", jobs.data?.jobs.filter((j) => j.isOpen).length ?? 0, "/employee/addedjobs"],
    ["Waiting for review", waiting.length, "/employee/applications?status=pending"],
    ["All applications", list.length, "/employee/applications"],
  ];

  return (
    <Page role="employer" title={jobs.data?.jobs[0]?.company ?? "Overview"}>
      {error && <Alert>{error}</Alert>}
      {(jobs.loading || apps.loading) && <Loading />}
      {jobs.data && apps.data && (
        <div className="space-y-9">
          <div className="card grid divide-y divide-line sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {stats.map(([label, value, href]) => (
              <Link key={label} href={href} className="flex items-baseline justify-between gap-3 p-5 hover:text-brand sm:block sm:p-6">
                <span className="font-medium">{label}</span>
                <span className="block text-3xl font-extrabold text-ink sm:mt-1 sm:text-4xl">{value}</span>
              </Link>
            ))}
          </div>
          <section>
            <div className="mb-4 flex items-baseline justify-between"><h2 className="text-xl font-bold">Review next</h2>{waiting.length > 0 && <Link href="/employee/applications" className="link">See all applications</Link>}</div>
            {waiting.length ? <div className="card divide-y divide-line">{waiting.slice(0, 6).map((a) => <ApplicationRow key={a._id} application={a} />)}</div>
              : jobs.data.jobs.length ? <Empty title="Nobody is waiting for review">New applications will appear here, best match first.</Empty>
              : <Empty title="Post your first job" action={<Link href="/employee/postjob" className="btn btn-primary">Post a job</Link>}>Applicants will be ranked against its requirements.</Empty>}
          </section>
        </div>
      )}
    </Page>
  );
}
