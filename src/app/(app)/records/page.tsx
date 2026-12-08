import { redirect } from "next/navigation";
import { requireShop, featureOn, packHas } from "@/lib/context";
import { createClient } from "@/lib/supabase/server";
import { Empty, PageHead } from "@/components/ui";
import { ActionForm } from "@/components/action-form";
import { logVisit } from "@/lib/actions/field";
import { VISIT_FIELDS, SKIP_REASON_LABEL } from "@/lib/packs";
import { when } from "@/lib/labels";

export const metadata = { title: "Service records" };

export default async function Records() {
  const { shop } = await requireShop();
  if (!packHas(shop.pack, "records") || !featureOn(shop, "records")) redirect("/dashboard");
  const supabase = await createClient();
  const [{ data: records }, customers, techs, plans] = await Promise.all([
    supabase.from("service_records").select("*, customers(name), technicians(name)").order("created_at", { ascending: false }).limit(100),
    supabase.from("customers").select("id, name").order("name"),
    supabase.from("technicians").select("id, name").eq("active", true).order("name"),
    supabase.from("recurring_plans").select("id, name, customers(name)").eq("paused", false).order("name"),
  ]);
  const fields = VISIT_FIELDS[shop.pack] ?? [];

  return (
    <>
      <PageHead title="Service records" />
      <details className="card mb-5">
        <summary className="cursor-pointer font-display text-lg font-semibold text-green">+ Log a visit</summary>
        <div className="mt-3">
          <ActionForm action={logVisit} submit="Save visit" resetOnOk>
            <div className="grid gap-3 sm:grid-cols-2">
              <label><span className="label">Customer</span>
                <select className="input" name="customer_id" required defaultValue="">
                  <option value="" disabled>Pick a customer</option>
                  {customers.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
              <label><span className="label">Tech</span>
                <select className="input" name="technician_id" defaultValue="">
                  <option value="">None</option>
                  {techs.data?.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </label>
              <label className="sm:col-span-2"><span className="label">Part of a route plan? (makes the invoice and schedules the next visit)</span>
                <select className="input" name="plan_id" defaultValue="">
                  <option value="">No, one-off visit</option>
                  {plans.data?.map((p) => <option key={p.id} value={p.id}>{p.name} · {(p.customers as { name: string } | null)?.name}</option>)}
                </select>
              </label>
              {fields.map((f) => (
                <label key={f.key}><span className="label">{f.label}</span>
                  <input className="input" name={`f_${f.key}`} type={f.kind === "number" ? "number" : "text"} step={f.kind === "number" ? "0.01" : undefined} inputMode={f.kind === "number" ? "decimal" : undefined} />
                </label>
              ))}
              <label className="sm:col-span-2"><span className="label">Work done</span><input className="input" name="work" /></label>
              <label className="sm:col-span-2"><span className="label">Notes for the customer</span><textarea className="input" name="notes" /></label>
            </div>
          </ActionForm>
        </div>
      </details>

      <div className="card">
        {(records?.length ?? 0) === 0 ? <Empty>No visits logged yet.</Empty> : (
          <ul>
            {records!.map((r) => {
              const d = (r.details ?? {}) as Record<string, string | number>;
              return (
                <li key={r.id} className="border-b border-sand-dark py-3 last:border-b-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <b>{(r.customers as { name: string } | null)?.name ?? "Customer"}</b>
                      {r.skipped && <span className="ml-2 rounded bg-adobe-tint px-1.5 text-xs font-bold text-adobe">SKIPPED{r.skip_reason ? `: ${SKIP_REASON_LABEL[r.skip_reason] ?? r.skip_reason}` : ""}</span>}
                      <div className="text-xs font-bold tracking-wide text-green">{when(r.created_at, shop.time_zone)}{(r.technicians as { name: string } | null)?.name ? ` · ${(r.technicians as { name: string }).name}` : ""}</div>
                    </div>
                  </div>
                  <div className="muted mt-1">
                    {[r.work, r.notes, r.skip_note].filter(Boolean).join(" · ")}
                    {Object.keys(d).length > 0 && (
                      <span className="block">{fields.filter((f) => d[f.key] !== undefined).map((f) => `${f.label}: ${d[f.key]}`).join(" · ")}</span>
                    )}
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
