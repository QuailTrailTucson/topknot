import { redirect } from "next/navigation";
import { requireShop, featureOn, packHas } from "@/lib/context";
import { createClient } from "@/lib/supabase/server";
import { Empty, PageHead } from "@/components/ui";
import { ActionForm } from "@/components/action-form";
import { savePlan, skipStop, togglePlanPaused } from "@/lib/actions/field";
import { SKIP_REASON_LABEL } from "@/lib/packs";
import { money } from "@/lib/labels";
import { chrome, pick, SKIP_REASON_ES } from "@/lib/i18n";

export const metadata = { title: "Routes" };

export default async function Routes() {
  const { shop, profile, canEdit } = await requireShop();
  if (!packHas(shop.pack, "routes") || !featureOn(shop, "routes")) redirect("/dashboard");
  const lang = profile.language;
  const C = chrome(lang);
  const T = pick(lang, {
    en: { title: "Routes", eyebrow: "Repeat visits that schedule themselves", add: "+ New plan", name: "Plan name", ph: "Monthly pool service",
      every: "Every how many days?", everyPh: "30 (365 for yearly)", price: "Price per visit ($)", next: "Next visit", hour: "Start hour (0-23)",
      save: "Save plan", none: "No plans yet. Add one and the jobs schedule themselves.", nextLbl: "Next:", due: "(due)", everyLbl: "every", days: "days",
      paused: "PAUSED", resume: "Resume", pause: "Pause", onMyWay: "On my way", omwBody: "On my way!", skip: "Skip this stop", why: "Why?",
      note: "Note for the customer", resched: "Reschedule to", skipBtn: "Skip and reschedule",
      finish: "Finishing a visit happens on the Service records page: log the visit and pick the plan. That makes the invoice and schedules the next one." },
    es: { title: "Rutas", eyebrow: "Visitas repetidas que se agendan solas", add: "+ Nuevo plan", name: "Nombre del plan", ph: "Servicio mensual de alberca",
      every: "¿Cada cuántos días?", everyPh: "30 (365 si es anual)", price: "Precio por visita ($)", next: "Próxima visita", hour: "Hora de inicio (0-23)",
      save: "Guardar plan", none: "Todavía no hay planes. Agrega uno y los trabajos se agendan solos.", nextLbl: "Próxima:", due: "(toca)", everyLbl: "cada", days: "días",
      paused: "EN PAUSA", resume: "Reanudar", pause: "Pausar", onMyWay: "Voy en camino", omwBody: "¡Voy en camino!", skip: "Saltar esta parada", why: "¿Por qué?",
      note: "Nota para el cliente", resched: "Reprogramar para", skipBtn: "Saltar y reprogramar",
      finish: "Para completar una visita ve a Registros de servicio: registra la visita y elige el plan. Eso hace la factura y agenda la siguiente." },
  });
  const supabase = await createClient();
  const [{ data: plans }, customers, techs] = await Promise.all([
    supabase.from("recurring_plans").select("*, customers(name, phone, address), technicians(name)").order("next_due"),
    supabase.from("customers").select("id, name").order("name"),
    supabase.from("technicians").select("id, name").eq("active", true).order("name"),
  ]);
  const skipReasons = Object.keys(SKIP_REASON_LABEL).filter((k) => k !== "yard_flooded" || shop.pack === "pet_waste_removal");
  const skipLabel = (k: string) => (lang === "es" ? SKIP_REASON_ES[k] : SKIP_REASON_LABEL[k]) ?? k;
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: shop.time_zone }).format(new Date());

  return (
    <>
      <PageHead title={T.title} eyebrow={T.eyebrow} />
      {canEdit && (
      <details className="card mb-5">
        <summary className="cursor-pointer font-display text-lg font-semibold text-green">{T.add}</summary>
        <div className="mt-3">
          <ActionForm action={savePlan} submit={T.save} workingLabel={C.working} resetOnOk>
            <div className="grid gap-3 sm:grid-cols-2">
              <label><span className="label">{T.name}</span><input className="input" name="name" placeholder={T.ph} required /></label>
              <label><span className="label">{C.customer}</span>
                <select className="input" name="customer_id" required defaultValue="">
                  <option value="" disabled>{C.pickCustomer}</option>
                  {customers.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
              <label><span className="label">{C.tech}</span>
                <select className="input" name="technician_id" required defaultValue="">
                  <option value="" disabled>{C.pickTech}</option>
                  {techs.data?.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </label>
              <label><span className="label">{T.every}</span><input className="input" type="number" name="interval_days" min="1" placeholder={T.everyPh} required /></label>
              <label><span className="label">{T.price}</span><input className="input" type="number" name="price" min="0" step="0.01" required /></label>
              <label><span className="label">{T.next}</span><input className="input" type="date" name="next_due" required /></label>
              <label><span className="label">{T.hour}</span><input className="input" type="number" name="start_hour" min="0" max="23" defaultValue={shop.default_start_hour ?? 8} /></label>
            </div>
          </ActionForm>
        </div>
      </details>
      )}

      <div className="card">
        {(plans?.length ?? 0) === 0 ? <Empty>{T.none}</Empty> : (
          <ul>
            {plans!.map((p) => {
              const cust = p.customers as { name: string; phone: string | null; address: string | null } | null;
              return (
                <li key={p.id} className="border-b border-sand-dark py-3 last:border-b-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <b>{p.name}</b> <span className="muted">· {cust?.name}</span>
                      <div className="text-xs font-bold tracking-wide text-green">
                        {T.nextLbl} {p.next_due}{p.next_due <= today ? ` ${T.due}` : ""} · {T.everyLbl} {p.interval_days} {T.days} · {(p.technicians as { name: string } | null)?.name}
                        {p.paused && <span className="ml-2 rounded bg-sand px-1.5 text-ink">{T.paused}</span>}
                      </div>
                      {cust?.address && <div className="muted">{cust.address}</div>}
                    </div>
                    <span className="font-semibold">{money(p.price)}</span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {cust?.phone && <a className="btn-ghost min-h-9" href={`tel:${cust.phone}`}>{C.call}</a>}
                    {cust?.phone && <a className="btn-ghost min-h-9" href={`sms:${cust.phone}?&body=${encodeURIComponent(`${T.omwBody} - ${shop.short_name ?? shop.name}`)}`}>{T.onMyWay}</a>}
                    {canEdit && (
                    <form action={togglePlanPaused}>
                      <input type="hidden" name="id" value={p.id} />
                      <input type="hidden" name="paused" value={p.paused ? "false" : "true"} />
                      <button className="btn-ghost min-h-9">{p.paused ? T.resume : T.pause}</button>
                    </form>
                    )}
                    <details>
                      <summary className="btn-danger min-h-9 cursor-pointer list-none">{T.skip}</summary>
                      <ActionForm action={skipStop} submit={T.skipBtn} workingLabel={C.working} submitClass="btn-danger min-h-10" className="mt-2"
                        textLabels={{ title: C.textForCustomer, sms: C.textFromPhone, copy: C.copy }}>
                        <input type="hidden" name="id" value={p.id} />
                        <select className="input" name="reason" required defaultValue="">
                          <option value="" disabled>{T.why}</option>
                          {skipReasons.map((k) => <option key={k} value={k}>{skipLabel(k)}</option>)}
                        </select>
                        <input className="input" name="note" placeholder={T.note} required />
                        <label><span className="label">{T.resched}</span><input className="input" type="date" name="reschedule_to" required /></label>
                      </ActionForm>
                    </details>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <p className="muted mt-4">{T.finish}</p>
    </>
  );
}
