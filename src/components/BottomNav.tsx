"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useApp } from "./AppProvider";
import { Wordmark } from "./Brand";
import { Freshness } from "./Freshness";
import { Icon, type IconName } from "./Icon";

const ITEMS: { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "Home", icon: "home" },
  { href: "/builder", label: "Builder", icon: "builder" },
  { href: "/history", label: "History", icon: "history" },
  { href: "/settings", label: "Settings", icon: "settings" },
];

function useActive() {
  const pathname = usePathname();
  return (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
}

function SlipCount({ n }: { n: number }) {
  if (n === 0) return null;
  return (
    <span aria-hidden="true" className="nums inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-goal px-1.5 text-xs font-bold text-goal-ink">
      {n}
    </span>
  );
}

/** Desktop + tablet: sticky top bar. Mobile: compact brand header that scrolls away. */
export function TopBar() {
  const isActive = useActive();
  const { builderLegs } = useApp();
  return (
    <>
      <header className="sticky top-0 z-40 hidden border-b border-line bg-bg/90 backdrop-blur md:block">
        <div className="mx-auto flex h-16 max-w-page items-center gap-5 px-6 lg:gap-8">
          <Link href="/" aria-label="Morning Ice Picks home" className="flex min-h-tap items-center rounded">
            <Wordmark />
          </Link>
          <nav aria-label="Main" className="flex-1">
            <ul className="flex items-center gap-1">
              {ITEMS.map((item) => {
                const active = isActive(item.href);
                const n = item.href === "/builder" ? builderLegs.length : 0;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      aria-label={n ? `${item.label}, ${n} ${n === 1 ? "leg" : "legs"} in your parlay` : undefined}
                      className={`relative inline-flex min-h-tap items-center gap-2 rounded px-3 text-sm font-semibold transition-colors ${
                        active ? "text-ink" : "text-muted hover:bg-raised hover:text-ink"
                      }`}
                    >
                      {item.label}
                      <SlipCount n={n} />
                      {active && <span aria-hidden="true" className="absolute inset-x-3 -bottom-[9px] h-[3px] rounded-full bg-goal" />}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
          <Freshness compact />
        </div>
      </header>
      <header className="mx-auto flex max-w-page items-center justify-between px-4 pt-[calc(env(safe-area-inset-top)+0.5rem)] md:hidden">
        <Link href="/" aria-label="Morning Ice Picks home" className="flex min-h-tap items-center rounded">
          <Wordmark compact />
        </Link>
      </header>
    </>
  );
}

/** Mobile tab bar. */
export function BottomNav() {
  const isActive = useActive();
  const { builderLegs } = useApp();
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="mx-auto flex max-w-lg">
        {ITEMS.map((item) => {
          const active = isActive(item.href);
          const n = item.href === "/builder" ? builderLegs.length : 0;
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                aria-label={n ? `${item.label}, ${n} ${n === 1 ? "leg" : "legs"} in your parlay` : item.label}
                className={`relative flex min-h-[4rem] flex-col items-center justify-center gap-1 text-xs font-semibold transition-colors ${
                  active ? "text-ink" : "text-muted"
                }`}
              >
                {active && <span aria-hidden="true" className="absolute top-0 h-[3px] w-10 rounded-b-full bg-goal" />}
                <span className="relative">
                  <Icon name={item.icon} className="h-6 w-6" />
                  {n > 0 && (
                    <span className="absolute -right-3 -top-1.5">
                      <SlipCount n={n} />
                    </span>
                  )}
                </span>
                <span>{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
