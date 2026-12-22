import type { ReactNode } from "react";

export function LoginCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <p className="text-2xl font-bold text-brand">Splivo</p>
        <h1 className="mt-1 text-lg font-semibold">{title}</h1>
        {children}
      </div>
    </main>
  );
}
