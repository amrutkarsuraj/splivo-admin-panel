"use client";

import Link from "next/link";
import { useActionState, useState, useTransition } from "react";
import {
  changePassword,
  signIn,
  startEnrolment,
  verifyMfa,
  type LoginState,
  type PasswordState,
  type SetupState,
  type VerifyState,
} from "./actions";

const input = "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand focus:outline-none";
const button = "mt-6 w-full rounded-lg bg-brand px-4 py-2.5 font-medium text-white disabled:opacity-50";

function ErrorText({ text }: { text?: string }) {
  return text ? (
    <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">
      {text}
    </p>
  ) : null;
}

export function SignInForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(signIn, {});
  return (
    <form action={action} className="mt-6">
      <label className="block text-sm font-medium">
        Work email
        <input name="email" type="email" autoComplete="username" required className={input} />
      </label>
      <label className="mt-4 block text-sm font-medium">
        Password
        <input name="password" type="password" autoComplete="current-password" required className={input} />
      </label>
      <ErrorText text={state.error} />
      <button disabled={pending} className={button}>
        {pending ? "Checking…" : "Continue"}
      </button>
    </form>
  );
}

export function MfaForm({ enrolled }: { enrolled: boolean }) {
  const [setup, setSetup] = useState<SetupState>({});
  const [starting, startTransition] = useTransition();
  const [state, action, pending] = useActionState<VerifyState, FormData>(verifyMfa, {});
  const [useRecovery, setUseRecovery] = useState(false);

  if (state.recoveryCodes) return <RecoveryCodes codes={state.recoveryCodes} next={state.next ?? "/dashboard"} />;

  if (!enrolled && !setup.secret) {
    return (
      <div className="mt-6">
        <p className="text-sm text-slate-600">
          Two-step verification is required for every staff account. Install an authenticator app (Google
          Authenticator, Microsoft Authenticator, 1Password or similar) on your phone, then continue.
        </p>
        <ErrorText text={setup.error} />
        <button
          type="button"
          disabled={starting}
          className={button}
          onClick={() => startTransition(async () => setSetup(await startEnrolment()))}
        >
          {starting ? "Preparing…" : "Set up authenticator"}
        </button>
      </div>
    );
  }

  return (
    <form action={action} className="mt-6">
      {setup.secret && (
        <div className="mb-6 rounded-xl border border-slate-200 p-4 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element -- data URL generated on the server */}
          <img src={setup.qr} alt="QR code for your authenticator app" width={180} height={180} className="mx-auto" />
          <p className="mt-3 text-xs text-slate-500">Can’t scan? Enter this key:</p>
          <p className="mt-1 break-all font-mono text-sm tracking-wider">{setup.secret.replace(/(.{4})/g, "$1 ").trim()}</p>
        </div>
      )}
      {useRecovery ? (
        <label className="block text-sm font-medium">
          Recovery code
          <input name="recoveryCode" autoComplete="off" required className={`${input} font-mono uppercase`} placeholder="XXXX-XXXX-XX" />
        </label>
      ) : (
        <label className="block text-sm font-medium">
          6-digit code from your authenticator app
          <input
            name="code"
            inputMode="numeric"
            pattern="[0-9 ]{6,7}"
            autoComplete="one-time-code"
            required
            autoFocus
            className={`${input} font-mono tracking-[0.4em]`}
          />
        </label>
      )}
      <ErrorText text={state.error} />
      <button disabled={pending} className={button}>
        {pending ? "Verifying…" : "Verify"}
      </button>
      {enrolled && (
        <button type="button" onClick={() => setUseRecovery((v) => !v)} className="mt-3 w-full text-sm text-brand underline">
          {useRecovery ? "Use the authenticator app instead" : "Lost your phone? Use a recovery code"}
        </button>
      )}
    </form>
  );
}

function RecoveryCodes({ codes, next }: { codes: string[]; next: string }) {
  const [saved, setSaved] = useState(false);
  return (
    <div className="mt-6">
      <p className="text-sm font-medium">Save your recovery codes</p>
      <p className="mt-1 text-sm text-slate-600">
        Each code works once if you lose your phone. They will not be shown again. Store them in your password manager.
      </p>
      <ul className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-4 font-mono text-sm">
        {codes.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ul>
      <label className="mt-4 flex items-center gap-2 text-sm">
        <input type="checkbox" checked={saved} onChange={(e) => setSaved(e.target.checked)} />I have saved these codes
      </label>
      {saved ? (
        <Link href={next} className={`${button} block text-center`}>
          Continue
        </Link>
      ) : (
        <button disabled className={button}>
          Continue
        </button>
      )}
    </div>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState<PasswordState, FormData>(changePassword, {});
  return (
    <form action={action} className="mt-6">
      <label className="block text-sm font-medium">
        Current (temporary) password
        <input name="currentPassword" type="password" autoComplete="current-password" required className={input} />
      </label>
      <label className="mt-4 block text-sm font-medium">
        New password
        <input name="newPassword" type="password" autoComplete="new-password" minLength={12} required className={input} />
      </label>
      <label className="mt-4 block text-sm font-medium">
        Confirm new password
        <input name="confirmPassword" type="password" autoComplete="new-password" minLength={12} required className={input} />
      </label>
      <p className="mt-2 text-xs text-slate-500">At least 12 characters. A long phrase is easiest to remember.</p>
      <ErrorText text={state.error} />
      <button disabled={pending} className={button}>
        {pending ? "Saving…" : "Save and continue"}
      </button>
    </form>
  );
}
