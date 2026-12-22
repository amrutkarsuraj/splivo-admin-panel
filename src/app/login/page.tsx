import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginCard } from "./card";
import { SignInForm } from "./forms";

export const metadata: Metadata = { title: "Staff sign-in" };

async function ExpiredNotice({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { expired } = await searchParams;
  return expired ? (
    <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Your session ended. Sign in again.</p>
  ) : null;
}

/** A01: staff sign-in (password, then two-step verification). Consumer accounts cannot sign in here. */
export default function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <LoginCard title="Staff console">
      <p className="mt-4 text-sm text-slate-600">Sign in with your staff account. Splivo app accounts cannot access this console.</p>
      <Suspense>
        <ExpiredNotice searchParams={searchParams} />
      </Suspense>
      <SignInForm />
    </LoginCard>
  );
}
