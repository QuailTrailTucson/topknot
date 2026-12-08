import { redirect } from "next/navigation";
import { BrandBand, Narrow } from "@/components/brand-band";
import { ActionForm } from "@/components/action-form";
import { finishPlan } from "@/lib/actions/shop";
import { getContext } from "@/lib/context";
import { createClient } from "@/lib/supabase/server";
import { money } from "@/lib/labels";
import { chrome, pick, dayLang } from "@/lib/i18n";

export const metadata = { title: "Pick your plan" };

export default async function PlanPage() {
  const ctx = await getContext();
  if (!ctx) redirect("/login");
  if (ctx.shop.billing_set_up || !ctx.isOwner || ctx.shop.is_demo) redirect("/dashboard");
  const lang = ctx.profile.language;
  const C = chrome(lang);
  const T = pick(lang, {
    en: { eyebrow: "Last step before your shop opens", title: "Pick your plan",
      intro: (d: string) => `Your first 14 days are free, no card. Your first invoice comes through QuickBooks on ${d}.`,
      start: "Start my 14 free days →",
      liteNote: "Good for an owner-operator and a helper.", proNote: "Good for crews, dispatch and an office.",
      perMo: (price: string, users: number) => `${price}/mo with ${users} users included`,
      extra: "Extra users are $15/mo each on either plan. The first 25 founding shops pay $20 (Lite) or $75 (Pro), locked in.",
      sendTo: "Send invoices to",
      agree: "I understand Topknot bills me monthly by QuickBooks invoice after my 14 free days, and my shop pauses if the first invoice isn't paid within 3 days." },
    es: { eyebrow: "Último paso antes de abrir tu negocio", title: "Elige tu plan",
      intro: (d: string) => `Tus primeros 14 días son gratis, sin tarjeta. Tu primera factura llega por QuickBooks el ${d}.`,
      start: "Empezar mis 14 días gratis →",
      liteNote: "Ideal para un dueño-operador y un ayudante.", proNote: "Ideal para cuadrillas, despacho y oficina.",
      perMo: (price: string, users: number) => `${price}/mes con ${users} usuarios incluidos`,
      extra: "Cada usuario extra cuesta $15/mes en cualquier plan. Los primeros 25 negocios fundadores pagan $20 (Lite) o $75 (Pro), precio fijo para siempre.",
      sendTo: "Mandar facturas a",
      agree: "Entiendo que Topknot me cobra cada mes por factura de QuickBooks después de mis 14 días gratis, y que mi negocio se pausa si la primera factura no se paga en 3 días." },
  });
  const supabase = await createClient();
  const { data: s } = await supabase.from("app_settings").select("lite_price, pro_price").single();

  return (
    <>
      <BrandBand lang={lang} signedIn />
      <Narrow>
        <div className="eyebrow mb-1">{T.eyebrow}</div>
        <h1 className="mb-2">{T.title}</h1>
        <p className="mb-5">{T.intro(dayLang(lang, ctx.shop.trial_ends_at, ctx.shop.time_zone))}</p>
        <ActionForm action={finishPlan} submit={T.start} workingLabel={C.working}>
          <fieldset className="grid gap-3">
            {[
              { v: "lite", name: "Lite", price: s?.lite_price, users: 2, note: T.liteNote },
              { v: "pro", name: "Pro", price: s?.pro_price, users: 10, note: T.proNote },
            ].map((p) => (
              <label key={p.v} className="card flex cursor-pointer items-start gap-3 has-[:checked]:border-2 has-[:checked]:border-green has-[:checked]:bg-green-tint">
                <input type="radio" name="plan" value={p.v} defaultChecked={p.v === "lite"} className="mt-1.5 h-5 w-5 accent-green" />
                <span>
                  <span className="font-display text-xl font-semibold text-green">{p.name}</span>
                  <span className="block font-semibold">{T.perMo(money(p.price), p.users)}</span>
                  <span className="muted">{p.note}</span>
                </span>
              </label>
            ))}
          </fieldset>
          <p className="muted">{T.extra}</p>
          <label>
            <span className="label">{T.sendTo}</span>
            <input className="input" type="email" name="email" defaultValue={ctx.shop.billing_email ?? ctx.email} required />
          </label>
          <label className="flex items-start gap-3">
            <input type="checkbox" name="agree" required className="mt-1 h-5 w-5 accent-green" />
            <span>{T.agree}</span>
          </label>
        </ActionForm>
      </Narrow>
    </>
  );
}
