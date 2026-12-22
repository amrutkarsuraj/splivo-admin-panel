import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ActionForm } from "@/components/action-form";
import { Badge, ErrorBox, Filters, FilterSelect, Loading, one, PageHeader, Pager, Rule, statusTone, Table, Td, when, type SearchParams } from "@/components/page";
import { load, qs } from "@/lib/api";
import { updateAccountRequest } from "../../actions";

export const metadata: Metadata = { title: "Data & deletion requests" };

interface RequestRow {
  id: string;
  kind: "EXPORT" | "DELETE";
  status: string;
  reason: string | null;
  createdAt: string;
  resolvedAt: string | null;
  user: { id: string; displayName: string; email: string | null; status: string };
}

const NEXT: Record<string, [string, string][]> = {
  PENDING: [["IN_REVIEW", "Start review"], ["REJECTED", "Decline"]],
  IN_REVIEW: [["COMPLETED", "Mark completed"], ["REJECTED", "Decline"]],
};

async function Body({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const status = one(sp.status);
  const page = Number(one(sp.page) ?? 1) || 1;
  const r = await load<{ items: RequestRow[]; page: number; limit: number; total: number }>(`/account-requests${qs({ status, page })}`);
  return (
    <>
      <Filters>
        <FilterSelect
          name="status"
          label="Status"
          value={status}
          options={[["", "Open (pending or in review)"], ["PENDING", "Pending"], ["IN_REVIEW", "In review"], ["COMPLETED", "Completed"], ["REJECTED", "Declined"]]}
        />
      </Filters>
      {!r.ok ? (
        <ErrorBox error={r.error} />
      ) : (
        <>
          <Table columns={["User", "Request", "Status", "Requested", "Next step"]} empty="No requests.">
            {r.data.items.map((q) => (
              <tr key={q.id}>
                <Td>
                  <Link href={`/users/${q.user.id}`} className="text-brand underline">{q.user.displayName}</Link>
                  <p className="text-xs text-slate-500">{q.user.email ?? "—"}</p>
                </Td>
                <Td>{q.kind === "DELETE" ? "Delete account" : "Copy of personal data"}</Td>
                <Td>
                  <Badge tone={statusTone(q.status)}>{q.status}</Badge>
                  {q.reason && <p className="mt-1 text-xs text-slate-500">{q.reason}</p>}
                </Td>
                <Td>{when(q.createdAt)}</Td>
                <Td className="min-w-80">
                  {NEXT[q.status] ? (
                    <ActionForm action={updateAccountRequest.bind(null, q.id)} submitLabel="Update" reason="What was checked or done">
                      <select name="status" className="rounded-lg border border-slate-300 px-2 py-1.5 text-sm">
                        {NEXT[q.status].map(([v, l]) => (
                          <option key={v} value={v}>{v === "COMPLETED" && q.kind === "DELETE" ? "Erase account now" : l}</option>
                        ))}
                      </select>
                    </ActionForm>
                  ) : (
                    <span className="text-xs text-slate-500">Closed {when(q.resolvedAt)}</span>
                  )}
                </Td>
              </tr>
            ))}
          </Table>
          <Pager page={r.data.page} limit={r.data.limit} total={r.data.total} params={{ status }} />
        </>
      )}
    </>
  );
}

/** BR-38 / M45: requests are tracked here; completing a DELETE request erases the account (backend eraseUser). */
export default function RequestsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <Link href="/users" className="text-sm text-brand underline">← Users</Link>
      <div className="mt-4">
        <PageHeader title="Data & deletion requests" description="Requests made from the app's Privacy screen. The user is notified at each step." />
        <Suspense fallback={<Loading />}>
          <Body searchParams={searchParams} />
        </Suspense>
      </div>
      <Rule>
        Completing a deletion request erases the account at once and cannot be undone: name, email, UPI ID, photo, sign-in, devices,
        notifications and personal records are removed, and shared history shows &quot;Former member&quot;. It is refused while the person still
        owes or is owed money, has a pending payment or an open dispute, or owns a group: debts are never cancelled.
      </Rule>
    </>
  );
}
