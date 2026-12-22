import Link from "next/link";
import type { ReactNode } from "react";

export function PageHeader({ title, description, actions }: { title: string; description: string; actions?: ReactNode }) {
  return (
    <header className="mb-6 flex items-start justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold">{title}</h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-600">{description}</p>
      </div>
      {actions}
    </header>
  );
}

export function Rule({ children }: { children: ReactNode }) {
  return <p className="mt-4 rounded-lg border border-slate-200 bg-white p-3 text-xs text-slate-600">{children}</p>;
}

export function Section({ title, children, actions }: { title: string; children: ReactNode; actions?: ReactNode }) {
  return (
    <section className="mt-8">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-base font-semibold">{title}</h2>
        {actions}
      </div>
      {children}
    </section>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-xl border border-slate-200 bg-white p-4 ${className}`}>{children}</div>;
}

export function Table({ columns, children, empty }: { columns: string[]; children: ReactNode; empty?: string }) {
  const rows = Array.isArray(children) ? children.filter(Boolean) : children ? [children] : [];
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
          <tr>
            {columns.map((c) => (
              <th key={c} className="px-4 py-3 font-medium">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.length ? (
            children
          ) : (
            <tr>
              <td colSpan={columns.length} className="px-4 py-12 text-center text-slate-500">
                {empty ?? "Nothing to show."}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export function Td({ children, mono, className = "" }: { children: ReactNode; mono?: boolean; className?: string }) {
  return <td className={`px-4 py-3 align-top ${mono ? "font-mono text-xs" : ""} ${className}`}>{children}</td>;
}

export function Stat({ label, value, tone }: { label: string; value: ReactNode; tone?: "warn" | "bad" }) {
  const color = tone === "bad" ? "text-red-700" : tone === "warn" ? "text-amber-700" : "text-slate-900";
  return (
    <Card>
      <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
      <p className={`mt-1 text-2xl font-semibold ${color}`}>{value}</p>
    </Card>
  );
}

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "good" | "warn" | "bad" }) {
  const colors = {
    neutral: "bg-slate-100 text-slate-700",
    good: "bg-emerald-50 text-emerald-800",
    warn: "bg-amber-50 text-amber-800",
    bad: "bg-red-50 text-red-800",
  }[tone];
  return <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${colors}`}>{children}</span>;
}

export const statusTone = (s: string): "neutral" | "good" | "warn" | "bad" =>
  ["ACTIVE", "DONE", "RESOLVED", "COMPLETED", "SENT", "CONFIRMED"].includes(s)
    ? "good"
    : ["SUSPENDED", "FAILED", "FROZEN", "REJECTED", "DISABLED"].includes(s)
      ? "bad"
      : ["OPEN", "PENDING", "IN_REVIEW", "QUEUED", "IN_PROGRESS", "DELETION_PENDING", "NEEDS_REVIEW"].includes(s)
        ? "warn"
        : "neutral";

/** A GET form for filters: works without JavaScript and keeps filters in the URL. */
export function Filters({ children }: { children: ReactNode }) {
  return (
    <form method="get" className="mb-4 flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-3">
      {children}
      <button className="rounded-lg bg-slate-800 px-3 py-2 text-sm font-medium text-white">Apply</button>
    </form>
  );
}

export function FilterInput({ name, label, value, placeholder, type = "text" }: { name: string; label: string; value?: string; placeholder?: string; type?: string }) {
  return (
    <label className="text-xs font-medium text-slate-600">
      {label}
      <input name={name} type={type} defaultValue={value} placeholder={placeholder} className="mt-1 block rounded-lg border border-slate-300 px-3 py-2 text-sm" />
    </label>
  );
}

export function FilterSelect({ name, label, value, options }: { name: string; label: string; value?: string; options: [string, string][] }) {
  return (
    <label className="text-xs font-medium text-slate-600">
      {label}
      <select name={name} defaultValue={value ?? ""} className="mt-1 block rounded-lg border border-slate-300 px-3 py-2 text-sm">
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Pager({ page, limit, total, params }: { page: number; limit: number; total: number; params: Record<string, string | undefined> }) {
  const pages = Math.max(1, Math.ceil(total / limit));
  const href = (p: number) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) u.set(k, v);
    u.set("page", String(p));
    return `?${u.toString()}`;
  };
  return (
    <div className="mt-3 flex items-center justify-between text-sm text-slate-600">
      <span>
        {total} result{total === 1 ? "" : "s"} · page {page} of {pages}
      </span>
      <span className="flex gap-3">
        {page > 1 && <Link href={href(page - 1)} className="text-brand underline">Previous</Link>}
        {page < pages && <Link href={href(page + 1)} className="text-brand underline">Next</Link>}
      </span>
    </div>
  );
}

export function ErrorBox({ error }: { error: { code: string; message: string } }) {
  return (
    <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
      {error.code === "PERMISSION_REQUIRED" ? "Your role does not include this screen." : error.message}{" "}
      <span className="font-mono text-xs text-red-500">({error.code})</span>
    </p>
  );
}

export function Loading() {
  return <p className="text-sm text-slate-500">Loading…</p>;
}

const dtf = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });
export const when = (iso: string | null | undefined) => (iso ? dtf.format(new Date(iso)) : "—");

/** Paise (decimal string) → ₹ with Indian grouping, without floating point. */
export function rupees(paise: string | null | undefined): string {
  if (!paise) return "—";
  const neg = paise.startsWith("-");
  const digits = (neg ? paise.slice(1) : paise).padStart(3, "0");
  const whole = digits.slice(0, -2);
  const grouped = whole.length > 3 ? `${whole.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",")},${whole.slice(-3)}` : whole;
  return `${neg ? "−" : ""}₹${grouped}.${digits.slice(-2)}`;
}

export type SearchParams = Promise<Record<string, string | string[] | undefined>>;
export const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
