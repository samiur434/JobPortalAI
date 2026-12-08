import { Check, CircleDashed, Minus } from "lucide-react";
import { matchLabel } from "@/lib/format";
import type { Match } from "@/lib/types";

export function MatchPill({ score }: { score: number }) {
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-[.8125rem] font-bold tabular-nums ${score >= 50 ? "bg-brand-soft text-brand-dark" : "bg-canvas text-muted"}`}>
      {score}% match
    </span>
  );
}

export function MatchRing({ score, size = 92 }: { score: number; size?: number }) {
  const r = 42;
  const length = 2 * Math.PI * r;
  return (
    <div role="img" aria-label={`Match score ${score} percent, ${matchLabel(score)}`} className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
        <circle cx="50" cy="50" r={r} fill="none" stroke="#d3ebdf" strokeWidth="9" />
        {score > 0 && <circle cx="50" cy="50" r={r} fill="none" stroke="#08784b" strokeWidth="9" strokeLinecap="round" strokeDasharray={`${(score / 100) * length} ${length}`} />}
      </svg>
      <span className="absolute inset-0 grid place-items-center font-extrabold text-ink" style={{ fontSize: size * 0.26 }}>{score}%</span>
    </div>
  );
}

const RATING = {
  met: { label: "Met", icon: Check, style: "bg-brand text-white" },
  partial: { label: "Partly met", icon: Minus, style: "bg-warn-soft text-warn" },
  gap: { label: "Not found in CV", icon: CircleDashed, style: "bg-canvas text-muted" },
};

/** One row per job requirement, with the CV passage that supports it. */
export function RequirementList({ match }: { match: Pick<Match, "requirements"> }) {
  return (
    <ul className="divide-y divide-line">
      {match.requirements.map((r) => {
        const { label, icon: Icon, style } = RATING[r.status];
        return (
          <li key={r.text} className="flex gap-3 py-3.5 first:pt-0 last:pb-0">
            <span className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full ${style}`}><Icon className="h-3.5 w-3.5" strokeWidth={3} aria-hidden /></span>
            <div className="min-w-0">
              <p className="font-semibold text-ink">{r.text}</p>
              <p className="mt-0.5 break-words text-[.9375rem]">
                <span className="font-semibold">{label}</span>
                {r.evidence && <>: “{r.evidence.length > 180 ? `${r.evidence.slice(0, 177)}…` : r.evidence}”</>}
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function SkillTags({ match }: { match: Match }) {
  if (!match.matchedSkills.length && !match.missingSkills.length) return null;
  return (
    <ul className="flex flex-wrap gap-2 text-sm font-medium" aria-label="Skills named in this job">
      {match.matchedSkills.map((s) => (
        <li key={s} className="inline-flex items-center gap-1 rounded-md bg-brand-soft px-2.5 py-1 text-brand-dark"><Check className="h-3.5 w-3.5" aria-hidden />{s}<span className="sr-only"> (in CV)</span></li>
      ))}
      {match.missingSkills.map((s) => (
        <li key={s} className="rounded-md border border-dashed border-[#a9b9b1] px-2.5 py-[3px] text-muted">{s}<span className="sr-only"> (not in CV)</span></li>
      ))}
    </ul>
  );
}
