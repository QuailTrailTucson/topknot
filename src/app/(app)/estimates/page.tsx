import { redirect } from "next/navigation";
import { requireShop, featureOn } from "@/lib/context";
import { createClient } from "@/lib/supabase/server";
import { Badge, Empty, PageHead } from "@/components/ui";
import { ActionForm } from "@/components/action-form";
import { bookFromEstimate, markEstimate, saveEstimate } from "@/lib/actions/work";
import { money, when } from "@/lib/labels";

export const metadata = { title: "Estimates" };

const OPTIONS = [
  ["good", "Good"],
  ["better", "Better"],
  ["best", "Best"],
] as const;

export default async function Estimates() {
  const { shop } = await requireShop();
  if (!featureOn(shop, "estimates")) redirect("/dashboard");
  const supabase = await createClient();
  const [{ data: estimates }, customers, techs] = await Promise.all([
    supabase.from("estimates").select("*, customers(name), jobs(id, start_at)").order("created_at", { ascending: false }).limit(150),
    supabase.from("customers").select("id, name").order("name"),
    supabase.from("technicians").select("id, name").eq("active", true).order("name"),
  ]);

  return (
    <>
      <PageHead title="Estimates" />
      <details className="card mb-5">
        <summary className="cursor-pointer font-display text-lg font-semibold text-green">+ New estimate</summary>
        <div className="mt-3">
          <ActionForm action={saveEstimate} submit="Save estimate" resetOnOk>
            <div className="grid gap-3 sm:grid-cols-2">
              <label><span className="label">Customer</span>
                <select className="input" name="customer_id" required defaultValue="">
                  <option value="" disabled>Pick a customer</option>
                  {customers.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
              <label><span className="label">What&apos;s it for?</span><input className="input" name="name" placeholder="New AC system" required /></label>
              {OPTIONS.map(([k, label]) => (
                <div key={k} className="grid gap-2 rounded-lg border border-sand-dark bg-cream p-3 sm:col-span-2 sm:grid-cols-[1fr_9rem]">
                  <label><span className="label">{label}</span><input className="input" name={`${k}_description`} placeholder={`What ${label.toLowerCase()} includes`} /></label>
                  <label><span className="label">Price ($)</span><input className="input" type="number" name={`${k}_price`} min="0" step="0.01" inputMode="decimal" /></label>
                </div>
              ))}
              <label><span className="label">Tech (optional)</span>
                <select className="input" name="technician_id" defaultValue="">
                  <option value="">None</option>
                  {techs.data?.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </label>
            </div>
          </ActionForm>
        </div>
      </details>

      <div className="card">
        {(estimates?.length ?? 0) === 0 ? <Empty>No estimates yet.</Empty> : (
          <ul>
            {estimates!.map((e) => {
              const job = e.jobs as { id: string; start_at: string | null } | null;
              return (
                <li key={e.id} className="border-b border-sand-dark py-3 last:border-b-0">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="font-semibold">{e.name}</div>
                      <div className="muted">{(e.customers as { name: string } | null)?.name}</div>
                    </div>
                    <Badge kind={e.status}>{e.status === "sold" ? `Sold · ${e.sold_option} · ${money(e.sold_value)}` : e.status === "lost" ? "Lost" : "Open"}</Badge>
                  </div>
                  <div className="mt-2 grid gap-2 sm:grid-cols-3">
                    {OPTIONS.map(([k, label]) => {
                      const price = e[`${k}_price` as const];
                      if (price === null) return null;
                      return (
                        <div key={k} className={`rounded-lg border p-2 text-sm ${e.sold_option === k ? "border-green bg-green-tint" : "border-sand-dark bg-cream"}`}>
                          <b>{label} · {money(price)}</b>
                          <div className="muted">{e[`${k}_description` as const]}</div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {e.status === "open" && OPTIONS.filter(([k]) => e[`${k}_price` as const] !== null).map(([k, label]) => (
                      <ActionForm key={k} action={markEstimate} submit={`Sold: ${label}`} submitClass="btn-go min-h-9">
                        <input type="hidden" name="id" value={e.id} /><input type="hidden" name="status" value="sold" /><input type="hidden" name="option" value={k} />
                      </ActionForm>
                    ))}
                    {e.status === "open" && (
                      <ActionForm action={markEstimate} submit="Lost" submitClass="btn-danger min-h-9">
                        <input type="hidden" name="id" value={e.id} /><input type="hidden" name="status" value="lost" />
                      </ActionForm>
                    )}
                    {e.status !== "open" && !job && (
                      <ActionForm action={markEstimate} submit="Reopen" submitClass="btn-ghost min-h-9">
                        <input type="hidden" name="id" value={e.id} /><input type="hidden" name="status" value="open" />
                      </ActionForm>
                    )}
                  </div>
                  {e.status === "sold" && (job ? (
                    <p className="mt-2 text-sm font-semibold text-green">Booked for {when(job.start_at, shop.time_zone)}</p>
                  ) : (
                    <details className="mt-2">
                      <summary className="cursor-pointer font-semibold text-green">Book the job</summary>
                      <ActionForm action={bookFromEstimate} submit="Book it" className="mt-2">
                        <input type="hidden" name="id" value={e.id} />
                        <div className="grid gap-2 sm:grid-cols-2">
                          <input className="input" type="datetime-local" name="start_at" required />
                          <select className="input" name="technician_id" defaultValue="">
                            <option value="">Not assigned yet</option>
                            {techs.data?.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                          </select>
                        </div>
                      </ActionForm>
                    </details>
                  ))}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
}
