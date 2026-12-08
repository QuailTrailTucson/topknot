import { redirect } from "next/navigation";
import { requireShop, featureOn } from "@/lib/context";
import { createClient } from "@/lib/supabase/server";
import { Badge, Empty, PageHead } from "@/components/ui";
import { ActionForm } from "@/components/action-form";
import { bookFromEstimate, logFollowup, markEstimate, saveEstimate } from "@/lib/actions/work";
import { money } from "@/lib/labels";
import { chrome, OPTION_ES, pick, whenLang } from "@/lib/i18n";

export const metadata = { title: "Estimates" };

const OPTION_EN: Record<string, string> = { good: "Good", better: "Better", best: "Best" };
const OPTS = ["good", "better", "best"] as const;

export default async function Estimates() {
  const { shop, profile } = await requireShop();
  if (!featureOn(shop, "estimates")) redirect("/dashboard");
  const lang = profile.language;
  const C = chrome(lang);
  const opt = (k: string) => (lang === "es" ? OPTION_ES[k] : OPTION_EN[k]);
  const T = pick(lang, {
    en: { title: "Estimates", add: "+ New estimate", what: "What's it for?", ph: "New AC system", includes: "What", includes2: "includes",
      price: "Price ($)", techOpt: "Tech (optional)", save: "Save estimate", none: "No estimates yet.",
      open: "Open", lost: "Lost", sold: "Sold", markSold: "Sold:", markLost: "Lost", reopen: "Reopen",
      booked: "Booked for", book: "Book the job", bookIt: "Book it",
      followup: "Log a follow-up", followupBtn: "Log it", note: "Note (optional)",
      call: "Call", text: "Text", emailM: "Email",
      followups: (n: number, m: string) => `Followed up ${n} time${n === 1 ? "" : "s"}${m ? ` · last by ${m}` : ""}` },
    es: { title: "Cotizaciones", add: "+ Nueva cotización", what: "¿Para qué es?", ph: "Sistema de clima nuevo", includes: "Qué incluye", includes2: "",
      price: "Precio ($)", techOpt: "Técnico (opcional)", save: "Guardar cotización", none: "Todavía no hay cotizaciones.",
      open: "Abierta", lost: "Perdida", sold: "Vendida", markSold: "Vendida:", markLost: "Perdida", reopen: "Reabrir",
      booked: "Agendado para", book: "Agendar el trabajo", bookIt: "Agendar",
      followup: "Registrar seguimiento", followupBtn: "Registrar", note: "Nota (opcional)",
      call: "Llamada", text: "Mensaje", emailM: "Correo",
      followups: (n: number, m: string) => `${n} seguimiento${n === 1 ? "" : "s"}${m ? ` · último por ${m}` : ""}` },
  });

  const supabase = await createClient();
  const [{ data: estimates }, customers, techs] = await Promise.all([
    supabase.from("estimates").select("*, customers(name), jobs(id, start_at)").order("created_at", { ascending: false }).limit(150),
    supabase.from("customers").select("id, name").order("name"),
    supabase.from("technicians").select("id, name").eq("active", true).order("name"),
  ]);

  return (
    <>
      <PageHead title={T.title} />
      <details className="card mb-5">
        <summary className="cursor-pointer font-display text-lg font-semibold text-green">{T.add}</summary>
        <div className="mt-3">
          <ActionForm action={saveEstimate} submit={T.save} workingLabel={C.working} resetOnOk
            textLabels={{ title: C.textForCustomer, sms: C.textFromPhone, copy: C.copy }}>
            <div className="grid gap-3 sm:grid-cols-2">
              <label><span className="label">{C.customer}</span>
                <select className="input" name="customer_id" required defaultValue="">
                  <option value="" disabled>{C.pickCustomer}</option>
                  {customers.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
              <label><span className="label">{T.what}</span><input className="input" name="name" placeholder={T.ph} required /></label>
              {OPTS.map((k) => (
                <div key={k} className="grid gap-2 rounded-lg border border-sand-dark bg-cream p-3 sm:col-span-2 sm:grid-cols-[1fr_9rem]">
                  <label><span className="label">{opt(k)}</span><input className="input" name={`${k}_description`} placeholder={`${T.includes} ${opt(k)} ${T.includes2}`.trim()} /></label>
                  <label><span className="label">{T.price}</span><input className="input" type="number" name={`${k}_price`} min="0" step="0.01" inputMode="decimal" /></label>
                </div>
              ))}
              <label><span className="label">{T.techOpt}</span>
                <select className="input" name="technician_id" defaultValue="">
                  <option value="">{C.none}</option>
                  {techs.data?.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </label>
            </div>
          </ActionForm>
        </div>
      </details>

      <div className="card">
        {(estimates?.length ?? 0) === 0 ? <Empty>{T.none}</Empty> : (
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
                    <Badge kind={e.status}>{e.status === "sold" ? `${T.sold} · ${opt(e.sold_option ?? "")} · ${money(e.sold_value)}` : e.status === "lost" ? T.lost : T.open}</Badge>
                  </div>
                  <div className="mt-2 grid gap-2 sm:grid-cols-3">
                    {OPTS.map((k) => {
                      const price = e[`${k}_price` as const];
                      if (price === null) return null;
                      return (
                        <div key={k} className={`rounded-lg border p-2 text-sm ${e.sold_option === k ? "border-green bg-green-tint" : "border-sand-dark bg-cream"}`}>
                          <b>{opt(k)} · {money(price)}</b>
                          <div className="muted">{e[`${k}_description` as const]}</div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {e.status === "open" && OPTS.filter((k) => e[`${k}_price` as const] !== null).map((k) => (
                      <ActionForm key={k} action={markEstimate} submit={`${T.markSold} ${opt(k)}`} workingLabel={C.working} submitClass="btn-go min-h-9">
                        <input type="hidden" name="id" value={e.id} /><input type="hidden" name="status" value="sold" /><input type="hidden" name="option" value={k} />
                      </ActionForm>
                    ))}
                    {e.status === "open" && (
                      <ActionForm action={markEstimate} submit={T.markLost} workingLabel={C.working} submitClass="btn-danger min-h-9">
                        <input type="hidden" name="id" value={e.id} /><input type="hidden" name="status" value="lost" />
                      </ActionForm>
                    )}
                    {e.status !== "open" && !job && (
                      <ActionForm action={markEstimate} submit={T.reopen} workingLabel={C.working} submitClass="btn-ghost min-h-9">
                        <input type="hidden" name="id" value={e.id} /><input type="hidden" name="status" value="open" />
                      </ActionForm>
                    )}
                  </div>
                  {e.status === "open" && (
                    <details className="mt-2">
                      <summary className="cursor-pointer text-sm font-semibold text-green">
                        {T.followup}{(e.followup_count ?? 0) > 0 ? ` · ${T.followups(e.followup_count ?? 0, e.followup_method ? ({ call: T.call, text: T.text, email: T.emailM })[e.followup_method] ?? "" : "")}` : ""}
                      </summary>
                      <ActionForm action={logFollowup} submit={T.followupBtn} workingLabel={C.working} submitClass="btn-ghost min-h-9" className="mt-2" resetOnOk
                        textLabels={{ title: C.textForCustomer, sms: C.textFromPhone, copy: C.copy }}>
                        <input type="hidden" name="id" value={e.id} />
                        <div className="grid gap-2 sm:grid-cols-2">
                          <select className="input" name="method" defaultValue="call">
                            <option value="call">{T.call}</option>
                            <option value="text">{T.text}</option>
                            <option value="email">{T.emailM}</option>
                          </select>
                          <input className="input" name="note" placeholder={T.note} />
                        </div>
                      </ActionForm>
                    </details>
                  )}
                  {e.status === "sold" && (job ? (
                    <p className="mt-2 text-sm font-semibold text-green">{T.booked} {whenLang(lang, job.start_at, shop.time_zone)}</p>
                  ) : (
                    <details className="mt-2">
                      <summary className="cursor-pointer font-semibold text-green">{T.book}</summary>
                      <ActionForm action={bookFromEstimate} submit={T.bookIt} workingLabel={C.working} className="mt-2">
                        <input type="hidden" name="id" value={e.id} />
                        <div className="grid gap-2 sm:grid-cols-2">
                          <input className="input" type="datetime-local" name="start_at" required />
                          <select className="input" name="technician_id" defaultValue="">
                            <option value="">{C.notAssigned}</option>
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
