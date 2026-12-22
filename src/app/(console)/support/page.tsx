import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Badge, ErrorBox, Filters, FilterSelect, Loading, one, PageHeader, Pager, Rule, statusTone, Table, Td, when, type SearchParams } from "@/components/page";
import { load, qs } from "@/lib/api";

export const metadata: Metadata = { title: "Support & disputes" };

interface TicketRow {
  id: string;
  subject: string;
  status: string;
  owner: string;
  assignedTo: string | null;
  dispute: { status: string; record: string } | null;
  messages: number;
  createdAt: string;
  updatedAt: string;
}

async function Body({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const params = { status: one(sp.status), assigned: one(sp.assigned), disputes: one(sp.disputes) };
  const page = Number(one(sp.page) ?? 1) || 1;
  const r = await load<{ items: TicketRow[]; page: number; limit: number; total: number }>(`/tickets${qs({ ...params, page })}`);
  return (
    <>
      <Filters>
        <FilterSelect
          name="status"
          label="Status"
          value={params.status}
          options={[["", "Open and in progress"], ["OPEN", "Open"], ["IN_PROGRESS", "In progress"], ["RESOLVED", "Resolved"], ["CLOSED", "Closed"]]}
        />
        <FilterSelect name="assigned" label="Assigned" value={params.assigned} options={[["", "Anyone"], ["me", "To me"], ["none", "Unassigned"]]} />
        <FilterSelect name="disputes" label="Type" value={params.disputes} options={[["", "All tickets"], ["true", "Disputes only"]]} />
      </Filters>
      {!r.ok ? (
        <ErrorBox error={r.error} />
      ) : (
        <>
          <Table columns={["Subject", "From", "Status", "Dispute", "Assigned", "Updated"]} empty="The queue is empty.">
            {r.data.items.map((t) => (
              <tr key={t.id}>
                <Td>
                  <Link href={`/support/${t.id}`} className="font-medium text-brand underline">{t.subject}</Link>
                  <p className="text-xs text-slate-500">{t.messages} message{t.messages === 1 ? "" : "s"}</p>
                </Td>
                <Td>{t.owner}</Td>
                <Td><Badge tone={statusTone(t.status)}>{t.status}</Badge></Td>
                <Td>{t.dispute ? <Badge tone={statusTone(t.dispute.status)}>{t.dispute.record} · {t.dispute.status}</Badge> : "—"}</Td>
                <Td>{t.assignedTo ?? <span className="text-amber-700">Unassigned</span>}</Td>
                <Td>{when(t.updatedAt)}</Td>
              </tr>
            ))}
          </Table>
          <Pager page={r.data.page} limit={r.data.limit} total={r.data.total} params={params} />
        </>
      )}
    </>
  );
}

/** A05: ticket queue, oldest first. */
export default function SupportPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <PageHeader title="Support & disputes" description="Tickets and disputes raised from the app. Oldest waiting first." />
      <Suspense fallback={<Loading />}>
        <Body searchParams={searchParams} />
      </Suspense>
      <Rule>Support facilitates. Staff cannot confirm a payment for a receiver, verify bank transfers or rewrite the ledger.</Rule>
    </>
  );
}
