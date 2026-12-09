"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavItem = { href: string; label: string };

// Side rail on wide screens, a scrolling strip on phones
export function Nav({ items, label = "Sections" }: { items: NavItem[]; label?: string }) {
  const path = usePathname();
  return (
    <nav aria-label={label} className="border-b border-sand-dark bg-sand-light lg:min-h-[calc(100vh-80px)] lg:w-56 lg:shrink-0 lg:border-r lg:border-b-0">
      <div className="eyebrow hidden px-5 pt-5 pb-2 lg:block">{label}</div>
      <ul className="flex gap-1 overflow-x-auto px-2 py-2 lg:flex-col lg:px-3">
        {items.map((i) => {
          const active = path === i.href || path.startsWith(i.href + "/");
          return (
            <li key={i.href} className="shrink-0">
              <Link
                href={i.href}
                className={`block rounded-lg px-3 py-2 font-display text-sm font-medium tracking-wide whitespace-nowrap ${
                  active ? "bg-green text-cream" : "text-green hover:bg-sand"
                }`}
              >
                {i.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
