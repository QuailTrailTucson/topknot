import { Suspense } from "react";
import Link from "next/link";
import { requireShop, featureOn, packHas } from "@/lib/context";
import { Logo, Wordmark } from "@/components/ui";
import { Nav, type NavItem } from "@/components/nav";
import { LangToggle } from "@/components/lang-toggle";
import { logOut } from "@/lib/actions/auth";
import { createClient } from "@/lib/supabase/server";
import { chrome, dayLang, navLabel, pick } from "@/lib/i18n";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const ctx = await requireShop();
  const { shop, profile } = ctx;
  const lang = profile.language;
  const C = chrome(lang);

  const raw: NavItem[] = [{ href: "/dashboard", label: "Dashboard" }];
  if (featureOn(shop, "dispatch")) raw.push({ href: "/dispatch", label: "Dispatch" });
  raw.push({ href: "/jobs", label: "Jobs" });
  raw.push({ href: "/customers", label: "Customers" });
  if (featureOn(shop, "estimates")) raw.push({ href: "/estimates", label: "Estimates" });
  raw.push({ href: "/invoices", label: "Invoices" });
  if (featureOn(shop, "pricebook")) raw.push({ href: "/pricebook", label: "Pricebook" });
  if (packHas(shop.pack, "routes") && featureOn(shop, "routes")) raw.push({ href: "/routes", label: "Routes" });
  if (packHas(shop.pack, "records") && featureOn(shop, "records")) raw.push({ href: "/records", label: "Service records" });
  if (packHas(shop.pack, "subs") && featureOn(shop, "subs")) raw.push({ href: "/subs", label: "Subs" });
  if (featureOn(shop, "memberships")) raw.push({ href: "/memberships", label: "Memberships" });
  if (packHas(shop.pack, "seasons") && featureOn(shop, "seasons")) raw.push({ href: "/seasons", label: "Seasons" });
  if (featureOn(shop, "reports")) raw.push({ href: "/reports", label: "Reports" });
  if (featureOn(shop, "tech_app")) raw.push({ href: "/tech", label: "Tech view" });
  raw.push({ href: "/settings", label: "Settings" });
  raw.push({ href: "/account", label: "Account" });
  if (profile.is_admin) raw.push({ href: "/admin", label: "Admin" });
  else raw.push({ href: "/messages", label: "Messages" });
  const items = raw.map((i) => ({ ...i, label: navLabel(lang, i.label) }));

  // Unread notes from Richard (admin) show as a banner on every page
  let unread = 0;
  if (!profile.is_admin) {
    const supabase = await createClient();
    const { count } = await supabase
      .from("support_messages")
      .select("id", { count: "exact", head: true })
      .eq("user_id", ctx.userId)
      .eq("from_admin", true)
      .is("read_at", null);
    unread = count ?? 0;
  }

  const lockDate = shop.lock_at ?? shop.trial_ends_at;
  const B = pick(lang, {
    en: {
      trial1: "Free trial.", trial2: "Your first Topknot invoice comes from QuickBooks on", trial3: ". Pay it by card or bank, or turn on autopay right on the invoice.",
      due1: "Your Topknot invoice is due.", due2: "Pay it from the QuickBooks email", due3: "by", due4: "to keep your shop open. Already paid or need a hand? Email quailtrailtucson@gmail.com.",
      msg1: "Richard from Topknot sent you a message.", msg2: "Read it",
      can1: "Cancelled.", can2: "Your shop stays open until", can3: ". Changed your mind?", can4: "Undo on the Account page",
    },
    es: {
      trial1: "Prueba gratis.", trial2: "Tu primera factura de Topknot llega por QuickBooks el", trial3: ". Págala con tarjeta o banco, o activa el pago automático desde la factura.",
      due1: "Tu factura de Topknot está pendiente.", due2: "Págala desde el correo de QuickBooks", due3: "antes del", due4: "para que tu negocio siga abierto. ¿Ya pagaste o necesitas ayuda? Escribe a quailtrailtucson@gmail.com.",
      msg1: "Richard de Topknot te mandó un mensaje.", msg2: "Léelo",
      can1: "Cancelada.", can2: "Tu negocio sigue abierto hasta el", can3: ". ¿Cambiaste de opinión?", can4: "Deshazlo en la página de Cuenta",
    },
  });

  return (
    <div className="flex min-h-screen flex-col">
      {shop.is_demo && (
        <div className="bg-gold px-4 py-2 text-center text-sm font-semibold text-navy">{C.demoBanner}</div>
      )}
      {unread > 0 && (
        <div className="bg-green px-4 py-2 text-center text-sm text-cream">
          <b>{B.msg1}</b> <Link className="font-semibold underline" href="/messages">{B.msg2} →</Link>
        </div>
      )}
      {shop.access_status === "trial" && !shop.is_demo && shop.trial_ends_at && (
        <div className="bg-sand px-4 py-2 text-center text-sm">
          <b>{B.trial1}</b> {B.trial2} {dayLang(lang, shop.trial_ends_at, shop.time_zone)}{B.trial3}
        </div>
      )}
      {shop.access_status === "past_due" && (
        <div className="bg-adobe-tint px-4 py-2 text-center text-sm text-ink">
          <b>{B.due1}</b> {B.due2}{lockDate ? ` ${B.due3} ${dayLang(lang, lockDate, shop.time_zone)}` : ""} {B.due4}
        </div>
      )}
      {shop.access_status === "canceled" && shop.ends_at && (
        <div className="bg-sand px-4 py-2 text-center text-sm">
          <b>{B.can1}</b> {B.can2} {dayLang(lang, shop.ends_at, shop.time_zone)}{B.can3} <Link className="link" href="/account">{B.can4}</Link>.
        </div>
      )}

      <header className="border-b-[5px] border-gold bg-navy">
        <div className="flex items-center gap-3 px-4 py-3">
          <Logo size={44} />
          <Link href="/dashboard"><Wordmark small /></Link>
          <span className="ml-auto hidden max-w-[32vw] truncate text-sm font-semibold text-sand-light sm:block">{shop.name}</span>
          <span className="ml-auto sm:ml-0">
            <Suspense fallback={null}>
              <LangToggle lang={lang} signedIn />
            </Suspense>
          </span>
          <form action={logOut}>
            <button className="rounded-lg border border-sage/60 px-3 py-1.5 text-xs font-semibold text-sand-light hover:bg-white/10">{C.logOut}</button>
          </form>
        </div>
      </header>

      <div className="flex flex-1 flex-col lg:flex-row">
        <Nav items={items} label={C.sections} />
        <main className="w-full max-w-5xl flex-1 px-4 py-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
