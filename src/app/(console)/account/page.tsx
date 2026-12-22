import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ActionForm } from "@/components/action-form";
import { Card, Loading, PageHeader, Section, when } from "@/components/page";
import { requireStaff } from "@/lib/staff-session";
import { regenerateRecoveryCodes } from "../actions";

export const metadata: Metadata = { title: "My account" };

async function Body() {
  const me = await requireStaff();
  return (
    <>
      <div className="grid gap-3 lg:grid-cols-3">
        <Card>
          <p className="text-xs text-slate-500">Signed in as</p>
          <p className="mt-1 font-medium">{me.email}</p>
          <p className="text-xs text-slate-500">{me.roles.join(", ")}</p>
        </Card>
        <Card>
          <p className="text-xs text-slate-500">Privileged actions confirmed until</p>
          <p className="mt-1 font-medium">{me.mfaFreshUntil && new Date(me.mfaFreshUntil) > new Date() ? when(me.mfaFreshUntil) : "Not confirmed"}</p>
        </Card>
        <Card>
          <p className="text-xs text-slate-500">Recovery codes left</p>
          <p className={`mt-1 font-medium ${me.recoveryCodesLeft <= 2 ? "text-red-700" : ""}`}>{me.recoveryCodesLeft}</p>
        </Card>
      </div>
      <Section title="Recovery codes">
        <Card>
          <p className="mb-3 text-sm text-slate-600">Create a new set if you are running low or think they were exposed. The old codes stop working.</p>
          <ActionForm action={regenerateRecoveryCodes} submitLabel="Create new recovery codes" result="recoveryCodes" />
        </Card>
      </Section>
      <Section title="Password">
        <Card>
          <Link href="/login/password" className="text-sm text-brand underline">Change your password</Link>
        </Card>
      </Section>
    </>
  );
}

/** A01: the staff member's own security settings. */
export default function AccountPage() {
  return (
    <>
      <PageHeader title="My account" description="Your staff sign-in and two-step verification." />
      <Suspense fallback={<Loading />}>
        <Body />
      </Suspense>
    </>
  );
}
