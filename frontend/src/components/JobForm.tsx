"use client";

import { ChangeEvent, FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { api, errorMessage } from "@/lib/api";
import { CATEGORIES, Job, JOB_TYPES } from "@/lib/types";
import { Alert, Field } from "./ui";

const FIELDS = ["title", "category", "vacancy", "deadline", "location", "jobLocation", "employmentStatus", "salary", "experience", "age", "gender", "requirements", "responsibilities", "companyInfo"] as const;
type Name = (typeof FIELDS)[number];
const DEFAULTS: Partial<Record<Name, string>> = { vacancy: "1", employmentStatus: "full-time", jobLocation: "Office-based", age: "Any", gender: "any" };

/** Creates a job, or edits one when `job` is given. */
export default function JobForm({ job }: { job?: Job }) {
  const router = useRouter();
  const [form, setForm] = useState(() => Object.fromEntries(FIELDS.map((f) => {
    const value = job ? String(job[f] ?? "") : DEFAULTS[f] ?? "";
    return [f, f === "deadline" ? value.slice(0, 10) : value];
  })) as Record<Name, string>);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const bind = (name: Name, required = true) => ({
    name, value: form[name], required, className: "field",
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setForm({ ...form, [name]: e.target.value }),
  });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await api(job ? `/jobs/${job._id}` : "/jobs/post", { method: job ? "PUT" : "POST", body: form, role: "employer" });
      router.push("/employee/addedjobs");
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  const section = "card grid gap-5 p-5 sm:grid-cols-2 sm:p-7";
  return (
    <form onSubmit={submit} className="space-y-6">
      <section className={section}>
        <h2 className="text-lg font-bold sm:col-span-2">The role</h2>
        <div className="sm:col-span-2"><Field label="Job title"><input maxLength={120} placeholder="Accounts Executive" {...bind("title")} /></Field></div>
        <Field label="Category"><select {...bind("category")}><option value="">Select</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
        <Field label="Job type"><select {...bind("employmentStatus")}>{JOB_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}</select></Field>
        <Field label="City or area"><input placeholder="Dhaka (Mirpur)" {...bind("location")} /></Field>
        <Field label="Workplace"><select {...bind("jobLocation")}>{[...new Set(["Office-based", "Hybrid", "Remote", form.jobLocation])].map((w) => <option key={w}>{w}</option>)}</select></Field>
        <Field label="Salary"><input placeholder="Tk. 30,000 - 42,000 (Monthly)" {...bind("salary")} /></Field>
        <Field label="Experience"><input placeholder="1 to 2 years" {...bind("experience")} /></Field>
        <Field label="Number of vacancies"><input type="number" min={1} {...bind("vacancy")} /></Field>
        <Field label="Apply by (optional)"><input type="date" {...bind("deadline", false)} /></Field>
      </section>

      <section className="card space-y-5 p-5 sm:p-7">
        <h2 className="text-lg font-bold">Details</h2>
        <Field label="Requirements" hint="Put each requirement on its own line. CVs are checked against every line separately."><textarea rows={7} placeholder={"BBA or MBA in Accounting\nExperience preparing VAT returns\nSkilled in Excel and Tally"} {...bind("requirements")} /></Field>
        <Field label="Responsibilities" hint="One per line"><textarea rows={6} {...bind("responsibilities")} /></Field>
        <Field label="About the company"><textarea rows={4} {...bind("companyInfo")} /></Field>
      </section>

      <section className={section}>
        <div className="sm:col-span-2"><h2 className="text-lg font-bold">Eligibility limits</h2><p className="mt-1">Shown on the job post only. These fields are never used to score candidates.</p></div>
        <Field label="Age"><input placeholder="Any" {...bind("age", false)} /></Field>
        <Field label="Gender"><select {...bind("gender", false)}><option value="any">Any</option><option value="male">Male</option><option value="female">Female</option></select></Field>
      </section>

      {error && <Alert>{error}</Alert>}
      <div className="flex gap-3">
        <button disabled={busy} className="btn btn-primary">{busy ? "Saving…" : job ? "Save changes" : "Post job"}</button>
        <button type="button" onClick={() => router.push("/employee/addedjobs")} className="btn btn-outline">Cancel</button>
      </div>
    </form>
  );
}
