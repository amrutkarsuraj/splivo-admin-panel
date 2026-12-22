import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ErrorBox, FilterInput, Filters, Loading, one, PageHeader, Rule, Section, Stat, type SearchParams } from "@/components/page";
import { load, qs } from "@/lib/api";

export const metadata: Metadata = { title: "Operations" };

type Counts = Record<string, number>;
interface Dashboard {
  range: { from: string; to: string };
  users: { byStatus: Counts; newInRange: number; activeSessions30d: number };
  groups: { byStatus: Counts; newInRange: number; scopesWithBalanceMismatch: number };
  jobs: { byStatus: Counts; failedInRange: number; overdue: number };
  notifications: { pushByStatus: Counts };
  recurring: { schedulesByStatus: Counts; occurrencesInRange: Counts };
  support: { ticketsByStatus: Counts; unassigned: number; openDisputes: number; pendingAccountRequests: number };
  staff: { activeSessions: number };
}

const sum = (c: Counts) => Object.values(c).reduce((a, b) => a + b, 0);

async function Body({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const from = one(sp.from);
  const to = one(sp.to);
  const r = await load<Dashboard>(`/dashboard${qs({ from, to })}`);
  if (!r.ok) return <ErrorBox error={r.error} />;
  const d = r.data;
  const pushFailed = d.notifications.pushByStatus.FAILED ?? 0;
  return (
    <>
      <Filters>
        <FilterInput name="from" label="From" type="date" value={from} />
        <FilterInput name="to" label="To" type="date" value={to} />
      </Filters>
      <p className="text-xs text-slate-500">
        Range figures cover {d.range.from.slice(0, 10)} to {d.range.to.slice(0, 10)} (UTC). Other figures are current totals.
      </p>

      {d.groups.scopesWithBalanceMismatch > 0 && (
        <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {d.groups.scopesWithBalanceMismatch} ledger(s) have a balance projection mismatch. Freeze them from{" "}
          <Link href="/groups?flagged=true" className="underline">Groups</Link> and reconcile from the event history.
        </p>
      )}

      <Section title="People and groups">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="Users" value={sum(d.users.byStatus)} />
          <Stat label="New users in range" value={d.users.newInRange} />
          <Stat label="Active app sessions (30 days)" value={d.users.activeSessions30d} />
          <Stat label="Suspended users" value={d.users.byStatus.SUSPENDED ?? 0} tone={(d.users.byStatus.SUSPENDED ?? 0) > 0 ? "warn" : undefined} />
          <Stat label="Groups" value={sum(d.groups.byStatus)} />
          <Stat label="New groups in range" value={d.groups.newInRange} />
          <Stat label="Frozen groups" value={d.groups.byStatus.FROZEN ?? 0} tone={(d.groups.byStatus.FROZEN ?? 0) > 0 ? "warn" : undefined} />
          <Stat label="Balance mismatches" value={d.groups.scopesWithBalanceMismatch} tone={d.groups.scopesWithBalanceMismatch > 0 ? "bad" : undefined} />
        </div>
      </Section>

      <Section title="Support queue" actions={<Link href="/support" className="text-sm text-brand underline">Open queue</Link>}>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="Open tickets" value={(d.support.ticketsByStatus.OPEN ?? 0) + (d.support.ticketsByStatus.IN_PROGRESS ?? 0)} />
          <Stat label="Unassigned" value={d.support.unassigned} tone={d.support.unassigned > 0 ? "warn" : undefined} />
          <Stat label="Open disputes" value={d.support.openDisputes} />
          <Stat label="Data / deletion requests" value={d.support.pendingAccountRequests} tone={d.support.pendingAccountRequests > 0 ? "warn" : undefined} />
        </div>
      </Section>

      <Section title="Jobs, notifications and recurring" actions={<Link href="/jobs" className="text-sm text-brand underline">Open jobs</Link>}>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="Failed jobs in range" value={d.jobs.failedInRange} tone={d.jobs.failedInRange > 0 ? "bad" : undefined} />
          <Stat label="Overdue queued jobs" value={d.jobs.overdue} tone={d.jobs.overdue > 0 ? "warn" : undefined} />
          <Stat label="Push sent in range" value={d.notifications.pushByStatus.SENT ?? 0} />
          <Stat label="Push failed in range" value={pushFailed} tone={pushFailed > 0 ? "warn" : undefined} />
          <Stat label="Active schedules" value={d.recurring.schedulesByStatus.ACTIVE ?? 0} />
          <Stat label="Paused schedules" value={d.recurring.schedulesByStatus.PAUSED ?? 0} />
          <Stat label="Drafts created in range" value={sum(d.recurring.occurrencesInRange)} />
          <Stat label="Staff signed in" value={d.staff.activeSessions} />
        </div>
      </Section>
    </>
  );
}

/** A02: aggregated operational data only; no expense text or amounts. */
export default function DashboardPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <PageHeader title="Operations" description="Counts and queues across Splivo. Aggregates only: no private expense text or amounts." />
      <Suspense fallback={<Loading />}>
        <Body searchParams={searchParams} />
      </Suspense>
      <Rule>Data here is aggregated. Opening a specific record happens through a support case and is audited.</Rule>
    </>
  );
}
