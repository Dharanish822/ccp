"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { API_BASE } from "./api";

export type CurrentUser = {
  id: string;
  email: string;
  full_name: string | null;
  organization_name: string;
  role: string;
};

const TOKEN_KEY = "intellihire_token";
// Left over from the browser-only version: the old login flag and candidate list. Candidates now live
// on the backend, so these are never read; they are removed on sign-in/out.
const LEGACY_KEYS = ["intellihire_auth", "intellihire_candidates"];

function readToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function clearSession() {
  try {
    window.localStorage.removeItem(TOKEN_KEY);
    LEGACY_KEYS.forEach((key) => window.localStorage.removeItem(key));
  } catch {
    // storage blocked: nothing to clear
  }
}

async function errorMessage(response: Response, fallback: string) {
  const body = await response.json().catch(() => null);
  const detail = body?.detail;
  if (typeof detail === "string") return detail;
  // FastAPI validation errors: a list of { loc, msg }.
  if (Array.isArray(detail) && detail[0]?.msg) {
    const field = detail[0].loc?.[detail[0].loc.length - 1];
    return field ? `${field}: ${detail[0].msg}` : detail[0].msg;
  }
  return fallback;
}

/** fetch() for the API with the signed-in user's token. A 401 ends the session. */
export async function authFetch(path: string, init: RequestInit = {}) {
  const token = readToken();
  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(`${API_BASE}${path}`, { ...init, headers });
  if (response.status === 401) clearSession();
  return response;
}

/** The signed-in user, or null if there is no valid session (missing, expired or revoked token). */
export async function fetchCurrentUser(): Promise<CurrentUser | null> {
  if (!readToken()) return null;
  const response = await authFetch("/api/auth/me");
  return response.ok ? response.json() : null;
}

export async function signIn(email: string, password: string): Promise<CurrentUser> {
  // The backend uses OAuth2's password flow: form-encoded "username" and "password".
  const response = await fetch(`${API_BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ username: email, password }),
  });
  if (!response.ok) throw new Error(await errorMessage(response, `Sign in failed (${response.status})`));
  const { access_token } = await response.json();
  clearSession();
  window.localStorage.setItem(TOKEN_KEY, access_token);
  const user = await fetchCurrentUser();
  if (!user) throw new Error("Signed in, but the session could not be verified. Try again.");
  return user;
}

export async function signUp(input: { email: string; password: string; fullName?: string; organizationName?: string }) {
  const response = await fetch(`${API_BASE}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: input.email,
      password: input.password,
      full_name: input.fullName?.trim() || null,
      organization_name: input.organizationName?.trim() || null,
    }),
  });
  if (!response.ok) throw new Error(await errorMessage(response, `Sign up failed (${response.status})`));
  return signIn(input.email, input.password);
}

/**
 * Guard for signed-in pages: checks the token with the backend and sends the visitor
 * to /login if it is missing or no longer valid. `user` is null until the check passes.
 */
export function useRequireAuth() {
  const router = useRouter();
  const [user, setUser] = useState<CurrentUser | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchCurrentUser()
      .catch(() => null)
      .then((current) => {
        if (cancelled) return;
        if (current) setUser(current);
        else router.replace("/login");
      });
    return () => {
      cancelled = true;
    };
  }, [router]);

  const signOut = () => {
    clearSession();
    router.push("/login");
  };

  return { user, signOut };
}
