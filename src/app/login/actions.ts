"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import QRCode from "qrcode";
import { adminApi, cookieOptions, ENROLLED_COOKIE, PENDING_COOKIE, publicAdminApi, STAFF_COOKIE } from "@/lib/api";

export interface LoginState {
  error?: string;
}

/** Step 1: email + password → a short MFA_PENDING session (10 minutes). */
export async function signIn(_: LoginState, form: FormData): Promise<LoginState> {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!email || !password) return { error: "Enter your email and password." };
  const r = await publicAdminApi<{ token: string; mfaEnrolled: boolean }>("/auth/login", { email, password });
  if (!r.ok) {
    return {
      error:
        r.error.code === "ACCOUNT_LOCKED"
          ? "Too many attempts. Try again in 15 minutes."
          : r.error.code === "API_UNREACHABLE"
            ? "The Splivo API is not reachable."
            : "Email or password is incorrect.",
    };
  }
  const jar = await cookies();
  jar.delete(STAFF_COOKIE);
  jar.set(PENDING_COOKIE, r.data.token, cookieOptions(10 * 60));
  jar.set(ENROLLED_COOKIE, r.data.mfaEnrolled ? "1" : "0", cookieOptions(10 * 60));
  redirect("/login/mfa");
}

export interface SetupState {
  secret?: string;
  qr?: string;
  error?: string;
}

/** First sign-in: a new authenticator secret, shown as a QR code and as text. */
export async function startEnrolment(): Promise<SetupState> {
  const token = (await cookies()).get(PENDING_COOKIE)?.value;
  if (!token) return { error: "Your sign-in expired. Start again." };
  const r = await adminApi<{ secret: string; otpauthUrl: string }>("/auth/mfa/setup", { method: "POST", token });
  if (!r.ok) return { error: r.error.message };
  const qr = await QRCode.toDataURL(r.data.otpauthUrl, { margin: 1, width: 220 });
  return { secret: r.data.secret, qr };
}

export interface VerifyState {
  error?: string;
  recoveryCodes?: string[];
  next?: string;
}

/** Step 2: a 6-digit code (or a recovery code) → the ACTIVE session cookie (12 hours). */
export async function verifyMfa(_: VerifyState, form: FormData): Promise<VerifyState> {
  const jar = await cookies();
  const token = jar.get(PENDING_COOKIE)?.value;
  if (!token) return { error: "Your sign-in expired. Start again." };
  const code = String(form.get("code") ?? "").replace(/\s/g, "");
  const recoveryCode = String(form.get("recoveryCode") ?? "").trim();
  const body = recoveryCode ? { recoveryCode } : { code };
  const r = await adminApi<{ token: string; mustChangePassword: boolean; recoveryCodes?: string[] }>("/auth/mfa/verify", {
    method: "POST",
    token,
    body,
  });
  if (!r.ok) {
    return { error: r.error.code === "ACCOUNT_LOCKED" ? "Too many attempts. Try again in 15 minutes." : "That code did not work." };
  }
  jar.delete(PENDING_COOKIE);
  jar.delete(ENROLLED_COOKIE);
  jar.set(STAFF_COOKIE, r.data.token, cookieOptions(12 * 60 * 60));
  const next = r.data.mustChangePassword ? "/login/password" : "/dashboard";
  // Recovery codes are shown once, before moving on.
  if (r.data.recoveryCodes?.length) return { recoveryCodes: r.data.recoveryCodes, next };
  redirect(next);
}

export interface PasswordState {
  error?: string;
}

export async function changePassword(_: PasswordState, form: FormData): Promise<PasswordState> {
  const currentPassword = String(form.get("currentPassword") ?? "");
  const newPassword = String(form.get("newPassword") ?? "");
  if (newPassword !== String(form.get("confirmPassword") ?? "")) return { error: "The new passwords do not match." };
  const r = await adminApi("/auth/password", { method: "POST", body: { currentPassword, newPassword } });
  if (!r.ok) {
    if (r.error.status === 401 && r.error.code !== "INVALID_CREDENTIALS") redirect("/login?expired=1");
    return { error: r.error.message };
  }
  redirect("/dashboard");
}

export async function signOut() {
  await adminApi("/auth/logout", { method: "POST" });
  const jar = await cookies();
  jar.delete(STAFF_COOKIE);
  jar.delete(PENDING_COOKIE);
  jar.delete(ENROLLED_COOKIE);
  redirect("/login");
}
