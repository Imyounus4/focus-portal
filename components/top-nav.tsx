"use client";

import { Timer, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SettingsButton } from "./settings-button";

const LINKS = [
  { href: "/", label: "Solo Timer", icon: Timer },
  { href: "/dashboard", label: "Groups", icon: Users },
];

export function TopNav() {
  const pathname = usePathname();
  // Rooms are part of Groups.
  const current = pathname.startsWith("/room/") ? "/dashboard" : pathname;

  return (
    <nav aria-label="Main" className="flex items-center gap-2">
      <ul className="glass flex min-w-0 flex-1 gap-1 rounded-full p-1">
        {LINKS.map(({ href, label, icon: Icon }) => (
          <li key={href} className="flex-1">
            <Link
              href={href}
              aria-current={current === href ? "page" : undefined}
              className="flex min-h-11 touch-manipulation items-center justify-center gap-2 rounded-full px-3 text-sm font-bold whitespace-nowrap text-muted hover:text-foreground aria-[current=page]:bg-line aria-[current=page]:text-foreground"
            >
              <Icon className="size-4 shrink-0" aria-hidden="true" />
              {label}
            </Link>
          </li>
        ))}
      </ul>
      <SettingsButton />
    </nav>
  );
}
