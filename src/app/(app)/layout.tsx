import Link from "next/link";
import { requireShop, featureOn, packHas } from "@/lib/context";
import { Logo, Wordmark } from "@/components/ui";
import { Nav, type NavItem } from "@/components/nav";
import { logOut } from "@/lib/actions/auth";
import { day } from "@/lib/labels";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const ctx = await requireShop();
  const { shop, profile } = ctx;

  const items: NavItem[] = [{ href: "/dashboard", label: "Dashboard" }];
  if (featureOn(shop, "dispatch")) items.push({ href: "/dispatch", label: "Dispatch" });
  items.push({ href: "/jobs", label: "Jobs" });
  items.push({ href: "/customers", label: "Customers" });
  if (featureOn(shop, "estimates")) items.push({ href: "/estimates", label: "Estimates" });
  items.push({ href: "/invoices", label: "Invoices" });
  if (featureOn(shop, "pricebook")) items.push({ href: "/pricebook", label: "Pricebook" });
  if (packHas(shop.pack, "routes") && featureOn(shop, "routes")) items.push({ href: "/routes", label: "Routes" });
  if (packHas(shop.pack, "records") && featureOn(shop, "records")) items.push({ href: "/records", label: "Service records" });
  if (featureOn(shop, "memberships")) items.push({ href: "/memberships", label: "Memberships" });
  if (packHas(shop.pack, "seasons") && featureOn(shop, "seasons")) items.push({ href: "/seasons", label: "Seasons" });
  if (featureOn(shop, "reports")) items.push({ href: "/reports", label: "Reports" });
  if (featureOn(shop, "tech_app")) items.push({ href: "/tech", label: "Tech view" });
  items.push({ href: "/settings", label: "Settings" });
  items.push({ href: "/account", label: "Account" });
  if (profile.is_admin) items.push({ href: "/admin", label: "Admin" });

  const lockDate = shop.lock_at ?? shop.trial_ends_at;

  return (
    <div className="flex min-h-screen flex-col">
      {shop.is_demo && (
        <div className="bg-gold px-4 py-2 text-center text-sm font-semibold text-navy">
          DEMO SHOP. Click anything. Texts and emails don&apos;t go out, and this shop deletes itself in 24 hours.
        </div>
      )}
      {shop.access_status === "trial" && !shop.is_demo && shop.trial_ends_at && (
        <div className="bg-sand px-4 py-2 text-center text-sm">
          <b>Free trial.</b> Your first Topknot invoice comes from QuickBooks on {day(shop.trial_ends_at, shop.time_zone)}. Pay it by card or bank, or turn on autopay right on the invoice.
        </div>
      )}
      {shop.access_status === "past_due" && (
        <div className="bg-adobe-tint px-4 py-2 text-center text-sm text-ink">
          <b>Your Topknot invoice is due.</b> Pay it from the QuickBooks email{lockDate ? ` by ${day(lockDate, shop.time_zone)}` : ""} to keep your shop open. Already paid or need a hand? Email quailtrailtucson@gmail.com.
        </div>
      )}
      {shop.access_status === "canceled" && shop.ends_at && (
        <div className="bg-sand px-4 py-2 text-center text-sm">
          <b>Cancelled.</b> Your shop stays open until {day(shop.ends_at, shop.time_zone)}. Changed your mind? <Link className="link" href="/account">Undo on the Account page</Link>.
        </div>
      )}

      <header className="border-b-[5px] border-gold bg-navy">
        <div className="flex items-center gap-3 px-4 py-3">
          <Logo size={44} />
          <Link href="/dashboard"><Wordmark small /></Link>
          <span className="ml-auto hidden max-w-[40vw] truncate text-sm font-semibold text-sand-light sm:block">{shop.name}</span>
          <form action={logOut} className="ml-auto sm:ml-0">
            <button className="rounded-lg border border-sage/60 px-3 py-1.5 text-xs font-semibold text-sand-light hover:bg-white/10">Log out</button>
          </form>
        </div>
      </header>

      <div className="flex flex-1 flex-col lg:flex-row">
        <Nav items={items} />
        <main className="w-full max-w-5xl flex-1 px-4 py-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
