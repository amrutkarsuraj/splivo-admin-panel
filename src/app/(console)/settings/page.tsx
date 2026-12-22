import type { Metadata } from "next";
import { Suspense } from "react";
import { ActionForm, inputClass } from "@/components/action-form";
import { Badge, Card, ErrorBox, Loading, PageHeader, Rule, Section, statusTone, Table, Td, when } from "@/components/page";
import { load } from "@/lib/api";
import { can, requireStaff, type StaffMe } from "@/lib/staff-session";
import { createStaff, resetStaffCredentials, revokeStaffSessions, setFlag, setStaffRoles, setStaffStatus } from "../actions";

export const metadata: Metadata = { title: "Roles & flags" };

interface Flag {
  code: string;
  description: string;
  kind: "KILL_SWITCH" | "DEFERRED";
  enabled: boolean;
  locked: boolean;
  updatedAt: string | null;
  updatedBy: string | null;
}
interface Role {
  code: string;
  permissions: string[];
}
interface StaffRow {
  id: string;
  email: string;
  status: string;
  roles: string[];
  mfaEnrolled: boolean;
  mustChangePassword: boolean;
  locked: boolean;
  lastSignInAt: string | null;
}

async function Flags({ me }: { me: StaffMe }) {
  const r = await load<Flag[]>("/flags");
  if (!r.ok) return <ErrorBox error={r.error} />;
  const mayWrite = can(me, "flags.write");
  return (
    <Table columns={["Switch", "State", "Last change", ...(mayWrite ? ["Change"] : [])]}>
      {r.data.map((f) => (
        <tr key={f.code}>
          <Td>
            <p className="font-mono text-xs">{f.code}</p>
            <p className="text-xs text-slate-500">{f.description}</p>
          </Td>
          <Td>
            {f.locked ? <Badge>Locked off (deferred)</Badge> : f.enabled ? <Badge tone="bad">ON: feature paused</Badge> : <Badge tone="good">Off: running normally</Badge>}
          </Td>
          <Td>{f.updatedAt ? `${when(f.updatedAt)} by ${f.updatedBy}` : "—"}</Td>
          {mayWrite && (
            <Td className="min-w-72">
              {!f.locked && (
                <ActionForm
                  action={setFlag.bind(null, f.code, !f.enabled)}
                  submitLabel={f.enabled ? "Resume feature" : "Pause feature"}
                  reason={f.enabled ? "e.g. Incident resolved" : "e.g. Provider incident"}
                  danger={!f.enabled}
                />
              )}
            </Td>
          )}
        </tr>
      ))}
    </Table>
  );
}

function RoleCheckboxes({ roles, selected = [] }: { roles: Role[]; selected?: string[] }) {
  return (
    <fieldset className="flex flex-wrap gap-3 text-sm">
      {roles.map((r) => (
        <label key={r.code} className="flex items-center gap-1">
          <input type="checkbox" name="roles" value={r.code} defaultChecked={selected.includes(r.code)} />
          {r.code}
        </label>
      ))}
    </fieldset>
  );
}

async function Staff({ me }: { me: StaffMe }) {
  const [roles, staff] = await Promise.all([load<Role[]>("/roles"), load<StaffRow[]>("/staff")]);
  if (!roles.ok) return <ErrorBox error={roles.error} />;
  if (!staff.ok) return <ErrorBox error={staff.error} />;
  return (
    <>
      <Table columns={["Staff member", "Status", "Roles", "Sign-in", "Manage"]}>
        {staff.data.map((s) => (
          <tr key={s.id}>
            <Td>
              <p className="font-medium">{s.email}</p>
              <p className="text-xs text-slate-500">Last sign-in {when(s.lastSignInAt)}</p>
            </Td>
            <Td>
              <div className="flex flex-col gap-1">
                <Badge tone={statusTone(s.status)}>{s.status}</Badge>
                {s.locked && <Badge tone="bad">Locked</Badge>}
              </div>
            </Td>
            <Td>{s.roles.join(", ") || "—"}</Td>
            <Td className="text-xs">
              {s.mfaEnrolled ? "Authenticator set up" : "Authenticator not set up"}
              {s.mustChangePassword && <p className="text-amber-700">Temporary password</p>}
            </Td>
            <Td className="min-w-80">
              {s.id === me.id ? (
                <span className="text-xs text-slate-500">This is you. Another administrator must change your access.</span>
              ) : (
                <details>
                  <summary className="cursor-pointer text-sm text-brand">Manage</summary>
                  <div className="mt-3 space-y-4">
                    <ActionForm action={setStaffRoles.bind(null, s.id)} submitLabel="Save roles" reason="e.g. Moved to operations">
                      <RoleCheckboxes roles={roles.data} selected={s.roles} />
                    </ActionForm>
                    <ActionForm
                      action={setStaffStatus.bind(null, s.id, s.status === "ACTIVE" ? "DISABLED" : "ACTIVE")}
                      submitLabel={s.status === "ACTIVE" ? "Disable account" : "Enable account"}
                      reason={s.status === "ACTIVE" ? "e.g. Left the company" : "e.g. Returned from leave"}
                      danger={s.status === "ACTIVE"}
                    />
                    <ActionForm action={revokeStaffSessions.bind(null, s.id)} submitLabel="Sign out everywhere" reason="e.g. Lost laptop" />
                    <ActionForm
                      action={resetStaffCredentials.bind(null, s.id)}
                      submitLabel="Reset password and authenticator"
                      reason="e.g. Lost phone, identity checked by video call"
                      result="temporaryPassword"
                      danger
                    />
                  </div>
                </details>
              )}
            </Td>
          </tr>
        ))}
      </Table>

      <Section title="Add a staff member">
        <Card>
          <ActionForm action={createStaff} submitLabel="Create account" reason="e.g. New support hire" result="temporaryPassword">
            <label className="block text-xs font-medium text-slate-600">
              Work email
              <input name="email" type="email" required className={`mt-1 ${inputClass}`} />
            </label>
            <RoleCheckboxes roles={roles.data} />
          </ActionForm>
          <p className="mt-2 text-xs text-slate-500">They sign in with the temporary password, set up an authenticator app and choose a new password.</p>
        </Card>
      </Section>

      <Section title="Roles">
        <div className="grid gap-3 lg:grid-cols-3">
          {roles.data.map((r) => (
            <Card key={r.code}>
              <p className="font-medium">{r.code}</p>
              <ul className="mt-2 space-y-0.5 font-mono text-xs text-slate-600">
                {r.permissions.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      </Section>
    </>
  );
}

async function Body() {
  const me = await requireStaff();
  return (
    <>
      {can(me, "flags.read") && (
        <Section title="Operational switches">
          <Flags me={me} />
        </Section>
      )}
      {can(me, "staff.manage") && (
        <Section title="Staff">
          <Staff me={me} />
        </Section>
      )}
      {!can(me, "flags.read") && !can(me, "staff.manage") && <p className="text-sm text-slate-600">Your role does not include these settings.</p>}
    </>
  );
}

/** A07: privileged changes need a recent MFA, a reason and an audit entry. */
export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Roles & flags" description="Kill switches for running features, staff accounts and roles." />
      <Suspense fallback={<Loading />}>
        <Body />
      </Suspense>
      <Rule>
        Deferred features (guest web view, receipt OCR, bank verification, wallet) are locked off and cannot be enabled here. Every change asks
        for your authenticator code if you have not confirmed in the last 15 minutes.
      </Rule>
    </>
  );
}
