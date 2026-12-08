"use client";

import { Suspense, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import JobCard from "@/components/JobCard";
import JobDetail from "@/components/JobDetail";
import SearchBar from "@/components/SearchBar";
import SiteHeader from "@/components/SiteHeader";
import { Alert, Empty, Loading } from "@/components/ui";
import { useApi, useStorage, useToken, writeStorage } from "@/lib/api";
import { plural } from "@/lib/format";
import { CATEGORIES, Job, JOB_TYPES, MyApplication } from "@/lib/types";

const PATH = "/user/available-jobs";

// Search, filters and the open job all live in the URL, so any view can be shared or bookmarked
function Jobs() {
  const router = useRouter();
  const params = useSearchParams();
  const [q, location, category, type, company, sort, jobId] = ["q", "location", "category", "type", "company", "sort", "job"].map((k) => params.get(k) || "");

  const url = (changes: Record<string, string>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(changes)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    return `${PATH}?${next}`;
  };
  const filter = (changes: Record<string, string>) => router.replace(url({ ...changes, job: "" }), { scroll: false });

  const token = useToken("candidate");
  const { data, error, loading } = useApi<{ jobs: Job[]; mode?: string }>(q ? `/jobs/search?q=${encodeURIComponent(q)}` : "/jobs/all");
  const recommended = useApi<{ hasCv: boolean; jobs: Job[] }>(token ? "/jobs/recommended" : null, "candidate").data;
  const applications = useApi<{ applications: MyApplication[] }>(token ? "/jobs/my-applications" : null, "candidate");

  const scores = useMemo(() => new Map(recommended?.jobs.map((j) => [j._id, j.matchScore!])), [recommended]);
  const applied = useMemo(() => new Set(applications.data?.applications.map((a) => a.job?._id)), [applications.data]);

  const savedRaw = useStorage("savedJobs");
  const saved = useMemo(() => {
    try {
      return new Set<string>(JSON.parse(savedRaw || "[]"));
    } catch {
      return new Set<string>();
    }
  }, [savedRaw]);
  const toggleSave = (id: string) => {
    const next = new Set(saved);
    if (!next.delete(id)) next.add(id);
    writeStorage("savedJobs", JSON.stringify([...next]));
  };

  const jobs = useMemo(() => {
    const place = location.toLowerCase();
    const list = (data?.jobs ?? []).filter((j) =>
      (!place || `${j.location} ${j.jobLocation}`.toLowerCase().includes(place)) &&
      (!category || j.category === category) &&
      (!type || j.employmentStatus === type) &&
      (!company || j.company === company) &&
      (sort !== "saved" || saved.has(j._id)));
    return sort === "match" ? list.sort((a, b) => (scores.get(b._id) ?? -1) - (scores.get(a._id) ?? -1)) : list;
  }, [data, location, category, type, company, sort, saved, scores]);

  const inList = jobs.find((j) => j._id === jobId);
  // A link can point at a job that has closed or that the filters hide
  const linked = useApi<{ job: Job }>(jobId && data && !inList ? `/jobs/${jobId}` : null);
  const active = jobId ? inList ?? linked.data?.job : jobs[0];

  return (
    <>
      <SiteHeader />
      <div className={`border-b border-line bg-white ${jobId ? "hidden lg:block" : ""}`}>
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6">
          <h1 className="sr-only">Find jobs</h1>
          <SearchBar key={`${q}|${location}`} q={q} location={location} onSearch={(what, where) => filter({ q: what, location: where })} />
          <div className="mt-3.5 flex flex-wrap gap-2.5">
            <select aria-label="Category" value={category} onChange={(e) => filter({ category: e.target.value })} className="btn btn-outline btn-sm">
              <option value="">All categories</option>
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
            <select aria-label="Job type" value={type} onChange={(e) => filter({ type: e.target.value })} className="btn btn-outline btn-sm">
              <option value="">All job types</option>
              {JOB_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
            <select aria-label="Order" value={sort} onChange={(e) => filter({ sort: e.target.value })} className="btn btn-outline btn-sm">
              <option value="">{q ? "Most relevant first" : "Newest first"}</option>
              {(recommended?.hasCv || sort === "match") && <option value="match">Best match for my CV</option>}
              <option value="saved">Saved jobs only</option>
            </select>
            {(q || location || category || type || company || sort) && <Link href={PATH} className="btn btn-sm text-brand hover:underline">Clear all</Link>}
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-7xl px-4 pb-24 pt-6 sm:px-6">
        {error && <Alert>{error}</Alert>}
        {loading && <Loading label={q ? "Searching" : "Loading jobs"} />}
        {data && (
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <section aria-label="Results" className={jobId ? "hidden lg:block" : ""}>
              <p className="mb-3" role="status">
                <strong className="text-ink">{plural(jobs.length, "job")}</strong>
                {company && <> at {company}</>}
                {q && <> for “{q}”{data.mode === "semantic" && ", including similar roles"}</>}
              </p>
              {token && recommended && !recommended.hasCv && (
                <div className="mb-3"><Alert kind="info"><Link href="/dashboard/upload" className="underline">Upload your CV</Link> to see your match score on every job.</Alert></div>
              )}
              {jobs.length ? (
                <div className="grid gap-3">
                  {jobs.map((job) => (
                    <JobCard key={job._id} job={job} href={url({ job: job._id })} selected={active?._id === job._id} score={scores.get(job._id)}
                      note={applied.has(job._id) ? "Applied" : saved.has(job._id) ? "Saved" : undefined} />
                  ))}
                </div>
              ) : (
                <Empty title={sort === "saved" ? "No saved jobs here" : "No jobs match"} action={<Link href={PATH} className="btn btn-outline">Show all jobs</Link>}>
                  {sort === "saved" ? "Use Save on a job to keep it for later." : "Try fewer filters or different words."}
                </Empty>
              )}
            </section>

            <section aria-label="Job details" className={`${jobId ? "" : "hidden lg:block"} min-w-0 lg:sticky lg:top-[84px]`}>
              <Link href={url({ job: "" })} scroll={false} className="link mb-4 inline-flex items-center gap-1.5 lg:hidden"><ArrowLeft className="h-4 w-4" aria-hidden /> All results</Link>
              {active ? (
                <div className="card overflow-y-auto lg:max-h-[calc(100vh-104px)]" key={active._id}>
                  <JobDetail job={active} applied={applied.has(active._id)} onApplied={applications.reload} saved={saved.has(active._id)} onToggleSave={() => toggleSave(active._id)} />
                </div>
              ) : linked.loading ? <Loading label="Loading job" /> : linked.error ? <Alert>{linked.error}</Alert> : null}
            </section>
          </div>
        )}
      </main>
    </>
  );
}

export default function AvailableJobsPage() {
  return <Suspense fallback={<Loading />}><Jobs /></Suspense>;
}
