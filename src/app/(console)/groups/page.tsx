import type { Metadata } from "next";
import { Suspense } from "react";
import { ActionForm } from "@/components/action-form";
import { Badge, ErrorBox, FilterInput, Filters, FilterSelect, Loading, one, PageHeader, Pager, Rule, statusTone, Table, Td, when, type SearchParams } from "@/components/page";
import { load, qs } from "@/lib/api";
import { can, requireStaff } from "@/lib/staff-session";
import { freezeScope, unfreezeScope } from "../actions";

export const metadata: Metadata = { title: "Groups" };

interface GroupRow {
  id: string;
  name: string | null;
  type: string | null;
  status: string;
  members: number;
  openDisputes: number;
  balanceMismatch: boolean;
  revision: number;
  createdAt: string;
}

async function Body({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const params = { q: one(sp.q), status: one(sp.status), flagged: one(sp.flagged) };
  const page = Number(one(sp.page) ?? 1) || 1;
  const [me, r] = await Promise.all([requireStaff(), load<{ items: GroupRow[]; page: number; limit: number; total: number }>(`/groups${qs({ ...params, page })}`)]);
  const mayFreeze = can(me, "groups.freeze");
  return (
    <>
      <Filters>
        <FilterInput name="q" label="Group ID or name" value={params.q} />
        <FilterSelect name="status" label="Status" value={params.status} options={[["", "Any"], ["ACTIVE", "Active"], ["FROZEN", "Frozen"], ["ARCHIVED", "Archived"]]} />
        <FilterSelect name="flagged" label="Show" value={params.flagged} options={[["", "All groups"], ["true", "Flagged only (frozen, disputes, mismatch)"]]} />
      </Filters>
      {!r.ok ? (
        <ErrorBox error={r.error} />
      ) : (
        <>
          <Table columns={["Group", "Status", "Members", "Flags", "Created", ...(mayFreeze ? ["Writes"] : [])]} empty="No groups match.">
            {r.data.items.map((g) => (
              <tr key={g.id}>
                <Td>
                  <p className="font-medium">{g.name ?? "—"}</p>
                  <p className="text-xs text-slate-500">{g.type ?? ""}</p>
                  <p className="font-mono text-[11px] text-slate-400">{g.id}</p>
                </Td>
                <Td><Badge tone={statusTone(g.status)}>{g.status}</Badge></Td>
                <Td>{g.members}</Td>
                <Td>
                  <div className="flex flex-col gap-1">
                    {g.balanceMismatch && <Badge tone="bad">Balance mismatch</Badge>}
                    {g.openDisputes > 0 && <Badge tone="warn">{g.openDisputes} open dispute{g.openDisputes > 1 ? "s" : ""}</Badge>}
                    {!g.balanceMismatch && g.openDisputes === 0 && <span className="text-slate-400">—</span>}
                  </div>
                </Td>
                <Td>{when(g.createdAt)}</Td>
                {mayFreeze && (
                  <Td className="min-w-72">
                    {g.status === "ACTIVE" && (
                      <ActionForm action={freezeScope.bind(null, g.id)} submitLabel="Freeze" reason="e.g. Mismatch alert; reconciling" danger />
                    )}
                    {g.status === "FROZEN" && (
                      <ActionForm action={unfreezeScope.bind(null, g.id)} submitLabel="Unfreeze" reason="e.g. Reconciled; projections rebuilt" />
                    )}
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

/** A04: metadata only. Records inside a group are only seen through an audited support case. */
export default function GroupsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <PageHeader title="Groups" description="Status, size and flags. No expense browsing: open a specific record through its support case." />
      <Suspense fallback={<Loading />}>
        <Body searchParams={searchParams} />
      </Suspense>
      <Rule>
        Freezing stops writes while a ledger is checked (TDD §9). It never edits history or balances. On a mismatch, rebuild projections from the
        authoritative events, then unfreeze.
      </Rule>
    </>
  );
}
