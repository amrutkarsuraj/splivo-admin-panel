import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { adminApi } from "./api";

export interface StaffMe {
  id: string;
  email: string;
  roles: string[];
  permissions: string[];
  mustChangePassword: boolean;
  mfaEnrolled: boolean;
  mfaFreshUntil: string | null;
  recoveryCodesLeft: number;
}

/**
 * A01: the signed-in staff member, checked with the API (GET /admin/auth/me)
 * once per request. Used for routing and for hiding controls a role cannot
 * use; the backend still authorizes every call. Read it inside <Suspense>.
 */
export const requireStaff = cache(async (): Promise<StaffMe> => {
  const r = await adminApi<StaffMe>("/auth/me");
  if (!r.ok) redirect(r.error.status === 401 ? "/login?expired=1" : "/login");
  if (r.data.mustChangePassword) redirect("/login/password");
  return r.data;
});

export const can = (me: StaffMe, permission: string) => me.permissions.includes(permission);
