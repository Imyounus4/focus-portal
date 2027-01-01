"use client";

import { GraduationCap, Timer, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCardsReady } from "@/hooks/use-cards-ready";
import { SettingsButton } from "./settings-button";

const LINKS = [
  { href: "/", label: "Timer", icon: Timer },
  { href: "/dashboard", label: "Groups", icon: Users },
  { href: "/study", label: "Study", icon: GraduationCap },
];

/** A bar at the bottom of phones, and a pill at the top of wider screens. */
export function MainNav() {
  const pathname = usePathname();
  const cardsReady = useCardsReady();
  // Rooms are part of Groups.
  const current = pathname.startsWith("/room/") ? "/dashboard" : pathname;

  return (
    <nav
      aria-label="Main"
      // globals.css keeps the page clear of the bar on phones.
      data-main-nav
      className="flex items-center gap-2 max-sm:panel max-sm:fixed max-sm:inset-x-0 max-sm:bottom-0 max-sm:z-30 max-sm:border-x-0 max-sm:border-b-0 max-sm:px-3 max-sm:pt-1.5 max-sm:pb-[calc(env(safe-area-inset-bottom)+0.375rem)]"
    >
      <ul className="flex min-w-0 flex-1 gap-1 sm:panel sm:rounded-full sm:p-1">
        {LINKS.map(({ href, label, icon: Icon }) => (
          <li key={href} className="flex-1">
            <Link
              href={href}
              aria-current={current === href ? "page" : undefined}
              className="flex min-h-11 touch-manipulation items-center justify-center gap-2 rounded-full px-3 text-sm font-bold whitespace-nowrap text-muted hover:text-foreground aria-[current=page]:text-accent max-sm:min-h-13 max-sm:flex-col max-sm:gap-0.5 max-sm:text-xs sm:aria-[current=page]:bg-line sm:aria-[current=page]:text-foreground"
            >
              <span className="relative">
                <Icon className="size-4 max-sm:size-6" aria-hidden="true" />
                {href === "/study" && cardsReady > 0 && (
                  <span
                    aria-hidden="true"
                    className="absolute -top-1.5 left-full -ml-2 min-w-4.5 rounded-full bg-accent px-1 text-center text-[0.6875rem] leading-4.5 font-bold text-accent-ink tabular-nums sm:hidden"
                  >
                    {cardsReady > 99 ? "99+" : cardsReady}
                  </span>
                )}
              </span>
              {label}
              {href === "/study" && cardsReady > 0 && (
                <>
                  <span
                    aria-hidden="true"
                    className="rounded-full bg-accent px-1.5 text-xs leading-5 text-accent-ink tabular-nums max-sm:hidden"
                  >
                    {cardsReady > 99 ? "99+" : cardsReady}
                  </span>
                  <span className="sr-only">, {cardsReady} cards ready</span>
                </>
              )}
            </Link>
          </li>
        ))}
      </ul>
      <SettingsButton />
    </nav>
  );
}
