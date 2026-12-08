import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { timeAgo } from "@/lib/format";
import type { Application } from "@/lib/types";
import { MatchPill } from "./Match";
import { StatusBadge } from "./ui";

export default function ApplicationRow({ application: a }: { application: Application }) {
  return (
    <Link href={`/employee/applications/${a._id}`} className="flex flex-wrap items-center gap-x-6 gap-y-2.5 p-4 hover:bg-canvas sm:flex-nowrap sm:px-5">
      <span className="min-w-0 basis-full sm:flex-1 sm:basis-0">
        <span className="block font-bold text-ink">{a.userId.firstName} {a.userId.lastName}</span>
        <span className="block truncate text-[.9375rem]">{a.jobId.title} · {timeAgo(a.appliedAt)}</span>
      </span>
      {a.matchScore === null ? <span className="text-sm text-muted">No CV to match</span> : <MatchPill score={a.matchScore} />}
      <span className="sm:w-32"><StatusBadge status={a.status} /></span>
      <ChevronRight className="ml-auto h-5 w-5 shrink-0 text-muted" aria-hidden />
    </Link>
  );
}
