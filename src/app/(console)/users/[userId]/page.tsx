import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ActionForm } from "@/components/action-form";
import { Badge, Card, ErrorBox, Loading, PageHeader, Rule, Section, statusTone, Table, Td, when } from "@/components/page";
import { load } from "@/lib/api";
import { can, requireStaff } from "@/lib/staff-session";
import { reinstateUser, suspendUser } from "../../actions";

export const metadata: Metadata = { title: "User" };

interface UserDetail {
  id: string;
  displayName: string;
  email: string | null;
  hasUpiId: boolean;
  status: string;
  createdAt: string;
  activeGroups: number;
  activeSessions: number;
  lastSeenAt: string | null;
  tickets: { id: string; subject: string; status: string; createdAt: string }[];
  accountRequests: { id: string; kind: string; status: string; createdAt: string; resolvedAt: string | null }[];
  staffActions: { action: string; reason: string | null; by: string | null; at: string }[];
}

async function Body({ params }: { params: Promise<{ userId: string }> }) {
  const { userId } = await params;
  const [me, r] = await Promise.all([requireStaff(), load<UserDetail>(`/users/${userId}`)]);
  if (!r.ok) return <ErrorBox error={r.error} />;
  const u = r.data;
  return (
    <>
      <PageHeader title={u.displayName} description="Account metadata only. Opening this page was recorded in the audit log." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card>
          <p className="text-xs text-slate-500">Status</p>
          <p className="mt-1"><Badge tone={statusTone(u.status)}>{u.status}</Badge></p>
        </Card>
        <Card>
          <p className="text-xs text-slate-500">Email</p>
          <p className="mt-1 text-sm">{u.email ?? "—"}</p>
        </Card>
        <Card>
          <p className="text-xs text-slate-500">Active groups · sessions</p>
          <p className="mt-1 text-sm">{u.activeGroups} · {u.activeSessions}</p>
        </Card>
        <Card>
          <p className="text-xs text-slate-500">Joined · last seen</p>
          <p className="mt-1 text-sm">{when(u.createdAt)} · {when(u.lastSeenAt)}</p>
        </Card>
      </div>
      <p className="mt-2 font-mono text-xs text-slate-400">{u.id} · UPI ID on file: {u.hasUpiId ? "yes" : "no"}</p>

      {can(me, "users.suspend") && (u.status === "ACTIVE" || u.status === "SUSPENDED") && (
        <Section title={u.status === "ACTIVE" ? "Suspend account" : "Reinstate account"}>
          <Card>
            {u.status === "ACTIVE" ? (
              <ActionForm action={suspendUser.bind(null, u.id)} submitLabel="Suspend" reason="e.g. Account takeover reported in ticket #…" danger inline />
            ) : (
              <ActionForm action={reinstateUser.bind(null, u.id)} submitLabel="Reinstate" reason="e.g. Ownership verified" inline />
            )}
            <p className="mt-2 text-xs text-slate-500">Balances and history stay exactly as they are.</p>
          </Card>
        </Section>
      )}

      <Section title="Support tickets">
        <Table columns={["Subject", "Status", "Opened"]} empty="No tickets.">
          {u.tickets.map((t) => (
            <tr key={t.id}>
              <Td><Link href={`/support/${t.id}`} className="text-brand underline">{t.subject}</Link></Td>
              <Td><Badge tone={statusTone(t.status)}>{t.status}</Badge></Td>
              <Td>{when(t.createdAt)}</Td>
            </tr>
          ))}
        </Table>
      </Section>

      <Section title="Data and deletion requests">
        <Table columns={["Kind", "Status", "Requested", "Closed"]} empty="No requests.">
          {u.accountRequests.map((a) => (
            <tr key={a.id}>
              <Td>{a.kind}</Td>
              <Td><Badge tone={statusTone(a.status)}>{a.status}</Badge></Td>
              <Td>{when(a.createdAt)}</Td>
              <Td>{when(a.resolvedAt)}</Td>
            </tr>
          ))}
        </Table>
      </Section>

      <Section title="Staff actions on this account">
        <Table columns={["When", "Action", "By", "Reason"]} empty="None.">
          {u.staffActions.map((a, i) => (
            <tr key={i}>
              <Td>{when(a.at)}</Td>
              <Td mono>{a.action}</Td>
              <Td>{a.by ?? "—"}</Td>
              <Td>{a.reason ?? "—"}</Td>
            </tr>
          ))}
        </Table>
      </Section>
    </>
  );
}

export default function UserPage({ params }: { params: Promise<{ userId: string }> }) {
  return (
    <>
      <Link href="/users" className="text-sm text-brand underline">← Users</Link>
      <div className="mt-4">
        <Suspense fallback={<Loading />}>
          <Body params={params} />
        </Suspense>
      </div>
      <Rule>No impersonation and no access to private records, expenses or balances from this page.</Rule>
    </>
  );
}
