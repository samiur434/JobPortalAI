import Link from "next/link";
import { CircleAlert, CircleCheck, CircleX, Clock, Eye, LoaderCircle } from "lucide-react";
import type { Status } from "@/lib/types";

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className={`flex items-center gap-2 text-[1.375rem] font-extrabold tracking-tight ${light ? "text-white" : "text-ink"}`}>
      <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden>
        <rect width="32" height="32" rx="8" fill={light ? "#9fe3bf" : "#08784b"} />
        <path d="M8 10h16M16 10v7.5a4.5 4.5 0 0 0 7 3.7" fill="none" stroke={light ? "#06372a" : "#fff"} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      talently
    </Link>
  );
}

const TINTS = [["#e3eefb", "#23599e"], ["#e4f3eb", "#08693f"], ["#fdeedd", "#8f4c0c"], ["#f3e8f8", "#75369a"], ["#fbe7ea", "#a02c43"], ["#e0f2f4", "#0f636c"]];

export function CompanyMark({ name, size = 48 }: { name: string; size?: number }) {
  const [bg, fg] = TINTS[[...name].reduce((sum, c) => sum + c.charCodeAt(0), 0) % TINTS.length];
  const initial = (name.trim()[0] || "?").toUpperCase();
  return (
    <span aria-hidden className="grid shrink-0 place-items-center rounded-lg font-bold" style={{ width: size, height: size, background: bg, color: fg, fontSize: size * 0.46 }}>
      {initial}
    </span>
  );
}

export function Alert({ kind = "error", children }: { kind?: "error" | "success" | "info"; children: React.ReactNode }) {
  const style = { error: "bg-bad-soft text-bad", success: "bg-brand-soft text-brand-dark", info: "bg-info-soft text-info" }[kind];
  const Icon = kind === "success" ? CircleCheck : CircleAlert;
  return (
    <div role={kind === "error" ? "alert" : "status"} className={`flex items-start gap-2.5 rounded-lg px-4 py-3 text-[.9375rem] font-medium ${style}`}>
      <Icon className="mt-0.5 h-[18px] w-[18px] shrink-0" aria-hidden />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export function Loading({ label = "Loading" }: { label?: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-2.5 py-16 text-muted">
      <LoaderCircle className="h-5 w-5 animate-spin" aria-hidden /> {label}…
    </div>
  );
}

export function Empty({ title, children, action }: { title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="card px-6 py-14 text-center">
      <h3 className="text-lg font-bold">{title}</h3>
      {children && <p className="mx-auto mt-1.5 max-w-md">{children}</p>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}

const STATUS = {
  pending: { label: "Pending", icon: Clock, style: "bg-warn-soft text-warn" },
  reviewed: { label: "Reviewed", icon: Eye, style: "bg-info-soft text-info" },
  accepted: { label: "Accepted", icon: CircleCheck, style: "bg-brand-soft text-brand-dark" },
  rejected: { label: "Not selected", icon: CircleX, style: "bg-bad-soft text-bad" },
};

export const statusLabel = (status: Status) => STATUS[status].label;

export function StatusBadge({ status }: { status: Status }) {
  const { label, icon: Icon, style } = STATUS[status];
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[.8125rem] font-semibold ${style}`}>
      <Icon className="h-3.5 w-3.5" aria-hidden /> {label}
    </span>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[.9375rem] font-semibold text-ink">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-sm text-muted">{hint}</span>}
    </label>
  );
}
