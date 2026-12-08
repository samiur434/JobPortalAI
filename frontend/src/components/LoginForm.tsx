"use client";

import { FormEvent, Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api, errorMessage, Role, safeNext, signIn } from "@/lib/api";
import { Alert, Field } from "./ui";

const TARGET: Record<Role, { path: string; home: string }> = {
  candidate: { path: "/auth/login", home: "/dashboard" },
  employer: { path: "/employee/login", home: "/employee/dashboard" },
};

function Form({ role }: { role: Role }) {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"), TARGET[role].home);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const { token } = await api<{ token: string }>(TARGET[role].path, { method: "POST", body: { email, password } });
      signIn(role, token);
      router.push(next);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      {error && <Alert>{error}</Alert>}
      <Field label="Email"><input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="field" /></Field>
      <Field label="Password"><input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className="field" /></Field>
      <button disabled={busy} className="btn btn-primary w-full">{busy ? "Logging in…" : "Log in"}</button>
    </form>
  );
}

export default function LoginForm({ role }: { role: Role }) {
  return <Suspense><Form role={role} /></Suspense>;
}
