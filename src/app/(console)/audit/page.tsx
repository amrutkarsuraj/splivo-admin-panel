import type { Metadata } from "next";
import { Suspense } from "react";
import { Card, ErrorBox, FilterInput, Filters, FilterSelect, Loading, one, PageHeader, Pager, Rule, Section, Table, Td, when, type SearchParams } from "@/components/page";
import { load, qs } from "@/lib/api";
import { can, requireStaff } from "@/lib/staff-session";

export const metadata: Metadata = { title: "Audit log" };

interface Entry {
  id: string;
  createdAt: string;
  actor: { type: "staff" | "user" | "system"; id: string | null; label: string };
  action: string;
  targetType: string;
  targetId: string | null;
  reason: string | null;
  requestId: string;
  metadata: unknown;
}

const KEYS = ["actor", "staffId", "userId", "action", "targetId", "from", "to"] as const;

const EXPORT_MESSAGES: Record<string, string> = {
  step_up: "Exporting is privileged. Enter a code from your authenticator app and try again.",
  bad_code: "That authenticator code did not work.",
  denied: "Your role does not include exporting the audit log.",
  failed: "The export could not be created. Check the filters and the reason.",
};

async function Body({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const params = Object.fromEntries(KEYS.map((k) => [k, one(sp[k])])) as Record<(typeof KEYS)[number], string | undefined>;
  const page = Number(one(sp.page) ?? 1) || 1;
  const exportState = one(sp.export);
  const [me, r] = await Promise.all([requireStaff(), load<{ items: Entry[]; page: number; limit: number; total: number }>(`/audit${qs({ ...params, page, limit: 50 })}`)]);
  return (
    <>
      <Filters>
        <FilterSelect name="actor" label="Actor" value={params.actor} options={[["", "Anyone"], ["staff", "Staff"], ["user", "App users"], ["system", "System"]]} />
        <FilterInput name="action" label="Action" value={params.action} placeholder="USER_SUSPENDED" />
        <FilterInput name="targetId" label="Record ID" value={params.targetId} />
        <FilterInput name="staffId" label="Staff ID" value={params.staffId} />
        <FilterInput name="userId" label="User ID" value={params.userId} />
        <FilterInput name="from" label="From" type="date" value={params.from} />
        <FilterInput name="to" label="To" type="date" value={params.to} />
      </Filters>
      {!r.ok ? (
        <ErrorBox error={r.error} />
      ) : (
        <>
          <Table columns={["When", "Actor", "Action", "Target", "Reason", "Request"]} empty="No entries match.">
            {r.data.items.map((e) => (
              <tr key={e.id}>
                <Td className="whitespace-nowrap">{when(e.createdAt)}</Td>
                <Td>
                  <p>{e.actor.label}</p>
                  <p className="text-xs text-slate-500">{e.actor.type}</p>
                </Td>
                <Td mono>{e.action}</Td>
                <Td>
                  <p className="text-xs">{e.targetType}</p>
                  <p className="font-mono text-[11px] text-slate-400">{e.targetId ?? ""}</p>
                </Td>
                <Td className="max-w-xs text-xs">{e.reason ?? "—"}</Td>
                <Td mono className="text-slate-400">{e.requestId.slice(0, 12)}</Td>
              </tr>
            ))}
          </Table>
          <Pager page={r.data.page} limit={r.data.limit} total={r.data.total} params={params} />
        </>
      )}

      {can(me, "audit.export") && (
        <Section title="Export">
          <Card>
            <form method="post" action="/audit-export" className="flex flex-wrap items-end gap-3">
              {KEYS.map((k) => (params[k] ? <input key={k} type="hidden" name={k} value={params[k]} /> : null))}
              <label className="min-w-72 flex-1 text-xs font-medium text-slate-600">
                Reason (saved in the audit log)
                <input name="reason" required minLength={5} maxLength={500} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" placeholder="e.g. Quarterly access review" />
              </label>
              <label className="text-xs font-medium text-slate-600">
                Authenticator code (if asked)
                <input name="mfaCode" autoComplete="one-time-code" className="mt-1 block w-40 rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm" />
              </label>
              <button className="rounded-lg bg-brand px-3 py-2 text-sm font-medium text-white">Download CSV</button>
            </form>
            {exportState && <p className="mt-2 text-sm text-red-700">{EXPORT_MESSAGES[exportState] ?? EXPORT_MESSAGES.failed}</p>}
            <p className="mt-2 text-xs text-slate-500">Uses the filters above, up to 10,000 rows. The export itself is recorded in this log.</p>
          </Card>
        </Section>
      )}
    </>
  );
}

/** A08: append-only; nothing can be edited or deleted from here (the database refuses it too). */
export default function AuditPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <PageHeader title="Audit log" description="Who did what, when, to which record, and why. Append-only." />
      <Suspense fallback={<Loading />}>
        <Body searchParams={searchParams} />
      </Suspense>
      <Rule>Audit entries cannot be edited or deleted: the database rejects changes to this table.</Rule>
    </>
  );
}
