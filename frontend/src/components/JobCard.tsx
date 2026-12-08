import Link from "next/link";
import { Briefcase, MapPin, Wallet } from "lucide-react";
import { jobType, timeAgo } from "@/lib/format";
import type { Job } from "@/lib/types";
import { MatchPill } from "./Match";
import { CompanyMark } from "./ui";

export default function JobCard({ job, href, selected = false, score, note }: { job: Job; href: string; selected?: boolean; score?: number; note?: string }) {
  return (
    <Link href={href} scroll={false} aria-current={selected || undefined}
      className={`card flex gap-4 p-4 transition-colors sm:p-5 ${selected ? "lg:!border-brand lg:ring-1 lg:ring-brand" : "hover:!border-brand"}`}>
      <CompanyMark name={job.company} />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-[1.0625rem] font-bold leading-snug">{job.title}</h3>
          {score !== undefined && <MatchPill score={score} />}
        </div>
        <p className="text-[.9375rem] font-medium">{job.company}</p>
        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-sm">
          <li className="flex items-center gap-1.5"><MapPin className="h-4 w-4 shrink-0 text-muted" aria-hidden />{job.location}</li>
          <li className="flex items-center gap-1.5"><Briefcase className="h-4 w-4 shrink-0 text-muted" aria-hidden />{jobType(job.employmentStatus)}</li>
          <li className="flex items-center gap-1.5"><Wallet className="h-4 w-4 shrink-0 text-muted" aria-hidden />{job.salary}</li>
        </ul>
        <p className="mt-2.5 text-sm text-muted">{timeAgo(job.createdAt)}{note && <span className="font-semibold text-brand"> · {note}</span>}</p>
      </div>
    </Link>
  );
}
