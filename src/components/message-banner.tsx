"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// "Richard sent you a message" bar. Hidden on the Messages page itself.
export function MessageBanner({ text, link }: { text: string; link: string }) {
  const path = usePathname();
  if (path.startsWith("/messages")) return null;
  return (
    <div className="bg-green px-4 py-2 text-center text-sm text-cream">
      <b>{text}</b> <Link className="font-semibold underline" href="/messages">{link} →</Link>
    </div>
  );
}
