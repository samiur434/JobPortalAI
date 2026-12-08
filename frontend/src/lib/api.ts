"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";

const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000").replace(/\/$/, "");

export type Role = "candidate" | "employer";
const TOKEN_KEY: Record<Role, string> = { candidate: "userToken", employer: "employeeToken" };
const LOGIN_PAGE: Record<Role, string> = { candidate: "/user/login", employer: "/employee/login" };

// ---------- localStorage, readable from React ----------

const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  window.addEventListener("storage", fn);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", fn);
  };
};

export const writeStorage = (key: string, value: string | null) => {
  if (value === null) localStorage.removeItem(key);
  else localStorage.setItem(key, value);
  listeners.forEach((fn) => fn());
};

/** undefined while the page is still loading, null when not set. */
export const useStorage = (key: string): string | null | undefined =>
  useSyncExternalStore<string | null | undefined>(subscribe, () => localStorage.getItem(key), () => undefined);

export const useToken = (role: Role) => useStorage(TOKEN_KEY[role]);
export const signIn = (role: Role, token: string) => writeStorage(TOKEN_KEY[role], token);
export const signOut = (role: Role) => writeStorage(TOKEN_KEY[role], null);

export const loginUrl = (role: Role, next?: string) => LOGIN_PAGE[role] + (next ? `?next=${encodeURIComponent(next)}` : "");

/** Only paths on this site, so a crafted link cannot send someone elsewhere after login. */
export const safeNext = (next: string | null, fallback: string) =>
  next && /^\/(?![/\\])/.test(next) ? next : fallback;

/** Sends visitors who are not signed in to the login page. True once it is safe to show the page. */
export function useRequireAuth(role: Role) {
  const token = useToken(role);
  const router = useRouter();
  useEffect(() => {
    if (token === null) router.replace(loginUrl(role, window.location.pathname + window.location.search));
  }, [token, role, router]);
  return !!token;
}

// ---------- Requests ----------

interface Options {
  method?: string;
  body?: unknown;
  role?: Role;
}

export async function api<T = unknown>(path: string, { method = "GET", body, role }: Options = {}): Promise<T> {
  const headers: Record<string, string> = {};
  const token = role && localStorage.getItem(TOKEN_KEY[role]);
  if (token) headers.Authorization = `Bearer ${token}`;
  const isForm = body instanceof FormData;
  if (body && !isForm) headers["Content-Type"] = "application/json";

  let res: Response;
  try {
    res = await fetch(`${API_URL}/api${path}`, { method, headers, body: isForm ? body : body ? JSON.stringify(body) : undefined });
  } catch {
    throw new Error("We can't reach the server. Check your connection and try again.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && role) signOut(role); // expired: protected pages then redirect to login
    throw new Error(data.message || "Something went wrong. Please try again.");
  }
  return data as T;
}

/** Loads a path and keeps the result. Pass null to wait. */
export function useApi<T>(path: string | null, role?: Role) {
  const [state, setState] = useState<{ path: string | null; data?: T; error?: string }>({ path: null });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!path) return;
    let live = true;
    api<T>(path, { role })
      .then((data) => live && setState({ path, data }))
      .catch((err: Error) => live && setState({ path, error: err.message }));
    return () => {
      live = false;
    };
  }, [path, role, version]);

  const current = path && state.path === path ? state : undefined;
  return {
    data: current?.data,
    error: current?.error,
    loading: !!path && !current,
    reload: useCallback(() => setVersion((v) => v + 1), []),
  };
}

export const errorMessage = (err: unknown) => (err instanceof Error ? err.message : "Something went wrong. Please try again.");
