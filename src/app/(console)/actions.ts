"use server";

import { reasonOf, submit, type ActionState } from "@/lib/submit";

/*
 * Console mutations (A03 – A07). Each one is a thin call to the API, which
 * checks the staff session, role permission, step-up freshness and reason,
 * and writes the audit entry. Nothing here grants or checks access itself.
 */

const str = (form: FormData, key: string) => String(form.get(key) ?? "").trim();

// A03 users
export async function suspendUser(userId: string, _: ActionState, form: FormData) {
  return submit(`/users/${userId}/suspend`, { reason: reasonOf(form) }, form, "Account suspended. Their sessions were signed out; balances are unchanged.");
}
export async function reinstateUser(userId: string, _: ActionState, form: FormData) {
  return submit(`/users/${userId}/reinstate`, { reason: reasonOf(form) }, form, "Account reinstated. They need to sign in again.");
}
export async function updateAccountRequest(id: string, _: ActionState, form: FormData) {
  const status = str(form, "status");
  const done = await submit(`/account-requests/${id}`, { status, reason: reasonOf(form) }, form, "Request updated. The user was notified.");
  const erased = done.ok ? (done.data as { erased?: boolean; filesFailed?: number; signInAccountDeleted?: boolean } | undefined) : undefined;
  if (erased?.erased) {
    const left = [erased.filesFailed ? `${erased.filesFailed} file(s) could not be deleted` : "", erased.signInAccountDeleted ? "" : "the Firebase sign-in account could not be deleted"].filter(Boolean);
    return { ...done, message: left.length ? `Account erased, but ${left.join(" and ")}: remove by hand (see API logs).` : "Account erased." };
  }
  return done;
}

// A04 groups
export async function freezeScope(scopeId: string, _: ActionState, form: FormData) {
  return submit(`/scopes/${scopeId}/freeze`, { reason: reasonOf(form) }, form, "Frozen. Members can read but not change this ledger.");
}
export async function unfreezeScope(scopeId: string, _: ActionState, form: FormData) {
  return submit(`/scopes/${scopeId}/unfreeze`, { reason: reasonOf(form) }, form, "Unfrozen. Members can make changes again.");
}

// A05 support
export async function assignTicket(ticketId: string, _: ActionState, form: FormData) {
  const staffId = str(form, "staffId");
  return submit(`/tickets/${ticketId}/assign`, staffId ? { staffId } : {}, form, "Assigned.");
}
export async function replyTicket(ticketId: string, _: ActionState, form: FormData) {
  return submit(`/tickets/${ticketId}/messages`, { body: str(form, "body") }, form, "Reply sent. The user was notified.");
}
export async function setTicketStatus(ticketId: string, _: ActionState, form: FormData) {
  const reason = str(form, "reason");
  return submit(`/tickets/${ticketId}/status`, { status: str(form, "status"), ...(reason ? { reason } : {}) }, form, "Status updated.");
}
export async function resolveDispute(ticketId: string, _: ActionState, form: FormData) {
  return submit(
    `/tickets/${ticketId}/dispute`,
    { outcome: str(form, "outcome"), note: str(form, "note") },
    form,
    "Outcome recorded. No balances were changed.",
  );
}
/** Returns the redacted case record; the API audits the view with the reason. */
export async function viewCase(ticketId: string, _: ActionState, form: FormData) {
  return submit(`/tickets/${ticketId}/case`, { reason: reasonOf(form) }, form, "Case opened. This view was recorded in the audit log.");
}

// A06 jobs
export async function retryJob(jobId: string, _: ActionState, form: FormData) {
  return submit(`/jobs/${jobId}/retry`, { reason: reasonOf(form) }, form, "Queued for retry.");
}

// A07 flags and staff
export async function setFlag(code: string, enabled: boolean, _: ActionState, form: FormData) {
  return submit(`/flags/${code}`, { enabled, reason: reasonOf(form) }, form, enabled ? "Switched on." : "Switched off.");
}
export async function createStaff(_: ActionState, form: FormData) {
  return submit("/staff", { email: str(form, "email"), roles: form.getAll("roles").map(String), reason: reasonOf(form) }, form, "Staff account created.");
}
export async function setStaffRoles(staffId: string, _: ActionState, form: FormData) {
  return submit(`/staff/${staffId}/roles`, { roles: form.getAll("roles").map(String), reason: reasonOf(form) }, form, "Roles updated.");
}
export async function setStaffStatus(staffId: string, status: "ACTIVE" | "DISABLED", _: ActionState, form: FormData) {
  return submit(`/staff/${staffId}/status`, { status, reason: reasonOf(form) }, form, status === "DISABLED" ? "Disabled and signed out." : "Enabled.");
}
export async function revokeStaffSessions(staffId: string, _: ActionState, form: FormData) {
  return submit(`/staff/${staffId}/revoke-sessions`, { reason: reasonOf(form) }, form, "Sessions signed out.");
}
export async function resetStaffCredentials(staffId: string, _: ActionState, form: FormData) {
  return submit(`/staff/${staffId}/reset-credentials`, { reason: reasonOf(form) }, form, "Credentials reset. They must set up two-step verification again.");
}

// A01 my account
export async function regenerateRecoveryCodes(_: ActionState, form: FormData) {
  return submit("/auth/recovery-codes", {}, form, "New recovery codes. The old ones no longer work.");
}
