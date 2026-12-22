import { Suspense, type ReactNode } from "react";
import { signOut } from "@/app/login/actions";
import { Nav } from "@/components/nav";
import { requireStaff } from "@/lib/staff-session";

/** Renders children only after the staff session check passes (redirects otherwise). */
async function StaffGate({ children }: { children: ReactNode }) {
  await requireStaff();
  return <>{children}</>;
}

/** The menu shows only screens the staff member's roles include; the API enforces it regardless. */
async function StaffNav() {
  const me = await requireStaff();
  return (
    <>
      <Nav permissions={me.permissions} />
      <div className="mt-8 border-t border-slate-200 px-3 pt-4 text-xs text-slate-500">
        <p className="truncate font-medium text-slate-700">{me.email}</p>
        <p>{me.roles.join(", ")}</p>
        <form action={signOut} className="mt-2">
          <button className="text-brand underline">Sign out</button>
        </form>
      </div>
    </>
  );
}

export default function ConsoleLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen">
      <aside className="w-64 shrink-0 border-r border-slate-200 bg-white p-4">
        <p className="px-3 text-xl font-bold text-brand">Splivo</p>
        <p className="mb-6 px-3 text-xs text-slate-500">Staff console</p>
        <Suspense fallback={<p className="px-3 text-xs text-slate-400">Loading menu…</p>}>
          <StaffNav />
        </Suspense>
      </aside>
      <main className="min-w-0 flex-1 p-8">
        <Suspense fallback={<p className="text-sm text-slate-500">Checking staff session…</p>}>
          <StaffGate>{children}</StaffGate>
        </Suspense>
      </main>
    </div>
  );
}
