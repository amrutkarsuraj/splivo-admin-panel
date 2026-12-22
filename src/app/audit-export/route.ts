import { cookies } from "next/headers";
import { adminApi, API_URL, STAFF_COOKIE } from "@/lib/api";

const FILTERS = ["actor", "staffId", "userId", "action", "targetId", "from", "to"] as const;

/**
 * A08 authorized export. The API checks audit.export, a fresh MFA and the
 * reason, and audits the export itself; this handler only relays the file.
 */
export async function POST(request: Request) {
  const form = await request.formData();
  const token = (await cookies()).get(STAFF_COOKIE)?.value;
  const back = new URL("/audit", request.url);
  for (const f of FILTERS) {
    const v = String(form.get(f) ?? "");
    if (v) back.searchParams.set(f, v);
  }
  if (!token) return Response.redirect(new URL("/login?expired=1", request.url), 303);

  const mfa = String(form.get("mfaCode") ?? "").replace(/\s/g, "");
  if (mfa) {
    const s = await adminApi("/auth/step-up", { method: "POST", token, body: /^\d{6}$/.test(mfa) ? { code: mfa } : { recoveryCode: mfa } });
    if (!s.ok) {
      back.searchParams.set("export", "bad_code");
      return Response.redirect(back, 303);
    }
  }

  const body: Record<string, string> = { reason: String(form.get("reason") ?? "").trim() };
  for (const f of FILTERS) {
    const v = String(form.get(f) ?? "");
    if (v) body[f] = v;
  }
  const res = await fetch(`${API_URL}/admin/audit/export`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Staff ${token}` },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { code?: string };
    if (res.status === 401) return Response.redirect(new URL("/login?expired=1", request.url), 303);
    back.searchParams.set("export", err.code === "STEP_UP_REQUIRED" ? "step_up" : err.code === "PERMISSION_REQUIRED" ? "denied" : "failed");
    return Response.redirect(back, 303);
  }
  const stamp = new Date().toISOString().slice(0, 10);
  return new Response(res.body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="splivo-audit-${stamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
