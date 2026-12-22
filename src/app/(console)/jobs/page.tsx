import type { Metadata } from "next";
import { Suspense } from "react";
import { ActionForm } from "@/components/action-form";
import { Badge, Card, ErrorBox, FilterInput, Filters, FilterSelect, Loading, one, PageHeader, Pager, Rule, Section, statusTone, Table, Td, when, type SearchParams } from "@/components/page";
import { load, qs } from "@/lib/api";
import { can, requireStaff } from "@/lib/staff-session";
import { retryJob } from "../actions";

export const metadata: Metadata = { title: "Jobs & notifications" };

interface JobRow {
  id: string;
  kind: string;
  status: string;
  attempts: number;
  lastError: string | null;
  availableAt: string;
  createdAt: string;
}
interface Stats {
  byKind: { kind: string; n: number }[];
  deliveries: { status: string; n: number }[];
  topErrors: { error: string; n: number }[];
}

async function JobsTable({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const params = { status: one(sp.status) ?? "FAILED", kind: one(sp.kind) };
  const page = Number(one(sp.page) ?? 1) || 1;
  const [me, r] = await Promise.all([
    requireStaff(),
    load<{ items: JobRow[]; page: number; limit: number; total: number; last24h: { kind: string; status: string; n: number }[] }>(`/jobs${qs({ ...params, page })}`),
  ]);
  const mayRetry = can(me, "jobs.retry");
  return (
    <>
      <Filters>
        <FilterSelect name="status" label="Status" value={params.status} options={[["FAILED", "Failed"], ["QUEUED", "Queued"], ["RUNNING", "Running"], ["DONE", "Done"]]} />
        <FilterInput name="kind" label="Kind" value={params.kind} placeholder="PUSH_SEND, RECURRING_GENERATE…" />
      </Filters>
      {!r.ok ? (
        <ErrorBox error={r.error} />
      ) : (
        <>
          <Card className="mb-4">
            <p className="mb-2 text-xs uppercase tracking-wide text-slate-500">Last 24 hours</p>
            <div className="flex flex-wrap gap-2">
              {r.data.last24h.length === 0 && <span className="text-sm text-slate-500">No jobs.</span>}
              {r.data.last24h.map((k) => (
                <Badge key={`${k.kind}-${k.status}`} tone={statusTone(k.status)}>
                  {k.kind} · {k.status} · {k.n}
                </Badge>
              ))}
            </div>
          </Card>
          <Table columns={["Kind", "Status", "Attempts", "Last error", "Created", ...(mayRetry ? ["Retry"] : [])]} empty="No jobs with this status.">
            {r.data.items.map((j) => (
              <tr key={j.id}>
                <Td>
                  <p className="font-mono text-xs">{j.kind}</p>
                  <p className="font-mono text-[11px] text-slate-400">{j.id}</p>
                </Td>
                <Td><Badge tone={statusTone(j.status)}>{j.status}</Badge></Td>
                <Td>{j.attempts}</Td>
                <Td className="max-w-sm break-words text-xs text-slate-600">{j.lastError ?? "—"}</Td>
                <Td>{when(j.createdAt)}</Td>
                {mayRetry && (
                  <Td className="min-w-64">
                    {j.status === "FAILED" ? <ActionForm action={retryJob.bind(null, j.id)} submitLabel="Retry" reason="e.g. Provider outage resolved" /> : "—"}
                  </Td>
                )}
              </tr>
            ))}
          </Table>
          <Pager page={r.data.page} limit={r.data.limit} total={r.data.total} params={params} />
        </>
      )}
    </>
  );
}

async function NotificationStats() {
  const r = await load<Stats>("/notifications/stats");
  if (!r.ok) return <ErrorBox error={r.error} />;
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Card>
        <p className="mb-2 text-xs uppercase tracking-wide text-slate-500">Notifications by kind (30 days)</p>
        {r.data.byKind.map((k) => (
          <p key={k.kind} className="flex justify-between text-sm"><span className="font-mono text-xs">{k.kind}</span><span>{k.n}</span></p>
        ))}
        {r.data.byKind.length === 0 && <p className="text-sm text-slate-500">None.</p>}
      </Card>
      <Card>
        <p className="mb-2 text-xs uppercase tracking-wide text-slate-500">Push deliveries</p>
        {r.data.deliveries.map((d) => (
          <p key={d.status} className="flex justify-between text-sm"><Badge tone={statusTone(d.status)}>{d.status}</Badge><span>{d.n}</span></p>
        ))}
        {r.data.deliveries.length === 0 && <p className="text-sm text-slate-500">None.</p>}
      </Card>
      <Card>
        <p className="mb-2 text-xs uppercase tracking-wide text-slate-500">Top push errors</p>
        {r.data.topErrors.map((e) => (
          <p key={e.error} className="flex justify-between gap-2 text-sm"><span className="truncate font-mono text-xs">{e.error}</span><span>{e.n}</span></p>
        ))}
        {r.data.topErrors.length === 0 && <p className="text-sm text-slate-500">None.</p>}
      </Card>
    </div>
  );
}

/** A06: queue health and idempotent retry. Notification text is never shown here. */
export default function JobsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <PageHeader title="Jobs & notifications" description="Background jobs (push, recurring drafts, exports, clean-up) and delivery health." />
      <Suspense fallback={<Loading />}>
        <JobsTable searchParams={searchParams} />
      </Suspense>
      <Section title="Notifications">
        <Suspense fallback={<Loading />}>
          <NotificationStats />
        </Suspense>
      </Section>
      <Rule>
        Retrying is safe: drafts are unique per schedule and date, pushes are de-duplicated per device, and nothing posts money automatically.
        Counts only; notification text and amounts are never shown.
      </Rule>
    </>
  );
}
