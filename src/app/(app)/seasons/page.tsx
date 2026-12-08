import { redirect } from "next/navigation";
import { requireShop, featureOn, packHas } from "@/lib/context";
import { createClient } from "@/lib/supabase/server";
import { Empty, PageHead } from "@/components/ui";
import { ActionForm } from "@/components/action-form";
import { markRebooked, saveSeason } from "@/lib/actions/field";
import { chrome, pick } from "@/lib/i18n";

export const metadata = { title: "Seasons" };

export default async function Seasons() {
  const { shop, profile } = await requireShop();
  if (!packHas(shop.pack, "seasons") || !featureOn(shop, "seasons")) redirect("/dashboard");
  const lang = profile.language;
  const C = chrome(lang);
  const T = pick(lang, {
    en: { title: "Seasons", eyebrow: "Installs and takedowns", add: "+ New season", save: "Save season",
      install: "Install", takedown: "Takedown", roofline: "Roofline / layout", storage: "Where the lights are stored",
      none: "No seasons yet.", rebooked: "REBOOKED", textOffer: "Text rebook offer", markRebooked: "Mark rebooked",
      smsBody: (first: string, shopName: string) => `Hi ${first}! Want your lights up again this year? Same layout, we still have everything on file. - ${shopName}` },
    es: { title: "Temporadas", eyebrow: "Instalaciones y retiros", add: "+ Nueva temporada", save: "Guardar temporada",
      install: "Instalación", takedown: "Retiro", roofline: "Techo / diseño", storage: "Dónde se guardan las luces",
      none: "Todavía no hay temporadas.", rebooked: "REAGENDADO", textOffer: "Mandar oferta de reagendar", markRebooked: "Marcar reagendado",
      smsBody: (first: string, shopName: string) => `¡Hola ${first}! ¿Quieres tus luces otra vez este año? Mismo diseño, todavía tenemos todo en archivo. - ${shopName}` },
  });
  const supabase = await createClient();
  const [{ data: seasons }, customers] = await Promise.all([
    supabase.from("seasons").select("*, customers(name, phone)").order("install_on", { ascending: false }),
    supabase.from("customers").select("id, name").order("name"),
  ]);

  return (
    <>
      <PageHead title={T.title} eyebrow={T.eyebrow} />
      <details className="card mb-5">
        <summary className="cursor-pointer font-display text-lg font-semibold text-green">{T.add}</summary>
        <div className="mt-3">
          <ActionForm action={saveSeason} submit={T.save} workingLabel={C.working} resetOnOk>
            <div className="grid gap-3 sm:grid-cols-2">
              <label><span className="label">{C.customer}</span>
                <select className="input" name="customer_id" required defaultValue="">
                  <option value="" disabled>{C.pickCustomer}</option>
                  {customers.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
              <label><span className="label">{T.install}</span><input className="input" type="date" name="install_on" /></label>
              <label><span className="label">{T.takedown}</span><input className="input" type="date" name="takedown_on" /></label>
              <label><span className="label">{T.roofline}</span><input className="input" name="roofline" /></label>
              <label className="sm:col-span-2"><span className="label">{T.storage}</span><input className="input" name="storage" /></label>
            </div>
          </ActionForm>
        </div>
      </details>
      <div className="card">
        {(seasons?.length ?? 0) === 0 ? <Empty>{T.none}</Empty> : (
          <ul>
            {seasons!.map((s) => {
              const cust = s.customers as { name: string; phone: string | null } | null;
              return (
                <li key={s.id} className="border-b border-sand-dark py-3 last:border-b-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <b>{cust?.name}</b>
                      <div className="text-xs font-bold tracking-wide text-green">{T.install} {s.install_on ?? "?"} · {T.takedown} {s.takedown_on ?? "?"}{s.rebooked ? ` · ${T.rebooked}` : ""}</div>
                      <div className="muted">{[s.roofline, s.storage].filter(Boolean).join(" · ")}</div>
                    </div>
                    <div className="flex gap-2">
                      {cust?.phone && !s.rebooked && (
                        <a className="btn-main min-h-9" href={`sms:${cust.phone}?&body=${encodeURIComponent(T.smsBody(cust.name.split(" ")[0], shop.short_name ?? shop.name))}`}>{T.textOffer}</a>
                      )}
                      {!s.rebooked && <form action={markRebooked}><input type="hidden" name="id" value={s.id} /><button className="btn-ghost min-h-9">{T.markRebooked}</button></form>}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
}
