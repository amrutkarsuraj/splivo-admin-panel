"use client";

import { useActionState, type ReactNode } from "react";
import type { ActionState } from "@/lib/submit";

type Action = (state: ActionState, form: FormData) => Promise<ActionState>;

const field = "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand focus:outline-none";

/**
 * One admin mutation. Privileged forms ask for a reason (stored in the audit
 * log) and, when the API asks for it, a fresh authenticator code (step-up).
 */
export function ActionForm({
  action,
  submitLabel,
  reason,
  danger,
  inline,
  children,
  result,
}: {
  action: Action;
  submitLabel: string;
  /** Placeholder for the required reason field; omit for non-privileged actions. */
  reason?: string;
  danger?: boolean;
  inline?: boolean;
  children?: ReactNode;
  /** How to show returned data that must be seen once (e.g. a temporary password). */
  result?: "temporaryPassword" | "recoveryCodes";
}) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(action, {});
  const data = state.data as { temporaryPassword?: string; recoveryCodes?: string[] } | undefined;
  return (
    <form action={formAction} className={inline ? "flex flex-wrap items-end gap-2" : "space-y-3"}>
      {children}
      {reason !== undefined && (
        <label className={`block text-xs font-medium text-slate-600 ${inline ? "min-w-56 flex-1" : ""}`}>
          Reason (saved in the audit log)
          <input name="reason" required minLength={5} maxLength={500} placeholder={reason} className={field} />
        </label>
      )}
      {state.needsStepUp && (
        <label className="block text-xs font-medium text-slate-600">
          Authenticator code (or a recovery code)
          <input name="mfaCode" required autoComplete="one-time-code" autoFocus className={`${field} font-mono tracking-widest`} />
        </label>
      )}
      <button
        disabled={pending}
        className={`rounded-lg px-3 py-2 text-sm font-medium text-white disabled:opacity-50 ${danger ? "bg-red-600" : "bg-brand"}`}
      >
        {pending ? "Working…" : submitLabel}
      </button>
      {state.error && (
        <p role="alert" className="w-full text-sm text-red-700">
          {state.error}
        </p>
      )}
      {state.ok && state.message && <p className="w-full text-sm text-emerald-700">{state.message}</p>}
      {state.ok && result === "temporaryPassword" && data?.temporaryPassword && (
        <p className="w-full rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
          Temporary password (shown once, share it privately): <span className="font-mono font-semibold">{data.temporaryPassword}</span>
        </p>
      )}
      {state.ok && result === "recoveryCodes" && data?.recoveryCodes && (
        <ul className="grid w-full grid-cols-2 gap-1 rounded-lg bg-amber-50 p-3 font-mono text-sm text-amber-900">
          {data.recoveryCodes.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
      )}
    </form>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block text-xs font-medium text-slate-600">
      {label}
      <div className="mt-1">{children}</div>
    </label>
  );
}

export const inputClass = "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand focus:outline-none";
