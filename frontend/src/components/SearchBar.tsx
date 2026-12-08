"use client";

import { FormEvent, useState } from "react";
import { MapPin, Search } from "lucide-react";

export default function SearchBar({ q = "", location = "", onSearch }: { q?: string; location?: string; onSearch: (q: string, location: string) => void }) {
  const [what, setWhat] = useState(q);
  const [where, setWhere] = useState(location);
  const input = "h-14 w-full min-w-0 bg-transparent text-ink outline-none placeholder:text-muted";
  return (
    <form role="search" onSubmit={(e: FormEvent) => { e.preventDefault(); onSearch(what.trim(), where.trim()); }}
      className="flex flex-col overflow-hidden rounded-xl border border-[#bccbc3] bg-white focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/30 sm:flex-row">
      <label className="flex flex-[3] items-center gap-3 px-4">
        <Search className="h-5 w-5 shrink-0 text-muted" aria-hidden />
        <span className="sr-only">Job title, skill or description</span>
        <input value={what} onChange={(e) => setWhat(e.target.value)} placeholder="Job title, skill, or describe the work" className={input} />
      </label>
      <label className="flex flex-[2] items-center gap-3 border-t border-line px-4 sm:border-l sm:border-t-0">
        <MapPin className="h-5 w-5 shrink-0 text-muted" aria-hidden />
        <span className="sr-only">City or remote</span>
        <input value={where} onChange={(e) => setWhere(e.target.value)} placeholder="City or “remote”" className={input} />
      </label>
      <button className="btn btn-primary m-1.5 sm:px-7">Search jobs</button>
    </form>
  );
}
