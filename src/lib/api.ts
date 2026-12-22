import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

/** Session cookie names. Both are HttpOnly; the browser never sees a staff token in script. */
export const STAFF_COOKIE = "splivo_staff";
export const PENDING_COOKIE = "splivo_staff_pending";
export const ENROLLED_COOKIE = "splivo_staff_mfa";

/** The API is called from the server only, so this is not a NEXT_PUBLIC_ variable. */
export const API_URL = (process.env.SPLIVO_API_URL ?? "http://localhost:3000/v1").replace(/\/$/, "");

export interface ApiError {
  status: number;
  code: string;
  message: string;
}

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: ApiError };

/**
 * Calls /v1/admin with the staff session token. The backend authorizes every
 * call with server-side roles; nothing here decides what a staff member may do.
 */
export async function adminApi<T>(
  path: string,
  init: { method?: "GET" | "POST"; body?: unknown; token?: string } = {},
): Promise<ApiResult<T>> {
  const token = init.token ?? (await cookies()).get(STAFF_COOKIE)?.value;
  if (!token) return { ok: false, error: { status: 401, code: "STAFF_AUTH_REQUIRED", message: "Sign in again" } };
  return call<T>(`/admin${path}`, { method: init.method, body: init.body, token });
}

/** Sign-in only: the one admin call made without a session. */
export function publicAdminApi<T>(path: string, body: unknown): Promise<ApiResult<T>> {
  return call<T>(`/admin${path}`, { method: "POST", body });
}

async function call<T>(path: string, init: { method?: string; body?: unknown; token?: string }): Promise<ApiResult<T>> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method: init.method ?? (init.body === undefined ? "GET" : "POST"),
      headers: {
        Accept: "application/json",
        ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(init.token ? { Authorization: `Staff ${init.token}` } : {}),
      },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      cache: "no-store",
    });
  } catch {
    return { ok: false, error: { status: 503, code: "API_UNREACHABLE", message: "The Splivo API is not reachable" } };
  }
  const text = await res.text();
  const json = text ? safeJson(text) : null;
  if (!res.ok) {
    const body = (json ?? {}) as { code?: string; message?: string | string[] };
    const message = Array.isArray(body.message) ? body.message.join("; ") : (body.message ?? res.statusText);
    return { ok: false, error: { status: res.status, code: body.code ?? `HTTP_${res.status}`, message } };
  }
  return { ok: true, data: json as T };
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/**
 * For Server Component reads: an ended session sends the staff member back to
 * sign-in; anything else is returned so the page can show it.
 */
export async function load<T>(path: string): Promise<ApiResult<T>> {
  const r = await adminApi<T>(path);
  if (!r.ok && r.error.status === 401) redirect("/login?expired=1");
  if (!r.ok && r.error.code === "PASSWORD_CHANGE_REQUIRED") redirect("/login/password");
  return r;
}

/** Builds a query string from defined, non-empty values. */
export function qs(params: Record<string, string | number | boolean | undefined | null>): string {
  const u = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== "") u.set(k, String(v));
  const s = u.toString();
  return s ? `?${s}` : "";
}

export function cookieOptions(maxAgeSeconds: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict" as const,
    path: "/",
    maxAge: maxAgeSeconds,
  };
}
