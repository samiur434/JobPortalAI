"use client";

import { ChangeEvent, FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AuthShell from "@/components/AuthShell";
import { Alert, Field } from "@/components/ui";
import { api, errorMessage, signIn } from "@/lib/api";

export default function EmployeeRegister() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", companyName: "", email: "", phone: "", role: "", password: "", confirmPassword: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const bind = (name: keyof typeof form, required = true) => ({
    name, value: form[name], required, className: "field",
    onChange: (e: ChangeEvent<HTMLInputElement>) => setForm({ ...form, [name]: e.target.value }),
  });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (form.password !== form.confirmPassword) return setError("The two passwords are different.");
    setBusy(true);
    try {
      await api("/employee/register", { method: "POST", body: form });
      const { token } = await api<{ token: string }>("/employee/login", { method: "POST", body: { email: form.email, password: form.password } });
      signIn("employer", token);
      router.push("/employee/dashboard");
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <AuthShell role="employer" title="Create an employer account" intro="Post jobs and review applicants in one place."
      footer={<><p>Already have an account? <Link href="/employee/login" className="link">Employer login</Link></p><p>Looking for a job? <Link href="/user/register" className="link">Create a candidate account</Link></p></>}>
      <form onSubmit={submit} className="space-y-5">
        <Field label="Company name" hint="Shown on your job posts"><input autoComplete="organization" {...bind("companyName")} /></Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Your name"><input autoComplete="name" {...bind("name")} /></Field>
          <Field label="Your role (optional)"><input autoComplete="organization-title" {...bind("role", false)} /></Field>
          <Field label="Work email"><input type="email" autoComplete="email" {...bind("email")} /></Field>
          <Field label="Phone (optional)"><input type="tel" autoComplete="tel" {...bind("phone", false)} /></Field>
          <Field label="Password" hint="At least 8 characters"><input type="password" minLength={8} autoComplete="new-password" {...bind("password")} /></Field>
          <Field label="Repeat password"><input type="password" minLength={8} autoComplete="new-password" {...bind("confirmPassword")} /></Field>
        </div>
        {error && <Alert>{error}</Alert>}
        <button disabled={busy} className="btn btn-primary w-full">{busy ? "Creating account…" : "Create account"}</button>
      </form>
    </AuthShell>
  );
}
