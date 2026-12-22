import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ActionForm, inputClass } from "@/components/action-form";
import { Badge, Card, ErrorBox, Loading, Rule, Section, statusTone, when } from "@/components/page";
import { load } from "@/lib/api";
import { can, requireStaff } from "@/lib/staff-session";
import { assignTicket, replyTicket, resolveDispute, setTicketStatus, viewCase } from "../../actions";
import { CaseView } from "./case-view";

export const metadata: Metadata = { title: "Ticket" };

interface Ticket {
  id: string;
  subject: string;
  status: string;
  scopeId: string | null;
  createdAt: string;
  owner: { id: string; displayName: string; email: string | null; status: string };
  assignedTo: { id: string; email: string } | null;
  attachments: number;
  dispute: {
    id: string;
    status: string;
    record: "expense" | "settlement";
    recordId: string;
    reason: string;
    raisedBy: string;
    createdAt: string;
    resolvedAt: string | null;
  } | null;
  messages: { id: string; from: "user" | "staff"; staff: string | null; body: string; createdAt: string }[];
}

async function Body({ params }: { params: Promise<{ ticketId: string }> }) {
  const { ticketId } = await params;
  const [me, r] = await Promise.all([requireStaff(), load<Ticket>(`/tickets/${ticketId}`)]);
  if (!r.ok) return <ErrorBox error={r.error} />;
  const t = r.data;
  const write = can(me, "tickets.write") && t.status !== "CLOSED";
  return (
    <>
      <header className="mb-6">
        <h1 className="text-2xl font-semibold">{t.subject}</h1>
        <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-600">
          <Badge tone={statusTone(t.status)}>{t.status}</Badge>
          <span>
            from <Link href={`/users/${t.owner.id}`} className="text-brand underline">{t.owner.displayName}</Link> ({t.owner.email ?? "no email"})
          </span>
          <span>· opened {when(t.createdAt)}</span>
          <span>· {t.assignedTo ? `assigned to ${t.assignedTo.email}` : "unassigned"}</span>
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div>
          <Section title="Conversation">
            <ol className="space-y-3">
              {t.messages.map((m) => (
                <li key={m.id} className={`rounded-xl border p-3 text-sm ${m.from === "staff" ? "ml-8 border-teal-200 bg-teal-50" : "mr-8 border-slate-200 bg-white"}`}>
                  <p className="mb-1 text-xs text-slate-500">
                    {m.from === "staff" ? (m.staff ?? "Support") : t.owner.displayName} · {when(m.createdAt)}
                  </p>
                  <p className="whitespace-pre-wrap">{m.body}</p>
                </li>
              ))}
            </ol>
            {t.attachments > 0 && <p className="mt-2 text-xs text-slate-500">{t.attachments} attachment(s), not shown.</p>}
          </Section>
          {write && (
            <Section title="Reply">
              <ActionForm action={replyTicket.bind(null, t.id)} submitLabel="Send reply">
                <textarea name="body" required maxLength={4000} rows={4} className={inputClass} placeholder="The user sees this as “Splivo support”." />
              </ActionForm>
            </Section>
          )}
        </div>

        <aside className="space-y-4">
          {write && (
            <Card>
              <p className="mb-2 text-sm font-medium">Assignment and status</p>
              {t.assignedTo?.id !== me.id && <ActionForm action={assignTicket.bind(null, t.id)} submitLabel="Assign to me" />}
              <div className="mt-3">
                <ActionForm action={setTicketStatus.bind(null, t.id)} submitLabel="Update status" inline>
                  <select name="status" defaultValue={t.status === "OPEN" ? "IN_PROGRESS" : "RESOLVED"} className="rounded-lg border border-slate-300 px-2 py-2 text-sm">
                    <option value="IN_PROGRESS">In progress</option>
                    <option value="RESOLVED">Resolved</option>
                    <option value="CLOSED">Closed</option>
                  </select>
                </ActionForm>
              </div>
            </Card>
          )}

          {t.dispute && (
            <Card>
              <p className="text-sm font-medium">
                Dispute about {t.dispute.record === "expense" ? "an expense" : "a settlement"} <Badge tone={statusTone(t.dispute.status)}>{t.dispute.status}</Badge>
              </p>
              <p className="mt-2 text-sm text-slate-600">
                Raised by {t.dispute.raisedBy}: “{t.dispute.reason}”
              </p>
              <p className="mt-1 font-mono text-[11px] text-slate-400">{t.dispute.recordId}</p>
              <p className="mt-3 text-xs text-slate-500">Balances do not change because a dispute is open.</p>
            </Card>
          )}

          {t.dispute && can(me, "groups.case_view") && (
            <Card>
              <p className="mb-2 text-sm font-medium">Disputed record</p>
              <CaseView action={viewCase.bind(null, t.id)} />
            </Card>
          )}

          {t.dispute?.status === "OPEN" && can(me, "disputes.resolve") && (
            <Card>
              <p className="mb-2 text-sm font-medium">Record the outcome</p>
              <ActionForm action={resolveDispute.bind(null, t.id)} submitLabel="Record outcome">
                <select name="outcome" className="w-full rounded-lg border border-slate-300 px-2 py-2 text-sm">
                  <option value="RESOLVED">Resolved: the people involved agreed</option>
                  <option value="REJECTED">Closed without changes</option>
                </select>
                <textarea name="note" required minLength={5} maxLength={2000} rows={3} className={inputClass} placeholder="Shown to the person who raised it" />
              </ActionForm>
              <p className="mt-2 text-xs text-slate-500">
                No ledger change is made here. If a correction is agreed, the people involved edit or reverse the record in the app.
              </p>
            </Card>
          )}
        </aside>
      </div>
    </>
  );
}

export default function TicketPage({ params }: { params: Promise<{ ticketId: string }> }) {
  return (
    <>
      <Link href="/support" className="text-sm text-brand underline">← Support queue</Link>
      <div className="mt-4">
        <Suspense fallback={<Loading />}>
          <Body params={params} />
        </Suspense>
      </div>
      <Rule>Opening this ticket was logged. Proof files and payment references stay redacted.</Rule>
    </>
  );
}
