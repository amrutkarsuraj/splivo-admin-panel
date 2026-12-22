import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  Badge,
  ErrorBox,
  FilterInput,
  Filters,
  FilterSelect,
  Loading,
  one,
  PageHeader,
  Pager,
  Rule,
  statusTone,
  Table,
  Td,
  when,
  type SearchParams,
} from "@/components/page";
import { load, qs } from "@/lib/api";

export const metadata: Metadata = { title: "Users" };

interface UserRow {
  id: string;
  displayName: string;
  email: string | null;
  status: string;
  createdAt: string;
}

async function Body({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const params = { q: one(sp.q), status: one(sp.status) };
  const page = Number(one(sp.page) ?? 1) || 1;
  const r = await load<{ items: UserRow[]; page: number; limit: number; total: number }>(`/users${qs({ ...params, page })}`);
  return (
    <>
      <Filters>
        <FilterInput name="q" label="Exact email or user ID" value={params.q} placeholder="name@example.com" />
        <FilterSelect
          name="status"
          label="Status"
          value={params.status}
          options={[["", "Any"], ["ACTIVE", "Active"], ["SUSPENDED", "Suspended"], ["DELETION_PENDING", "Deletion pending"], ["ANONYMIZED", "Anonymized"]]}
        />
      </Filters>
      {!r.ok ? (
        <ErrorBox error={r.error} />
      ) : (
        <>
          <Table columns={["Name", "Email", "Status", "Joined", "User ID"]} empty="No users match. Search uses an exact email or user ID.">
            {r.data.items.map((u) => (
              <tr key={u.id}>
                <Td>
                  <Link href={`/users/${u.id}`} className="font-medium text-brand underline">
                    {u.displayName}
                  </Link>
                </Td>
                <Td>{u.email ?? "—"}</Td>
                <Td>
                  <Badge tone={statusTone(u.status)}>{u.status}</Badge>
                </Td>
                <Td>{when(u.createdAt)}</Td>
                <Td mono>{u.id}</Td>
              </tr>
            ))}
          </Table>
          <Pager page={r.data.page} limit={r.data.limit} total={r.data.total} params={params} />
        </>
      )}
    </>
  );
}

/** A03: search by permitted identifiers; masked fields. */
export default function UsersPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <PageHeader
        title="Users"
        description="Find an account by exact email or user ID. Emails are masked."
        actions={
          <Link href="/users/requests" className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
            Data &amp; deletion requests
          </Link>
        }
      />
      <Suspense fallback={<Loading />}>
        <Body searchParams={searchParams} />
      </Suspense>
      <Rule>No impersonation. Suspension blocks sign-in and signs out devices; it never closes, waives or moves debts. A reason is required and audited.</Rule>
    </>
  );
}
