"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Building2, LayoutGrid, MessageSquareText, Tags, Users } from "lucide-react";

const NAV = [
  { href: "/dashboard", label: "Overview", icon: LayoutGrid },
  { href: "/dashboard/clients", label: "Clients", icon: Users },
  { href: "/dashboard/pricing", label: "Rate card", icon: Tags },
  { href: "/dashboard/chatbot", label: "Assistant", icon: MessageSquareText },
  { href: "/dashboard/business", label: "Shop & site", icon: Building2 },
];

export default function SidebarNav() {
  const path = usePathname();
  return (
    <nav className="flex gap-0.5 overflow-x-auto lg:flex-col">
      {NAV.map(({ href, label, icon: Icon }) => {
        const active = href === "/dashboard" ? path === href : path.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            className={`group relative flex shrink-0 items-center gap-2.5 rounded-[7px] px-2.5 py-[7px] text-[13px] font-medium transition ${
              active ? "bg-white/[0.07] text-white" : "text-ink-400 hover:bg-white/[0.04] hover:text-ink-300"
            }`}
          >
            {active && <span className="absolute top-1/2 -left-3 hidden h-4 w-[2px] -translate-y-1/2 rounded-r bg-signal lg:block" />}
            <Icon size={15} strokeWidth={1.85} className={active ? "text-signal" : ""} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
