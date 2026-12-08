"use client";

import { ChangeEvent, FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AuthShell from "@/components/AuthShell";
import { Alert, Field } from "@/components/ui";
import { api, errorMessage, signIn } from "@/lib/api";

const COUNTRIES = [["Bangladesh", "+880"], ["India", "+91"], ["United States / Canada", "+1"], ["United Kingdom", "+44"]];

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", password: "", confirmPassword: "", gender: "", countryCode: "+880", phoneNumber: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const bind = (name: keyof typeof form) => ({
    name, value: form[name], required: true, className: "field",
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [name]: e.target.value }),
  });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (form.password !== form.confirmPassword) return setError("The two passwords are different.");
    setBusy(true);
    try {
      await api("/auth/register", { method: "POST", body: form });
      const { token } = await api<{ token: string }>("/auth/login", { method: "POST", body: { email: form.email, password: form.password } });
      signIn("candidate", token);
      router.push("/dashboard/upload");
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <AuthShell role="candidate" title="Create your account" intro="Next, you’ll add your CV and see your matches."
      footer={<><p>Already have an account? <Link href="/user/login" className="link">Log in</Link></p><p>Hiring? <Link href="/employee/register" className="link">Create an employer account</Link></p></>}>
      <form onSubmit={submit} className="space-y-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="First name"><input autoComplete="given-name" {...bind("firstName")} /></Field>
          <Field label="Last name"><input autoComplete="family-name" {...bind("lastName")} /></Field>
        </div>
        <Field label="Email"><input type="email" autoComplete="email" {...bind("email")} /></Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Password" hint="At least 8 characters"><input type="password" minLength={8} autoComplete="new-password" {...bind("password")} /></Field>
          <Field label="Repeat password"><input type="password" minLength={8} autoComplete="new-password" {...bind("confirmPassword")} /></Field>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Country code"><select autoComplete="tel-country-code" {...bind("countryCode")}>{COUNTRIES.map(([n, c]) => <option key={c} value={c}>{n} ({c})</option>)}</select></Field>
          <Field label="Phone number"><input type="tel" autoComplete="tel-national" {...bind("phoneNumber")} /></Field>
        </div>
        <Field label="Gender" hint="Not used for matching"><select {...bind("gender")}><option value="">Select</option><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option></select></Field>
        {error && <Alert>{error}</Alert>}
        <button disabled={busy} className="btn btn-primary w-full">{busy ? "Creating account…" : "Create account"}</button>
      </form>
    </AuthShell>
  );
}
