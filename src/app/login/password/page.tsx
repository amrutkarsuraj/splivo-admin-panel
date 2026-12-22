import type { Metadata } from "next";
import { LoginCard } from "../card";
import { PasswordForm } from "../forms";

export const metadata: Metadata = { title: "Choose a new password" };

/** First sign-in (or after a reset): the temporary password must be replaced before anything else. */
export default function PasswordPage() {
  return (
    <LoginCard title="Choose a new password">
      <p className="mt-4 text-sm text-slate-600">Replace the temporary password you were given. Your other sessions will be signed out.</p>
      <PasswordForm />
    </LoginCard>
  );
}
