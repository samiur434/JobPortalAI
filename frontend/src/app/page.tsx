"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight } from "lucide-react";
import Footer from "@/components/Footer";
import JobCard from "@/components/JobCard";
import { MatchRing, RequirementList } from "@/components/Match";
import SearchBar from "@/components/SearchBar";
import SiteHeader from "@/components/SiteHeader";
import { Alert, CompanyMark, Loading } from "@/components/ui";
import { useApi } from "@/lib/api";
import { plural } from "@/lib/format";
import type { Job, Match } from "@/lib/types";

const JOBS = "/user/available-jobs";

const EXAMPLE: Match["requirements"] = [
  { text: "2 years with Node.js", status: "met", evidence: "Built REST APIs with Node.js for an online shop" },
  { text: "Degree in Computer Science", status: "met", evidence: "B.Sc. in Computer Science, 2021" },
  { text: "Familiar with Docker", status: "gap", evidence: null },
];

const countBy = (values: string[]) => {
  const counts = new Map<string, number>();
  for (const v of values) counts.set(v, (counts.get(v) || 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]);
};

export default function Home() {
  const router = useRouter();
  const { data, error, loading } = useApi<{ jobs: Job[] }>("/jobs/all");
  const jobs = data?.jobs ?? [];
  const categories = countBy(jobs.flatMap((j) => (j.category ? [j.category] : [])));
  const companies = countBy(jobs.map((j) => j.company)).slice(0, 6);

  const search = (q: string, location: string) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (location) params.set("location", location);
    router.push(`${JOBS}?${params}`);
  };

  return (
    <>
      <SiteHeader />
      <main>
        <section className="bg-forest">
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-[1.45fr_1fr] lg:py-20">
            <div className="min-w-0">
              <h1 className="text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-[3.5rem]">Find the jobs your CV already fits</h1>
              <p className="mt-5 max-w-xl text-lg text-[#c4d9cf]">Search in your own words. Then see which requirements you meet, and which you don’t, before you apply.</p>
              <div className="mt-8"><SearchBar onSearch={search} /></div>
              {categories.length > 0 && (
                <p className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-[.9375rem]">
                  <span className="text-[#c4d9cf]">Hiring now:</span>
                  {categories.slice(0, 4).map(([name]) => <Link key={name} href={`${JOBS}?category=${encodeURIComponent(name)}`} className="font-semibold text-mint underline-offset-4 hover:underline">{name}</Link>)}
                </p>
              )}
            </div>
            <figure className="hidden rounded-2xl bg-white p-6 lg:block">
              <figcaption className="flex items-center gap-4 border-b border-line pb-5">
                <MatchRing score={82} size={76} />
                <span>
                  <span className="block text-sm text-muted">Example match</span>
                  <span className="text-lg font-bold text-ink">Full Stack Developer</span>
                </span>
              </figcaption>
              <div className="pt-5"><RequirementList match={{ requirements: EXAMPLE }} /></div>
            </figure>
          </div>
        </section>

        {error && <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6"><Alert>{error}</Alert></div>}
        {loading && <Loading label="Loading jobs" />}

        {categories.length > 0 && (
          <section className="border-b border-line bg-white">
            <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
              <h2 className="text-2xl font-extrabold tracking-tight">Browse by category</h2>
              <ul className="mt-4 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
                {categories.map(([name, count]) => (
                  <li key={name} className="border-b border-line">
                    <Link href={`${JOBS}?category=${encodeURIComponent(name)}`} className="flex items-center justify-between py-3.5 font-semibold text-ink hover:text-brand">
                      {name}
                      <span className="flex items-center gap-1 text-sm font-medium text-muted">{plural(count, "job")}<ChevronRight className="h-4 w-4" aria-hidden /></span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        {jobs.length > 0 && (
          <section className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1fr_320px]">
            <div className="min-w-0">
              <div className="mb-5 flex items-baseline justify-between gap-4">
                <h2 className="text-2xl font-extrabold tracking-tight">Latest jobs</h2>
                <Link href={JOBS} className="link">See all jobs</Link>
              </div>
              <div className="grid gap-3">{jobs.slice(0, 5).map((job) => <JobCard key={job._id} job={job} href={`${JOBS}?job=${job._id}`} />)}</div>
            </div>
            <aside>
              <h2 className="mb-5 text-2xl font-extrabold tracking-tight">Companies hiring</h2>
              <ul className="card divide-y divide-line">
                {companies.map(([name, count]) => (
                  <li key={name}>
                    <Link href={`${JOBS}?company=${encodeURIComponent(name)}`} className="group flex items-center gap-3 p-4">
                      <CompanyMark name={name} size={40} />
                      <span><span className="block font-semibold text-ink group-hover:text-brand">{name}</span><span className="text-sm text-muted">{plural(count, "open job")}</span></span>
                    </Link>
                  </li>
                ))}
              </ul>
            </aside>
          </section>
        )}

        <section className="border-t border-line bg-white">
          <div className="mx-auto grid max-w-7xl gap-x-16 gap-y-10 px-4 py-14 sm:px-6 lg:grid-cols-2">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight">Looking for work?</h2>
              <p className="mt-3 max-w-lg">Upload a PDF of your CV once. Talently compares it with every open job, quotes the lines that support each requirement, and keeps your applications and their status in one list.</p>
              <Link href="/dashboard/upload" className="btn btn-primary mt-6">Upload your CV</Link>
            </div>
            <div className="lg:border-l lg:border-line lg:pl-16">
              <h2 className="text-2xl font-extrabold tracking-tight">Hiring?</h2>
              <p className="mt-3 max-w-lg">Post a job and see applicants ranked by how well their CV supports your requirements. The age and gender fields on a job post are never used in the score.</p>
              <Link href="/employee/postjob" className="btn btn-outline mt-6">Post a job</Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
