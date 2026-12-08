"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Menu, Plus, X } from "lucide-react";
import { Role, signOut, useToken } from "@/lib/api";
import { Logo } from "./ui";

const LINKS: Record<Role | "guest", [string, string][]> = {
  guest: [["Find jobs", "/user/available-jobs"], ["For employers", "/employee/login"]],
  candidate: [["Find jobs", "/user/available-jobs"], ["Dashboard", "/dashboard"], ["Applications", "/dashboard/applications"], ["My CV", "/dashboard/upload"]],
  employer: [["Overview", "/employee/dashboard"], ["My jobs", "/employee/addedjobs"], ["Applications", "/employee/applications"]],
};

export default function SiteHeader() {
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const candidate = useToken("candidate");
  const employer = useToken("employer");

  // One browser can hold both logins: the section decides, then whichever exists
  const role: Role | null = path.startsWith("/employee") ? (employer ? "employer" : null) : candidate ? "candidate" : employer ? "employer" : null;
  const links = LINKS[role ?? "guest"];

  const actions = candidate === undefined ? null : role ? (
    <>
      {role === "employer" && <Link href="/employee/postjob" className="btn btn-primary btn-sm"><Plus className="h-4 w-4" aria-hidden /> Post a job</Link>}
      <button className="btn btn-outline btn-sm" onClick={() => { router.push("/"); signOut(role); setOpen(false); }}><LogOut className="h-4 w-4" aria-hidden /> Log out</button>
    </>
  ) : (
    <>
      <Link href="/user/login" className="btn btn-outline btn-sm">Log in</Link>
      <Link href="/user/register" className="btn btn-primary btn-sm">Create account</Link>
    </>
  );

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-8 px-4 sm:px-6">
        <Logo />
        <nav aria-label="Main" className="hidden h-full items-stretch gap-6 md:flex">
          {links.map(([label, href]) => (
            <Link key={href} href={href} aria-current={path === href ? "page" : undefined}
              className={`flex items-center border-b-[3px] pt-[3px] text-[.9375rem] font-semibold ${path === href ? "border-brand text-brand" : "border-transparent hover:text-brand"}`}>
              {label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto hidden items-center gap-2.5 md:flex">{actions}</div>
        <button className="ml-auto grid h-11 w-11 place-items-center rounded-lg text-ink md:hidden" aria-expanded={open} aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)}>
          {open ? <X aria-hidden /> : <Menu aria-hidden />}
        </button>
      </div>
      {open && (
        <div className="border-t border-line px-4 pb-4 md:hidden">
          <nav aria-label="Main" className="flex flex-col py-2">
            {links.map(([label, href]) => (
              <Link key={href} href={href} onClick={() => setOpen(false)} className={`py-3 font-semibold ${path === href ? "text-brand" : "text-ink"}`}>{label}</Link>
            ))}
          </nav>
          <div className="flex flex-wrap gap-2.5">{actions}</div>
        </div>
      )}
    </header>
  );
}
