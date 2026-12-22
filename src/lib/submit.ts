import "server-only";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { adminApi } from "./api";

export interface ActionState {
  ok?: boolean;
  message?: string;
  error?: string;
  /** The API asked for a fresh MFA code (privileged action, A07). */
  needsStepUp?: boolean;
  data?: unknown;
}

/** The reason typed in a privileged form; the API also requires it (5–500 characters). */
export const reasonOf = (form: FormData) => String(form.get("reason") ?? "").trim();

/**
 * Runs one admin mutation from a Server Action. If the form carries an MFA
 * code, it first re-confirms MFA (step-up), then calls the API. The API is the
 * only place that decides whether the staff member may do this.
 */
export async function submit(path: string, body: unknown, form: FormData, success: string): Promise<ActionState> {
  const mfa = String(form.get("mfaCode") ?? "").replace(/\s/g, "");
  if (mfa) {
    const stepUp = await adminApi("/auth/step-up", {
      method: "POST",
      body: /^\d{6}$/.test(mfa) ? { code: mfa } : { recoveryCode: mfa },
    });
    if (!stepUp.ok) {
      if (stepUp.error.status === 401 && stepUp.error.code !== "MFA_INVALID") redirect("/login?expired=1");
      return { needsStepUp: true, error: "That code did not work. Try the next one." };
    }
  }
  const r = await adminApi(path, { method: "POST", body });
  if (!r.ok) {
    if (r.error.status === 401) redirect("/login?expired=1");
    if (r.error.code === "STEP_UP_REQUIRED") {
      return { needsStepUp: true, error: "This is a privileged action. Enter a code from your authenticator app to confirm." };
    }
    return { error: r.error.message };
  }
  refresh();
  return { ok: true, message: success, data: r.data };
}
