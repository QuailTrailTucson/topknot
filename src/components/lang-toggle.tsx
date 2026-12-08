"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { setLanguage } from "@/lib/actions/shop";
import type { Lang } from "@/lib/i18n";

// EN · [slider] · ES. Signed in: saves to the profile. Signed out: switches ?lang= and keeps the page's other params.
export function LangToggle({ lang, signedIn }: { lang: Lang; signedIn?: boolean }) {
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  const es = lang === "es";

  const flip = () => {
    const next: Lang = es ? "en" : "es";
    start(async () => {
      if (signedIn) {
        const fd = new FormData();
        fd.set("lang", next);
        await setLanguage(fd);
        router.refresh();
      } else {
        const p = new URLSearchParams(params.toString());
        if (next === "es") p.set("lang", "es");
        else p.delete("lang");
        router.push(`${path}${p.size ? `?${p}` : ""}`);
      }
    });
  };

  return (
    <button
      type="button"
      onClick={flip}
      disabled={pending}
      aria-label={es ? "Switch to English" : "Cambiar a español"}
      className="flex items-center gap-1.5 rounded-full px-1 py-1 text-xs font-bold disabled:opacity-60"
    >
      <span className={es ? "text-sand-light/70" : "text-gold"}>EN</span>
      <span className={`relative h-5 w-9 rounded-full transition ${es ? "bg-green" : "bg-sand-dark/60"}`}>
        <span className={`absolute top-[2px] h-4 w-4 rounded-full bg-cream shadow transition-all ${es ? "right-[2px]" : "left-[2px]"}`} />
      </span>
      <span className={es ? "text-gold" : "text-sand-light/70"}>ES</span>
    </button>
  );
}
