import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { Suspense } from "react";
import { ENROLLED_COOKIE, PENDING_COOKIE } from "@/lib/api";
import { LoginCard } from "../card";
import { MfaForm } from "../forms";

export const metadata: Metadata = { title: "Two-step verification" };

async function Step() {
  const jar = await cookies();
  if (!jar.get(PENDING_COOKIE)) {
    return (
      <p className="mt-4 text-sm text-slate-600">
        Your sign-in expired.{" "}
        <Link href="/login" className="text-brand underline">
          Start again
        </Link>
      </p>
    );
  }
  return <MfaForm enrolled={jar.get(ENROLLED_COOKIE)?.value === "1"} />;
}

export default function MfaPage() {
  return (
    <LoginCard title="Two-step verification">
      <Suspense fallback={<p className="mt-4 text-sm text-slate-500">Loading…</p>}>
        <Step />
      </Suspense>
    </LoginCard>
  );
}
