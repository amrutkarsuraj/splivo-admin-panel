"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/dashboard", label: "Operations", id: "A02", needs: ["dashboard.read"] },
  { href: "/users", label: "Users", id: "A03", needs: ["users.read"] },
  { href: "/groups", label: "Groups", id: "A04", needs: ["groups.read"] },
  { href: "/support", label: "Support & disputes", id: "A05", needs: ["tickets.read"] },
  { href: "/jobs", label: "Jobs & notifications", id: "A06", needs: ["jobs.read"] },
  { href: "/settings", label: "Roles & flags", id: "A07", needs: ["flags.read", "staff.manage"] },
  { href: "/audit", label: "Audit log", id: "A08", needs: ["audit.read"] },
  { href: "/account", label: "My account", id: "A01", needs: [] },
];

export function Nav({ permissions }: { permissions: string[] }) {
  const path = usePathname();
  const visible = items.filter((i) => i.needs.length === 0 || i.needs.some((p) => permissions.includes(p)));
  return (
    <nav className="flex flex-col gap-1">
      {visible.map((i) => {
        const active = path === i.href || path.startsWith(`${i.href}/`);
        return (
          <Link
            key={i.href}
            href={i.href}
            className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm ${
              active ? "bg-brand text-white" : "text-slate-700 hover:bg-slate-100"
            }`}
          >
            <span>{i.label}</span>
            <span className={`font-mono text-[10px] ${active ? "text-teal-100" : "text-slate-400"}`}>{i.id}</span>
          </Link>
        );
      })}
    </nav>
  );
}
