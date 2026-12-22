"use client";

import { useActionState } from "react";
import type { ActionState } from "@/lib/submit";

type Action = (state: ActionState, form: FormData) => Promise<ActionState>;

interface CaseData {
  scope: { id: string; kind: string; name: string | null; status: string };
  record: Record<string, unknown> & { type: "expense" | "settlement" };
  redacted: string[];
}

function rupees(paise: unknown): string {
  const s = String(paise ?? "");
  if (!/^-?\d+$/.test(s)) return "—";
  const neg = s.startsWith("-");
  const d = (neg ? s.slice(1) : s).padStart(3, "0");
  const whole = d.slice(0, -2);
  const grouped = whole.length > 3 ? `${whole.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",")},${whole.slice(-3)}` : whole;
  return `${neg ? "−" : ""}₹${grouped}.${d.slice(-2)}`;
}

const at = (iso: unknown) =>
  typeof iso === "string" ? new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(new Date(iso)) : "—";

/** Opens the disputed record only after a reason is given; the API audits the view. */
export function CaseView({ action }: { action: Action }) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(action, {});
  const data = state.ok ? (state.data as CaseData) : null;
  if (!data) {
    return (
      <form action={formAction} className="space-y-3">
        <label className="block text-xs font-medium text-slate-600">
          Why do you need to see the record? (saved in the audit log)
          <input name="reason" required minLength={5} maxLength={500} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        </label>
        {state.needsStepUp && (
          <input name="mfaCode" required placeholder="Authenticator code" className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" />
        )}
        <button disabled={pending} className="rounded-lg bg-slate-800 px-3 py-2 text-sm font-medium text-white disabled:opacity-50">
          {pending ? "Opening…" : "Open the disputed record"}
        </button>
        {state.error && <p className="text-sm text-red-700">{state.error}</p>}
      </form>
    );
  }
  const r = data.record as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  return (
    <div className="space-y-4 text-sm">
      <p className="text-xs text-slate-500">
        {data.scope.name ?? (data.scope.kind === "DIRECT" ? "Friend ledger" : "Group")} · {data.scope.status} ·{" "}
        <span className="font-mono">{data.scope.id}</span>
      </p>
      {r.type === "expense" ? (
        <>
          <div>
            <p className="font-medium">{r.current.title}</p>
            <p className="text-slate-600">
              {rupees(r.current.amountPaise)} · {r.current.expenseDate} · {r.current.category} · split {String(r.current.splitMethod).toLowerCase()} ·
              status {r.status}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs uppercase text-slate-500">Paid by</p>
              {r.current.payers.map((p: { member: string; paidPaise: string }, i: number) => (
                <p key={i}>{p.member}: {rupees(p.paidPaise)}</p>
              ))}
            </div>
            <div>
              <p className="text-xs uppercase text-slate-500">Shares</p>
              {r.current.shares.map((p: { member: string; sharePaise: string }, i: number) => (
                <p key={i}>{p.member}: {rupees(p.sharePaise)}</p>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs uppercase text-slate-500">Version history</p>
            {r.history.map((h: { versionNo: number; amountPaise: string; reason: string | null; at: string }) => (
              <p key={h.versionNo}>
                v{h.versionNo} · {rupees(h.amountPaise)} · {at(h.at)}
                {h.reason ? ` · “${h.reason}”` : ""}
              </p>
            ))}
          </div>
          <p className="text-xs text-slate-500">Receipts attached: {r.current.receipts} (not shown)</p>
        </>
      ) : (
        <>
          <div>
            <p className="font-medium">
              {r.from} → {r.to}: {rupees(r.amountPaise)}
            </p>
            <p className="text-slate-600">
              {r.method} · paid on {r.paidDate ?? "—"} · status {r.status} · payment reference {r.hasPaymentReference ? "given (hidden)" : "none"}
            </p>
          </div>
          <div>
            <p className="text-xs uppercase text-slate-500">Status history</p>
            {r.history.map((h: { from: string | null; to: string; reason: string | null; at: string }, i: number) => (
              <p key={i}>
                {h.from ?? "—"} → {h.to} · {at(h.at)}
                {h.reason ? ` · “${h.reason}”` : ""}
              </p>
            ))}
          </div>
          <p className="text-xs text-slate-500">Proof files: {r.proofs} (not shown)</p>
        </>
      )}
      <p className="rounded-lg bg-slate-50 p-2 text-xs text-slate-500">Redacted: {data.redacted.join(", ")}.</p>
    </div>
  );
}
