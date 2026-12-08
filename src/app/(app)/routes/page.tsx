import { redirect } from "next/navigation";
import { requireShop, featureOn, packHas } from "@/lib/context";
import { createClient } from "@/lib/supabase/server";
import { Empty, PageHead } from "@/components/ui";
import { ActionForm } from "@/components/action-form";
import { savePlan, skipStop, togglePlanPaused } from "@/lib/actions/field";
import { SKIP_REASON_LABEL } from "@/lib/packs";
import { money } from "@/lib/labels";

export const metadata = { title: "Routes" };

export default async function Routes() {
  const { shop } = await requireShop();
  if (!packHas(shop.pack, "routes") || !featureOn(shop, "routes")) redirect("/dashboard");
  const supabase = await createClient();
  const [{ data: plans }, customers, techs] = await Promise.all([
    supabase.from("recurring_plans").select("*, customers(name, phone, address), technicians(name)").order("next_due"),
    supabase.from("customers").select("id, name").order("name"),
    supabase.from("technicians").select("id, name").eq("active", true).order("name"),
  ]);
  const skipReasons = Object.entries(SKIP_REASON_LABEL).filter(([k]) => k !== "yard_flooded" || shop.pack === "pet_waste_removal");
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: shop.time_zone }).format(new Date());

  return (
    <>
      <PageHead title="Routes" eyebrow="Repeat visits that schedule themselves" />
      <details className="card mb-5">
        <summary className="cursor-pointer font-display text-lg font-semibold text-green">+ New plan</summary>
        <div className="mt-3">
          <ActionForm action={savePlan} submit="Save plan" resetOnOk>
            <div className="grid gap-3 sm:grid-cols-2">
              <label><span className="label">Plan name</span><input className="input" name="name" placeholder="Monthly pool service" required /></label>
              <label><span className="label">Customer</span>
                <select className="input" name="customer_id" required defaultValue="">
                  <option value="" disabled>Pick a customer</option>
                  {customers.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
              <label><span className="label">Tech</span>
                <select className="input" name="technician_id" required defaultValue="">
                  <option value="" disabled>Pick a tech</option>
                  {techs.data?.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </label>
              <label><span className="label">Every how many days?</span><input className="input" type="number" name="interval_days" min="1" placeholder="30 (365 for yearly)" required /></label>
              <label><span className="label">Price per visit ($)</span><input className="input" type="number" name="price" min="0" step="0.01" required /></label>
              <label><span className="label">Next visit</span><input className="input" type="date" name="next_due" required /></label>
              <label><span className="label">Start hour (0-23)</span><input className="input" type="number" name="start_hour" min="0" max="23" defaultValue={shop.default_start_hour ?? 8} /></label>
            </div>
          </ActionForm>
        </div>
      </details>

      <div className="card">
        {(plans?.length ?? 0) === 0 ? <Empty>No plans yet. Add one and the jobs schedule themselves.</Empty> : (
          <ul>
            {plans!.map((p) => {
              const cust = p.customers as { name: string; phone: string | null; address: string | null } | null;
              return (
                <li key={p.id} className="border-b border-sand-dark py-3 last:border-b-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <b>{p.name}</b> <span className="muted">· {cust?.name}</span>
                      <div className="text-xs font-bold tracking-wide text-green">
                        Next: {p.next_due}{p.next_due <= today ? " (due)" : ""} · every {p.interval_days} days · {(p.technicians as { name: string } | null)?.name}
                        {p.paused && <span className="ml-2 rounded bg-sand px-1.5 text-ink">PAUSED</span>}
                      </div>
                      {cust?.address && <div className="muted">{cust.address}</div>}
                    </div>
                    <span className="font-semibold">{money(p.price)}</span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {cust?.phone && <a className="btn-ghost min-h-9" href={`tel:${cust.phone}`}>Call</a>}
                    {cust?.phone && <a className="btn-ghost min-h-9" href={`sms:${cust.phone}?&body=${encodeURIComponent(`On my way! - ${shop.short_name ?? shop.name}`)}`}>On my way</a>}
                    <form action={togglePlanPaused}>
                      <input type="hidden" name="id" value={p.id} />
                      <input type="hidden" name="paused" value={p.paused ? "false" : "true"} />
                      <button className="btn-ghost min-h-9">{p.paused ? "Resume" : "Pause"}</button>
                    </form>
                    <details>
                      <summary className="btn-danger min-h-9 cursor-pointer list-none">Skip this stop</summary>
                      <ActionForm action={skipStop} submit="Skip and reschedule" submitClass="btn-danger min-h-10" className="mt-2">
                        <input type="hidden" name="id" value={p.id} />
                        <select className="input" name="reason" required defaultValue="">
                          <option value="" disabled>Why?</option>
                          {skipReasons.map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                        </select>
                        <input className="input" name="note" placeholder="Note for the customer" required />
                        <label><span className="label">Reschedule to</span><input className="input" type="date" name="reschedule_to" required /></label>
                      </ActionForm>
                    </details>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <p className="muted mt-4">Finishing a visit happens on the Service records page: log the visit and pick the plan. That makes the invoice and schedules the next one.</p>
    </>
  );
}
