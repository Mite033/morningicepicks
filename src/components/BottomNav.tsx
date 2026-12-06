"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./Icon";

const ITEMS: { href: string; label: string; aria: string; icon: IconName }[] = [
  { href: "/", label: "Home", aria: "Home", icon: "home" },
  { href: "/builder", label: "Builder", aria: "Custom Builder", icon: "builder" },
  { href: "/history", label: "History", aria: "History", icon: "history" },
  { href: "/settings", label: "Settings", aria: "Settings", icon: "settings" },
];

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-line bg-surface"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="mx-auto flex max-w-2xl">
        {ITEMS.map((item) => {
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                aria-label={item.aria}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-[4.25rem] flex-col items-center justify-center gap-0.5 border-t-4 px-1 text-sm ${
                  active ? "border-brand font-black text-brand" : "border-transparent font-semibold text-muted"
                }`}
              >
                <Icon name={item.icon} className="h-6 w-6" />
                <span>{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
