import { redirect } from "next/navigation";
import { requireShop, featureOn, packHas } from "@/lib/context";
import { createClient } from "@/lib/supabase/server";
import { Empty, PageHead, Stat } from "@/components/ui";
import { ActionForm } from "@/components/action-form";
import { saveSub, setSubPaid, toggleSubActive } from "@/lib/actions/subs";
import { money } from "@/lib/labels";
import { chrome, pick, whenLang } from "@/lib/i18n";

export const metadata = { title: "Subs" };

function nowMs() {
  return Date.now();
}

// Subcontractor oversight for roofing shops: who your subs are, which jobs
// they're on, what you owe them and what's been paid.
export default async function Subs() {
  const { shop, profile, canEdit } = await requireShop();
  // Sub pay and margins are office work
  if (!canEdit) redirect("/dashboard");
  if (!packHas(shop.pack, "subs") || !featureOn(shop, "subs")) redirect("/dashboard");
  const lang = profile.language;
  const C = chrome(lang);
  const T = pick(lang, {
    en: { title: "Subs", eyebrow: "Your subcontractors and what you owe them",
      owed: "Owed to subs", paidMonth: "Paid out (30 days)", onJobs: "Subs on jobs",
      add: "+ Add a sub", save: "Save sub", name: "Name or company", phone: "Phone", email: "Email",
      trade: "What they do", tradePh: "Shingle & tile, foam, coatings...", license: "License #",
      insurance: "Insurance good through", rate: "Rate notes", ratePh: "Per square, day rate, who buys materials...",
      crew: "Your subs", noSubs: "No subs yet. Add the crews you hire.",
      insuranceOut: "Insurance expired", insuranceSoon: (d: number) => `Insurance expires in ${d} day${d === 1 ? "" : "s"}`,
      inactive: "Inactive", deactivate: "Deactivate", reactivate: "Reactivate",
      payouts: "Payouts", noPayouts: "Nothing owed. Assign a sub on any job (Jobs page) and the payout shows up here.",
      unpaidLbl: "owed", markPaid: "Mark paid", undoPaid: "Undo", paid: "PAID",
      jobTotal: "job", margin: "margin",
      howTo: "Put a sub on a job from the Jobs page when you book it. The payout lands here until you mark it paid." },
    es: { title: "Subcontratistas", eyebrow: "Tus subcontratistas y cuánto les debes",
      owed: "Debes a subs", paidMonth: "Pagado (30 días)", onJobs: "Subs en trabajos",
      add: "+ Agregar sub", save: "Guardar sub", name: "Nombre o compañía", phone: "Teléfono", email: "Correo",
      trade: "Qué hacen", tradePh: "Teja y lámina, espuma, recubrimientos...", license: "Núm. de licencia",
      insurance: "Seguro vigente hasta", rate: "Notas de tarifa", ratePh: "Por cuadro, por día, quién compra el material...",
      crew: "Tus subs", noSubs: "Todavía no hay subs. Agrega las cuadrillas que contratas.",
      insuranceOut: "Seguro vencido", insuranceSoon: (d: number) => `El seguro vence en ${d} día${d === 1 ? "" : "s"}`,
      inactive: "Inactivo", deactivate: "Desactivar", reactivate: "Reactivar",
      payouts: "Pagos", noPayouts: "No debes nada. Asigna un sub en un trabajo (página de Trabajos) y el pago aparece aquí.",
      unpaidLbl: "por pagar", markPaid: "Marcar pagado", undoPaid: "Deshacer", paid: "PAGADO",
      jobTotal: "trabajo", margin: "margen",
      howTo: "Asigna un sub al agendar un trabajo en la página de Trabajos. El pago queda aquí hasta que lo marques pagado." },
  });
  const supabase = await createClient();
  const [{ data: subs }, { data: subJobs }] = await Promise.all([
    supabase.from("subcontractors").select("*").order("active", { ascending: false }).order("name"),
    supabase.from("jobs").select("id, name, start_at, total, sub_cost, sub_paid, sub_paid_at, subcontractor_id, customers(name)")
      .not("subcontractor_id", "is", null).order("start_at", { ascending: false }).limit(200),
  ]);

  const jobs = subJobs ?? [];
  const unpaid = jobs.filter((j) => !j.sub_paid && j.sub_cost != null);
  const owed = unpaid.reduce((s, j) => s + Number(j.sub_cost ?? 0), 0);
  const now = nowMs();
  const monthAgo = now - 30 * 86400e3;
  const paidMonth = jobs.filter((j) => j.sub_paid && j.sub_paid_at && new Date(j.sub_paid_at).getTime() > monthAgo)
    .reduce((s, j) => s + Number(j.sub_cost ?? 0), 0);
  const daysLeft = (d: string) => Math.ceil((new Date(d + "T12:00:00").getTime() - now) / 86400e3);
  const subName = (id: string | null) => subs?.find((s) => s.id === id)?.name ?? "";

  return (
    <>
      <PageHead title={T.title} eyebrow={T.eyebrow} />
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <Stat label={T.owed} value={money(owed)} note={`${unpaid.length} ${T.unpaidLbl}`} />
        <Stat label={T.paidMonth} value={money(paidMonth)} />
        <Stat label={T.onJobs} value={String(jobs.filter((j) => !j.sub_paid).length)} />
      </div>

      <details className="card mb-5">
        <summary className="cursor-pointer font-display text-lg font-semibold text-green">{T.add}</summary>
        <div className="mt-3">
          <ActionForm action={saveSub} submit={T.save} workingLabel={C.working} resetOnOk>
            <div className="grid gap-3 sm:grid-cols-2">
              <label><span className="label">{T.name}</span><input className="input" name="name" required /></label>
              <label><span className="label">{T.trade}</span><input className="input" name="trade" placeholder={T.tradePh} /></label>
              <label><span className="label">{T.phone}</span><input className="input" name="phone" type="tel" /></label>
              <label><span className="label">{T.email}</span><input className="input" name="email" type="email" /></label>
              <label><span className="label">{T.license}</span><input className="input" name="license" /></label>
              <label><span className="label">{T.insurance}</span><input className="input" type="date" name="insurance_expires" /></label>
              <label className="sm:col-span-2"><span className="label">{T.rate}</span><input className="input" name="rate_note" placeholder={T.ratePh} /></label>
            </div>
          </ActionForm>
        </div>
      </details>

      <section className="card mb-5">
        <h2 className="mb-2">{T.crew}</h2>
        {(subs?.length ?? 0) === 0 ? <Empty>{T.noSubs}</Empty> : (
          <ul>
            {subs!.map((s) => {
              const d = s.insurance_expires ? daysLeft(s.insurance_expires) : null;
              return (
                <li key={s.id} className="border-b border-sand-dark py-3 last:border-b-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <b>{s.name}</b>{s.trade && <span className="muted"> · {s.trade}</span>}
                      {!s.active && <span className="ml-2 rounded bg-sand px-1.5 text-xs font-bold">{T.inactive}</span>}
                      <div className="muted">{[s.phone, s.license, s.rate_note].filter(Boolean).join(" · ")}</div>
                      {d !== null && d <= 30 && (
                        <div className="text-xs font-bold text-adobe">{d < 0 ? T.insuranceOut : T.insuranceSoon(d)}</div>
                      )}
                    </div>
                    <div className="flex gap-2">
                      {s.phone && <a className="btn-ghost min-h-9" href={`tel:${s.phone}`}>{C.call}</a>}
                      <form action={toggleSubActive}>
                        <input type="hidden" name="id" value={s.id} />
                        <input type="hidden" name="active" value={s.active ? "false" : "true"} />
                        <button className="btn-ghost min-h-9">{s.active ? T.deactivate : T.reactivate}</button>
                      </form>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="card">
        <h2 className="mb-2">{T.payouts}</h2>
        {jobs.length === 0 ? <Empty>{T.noPayouts}</Empty> : (
          <ul>
            {jobs.map((j) => (
              <li key={j.id} className="border-b border-sand-dark py-3 last:border-b-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <b>{subName(j.subcontractor_id)}</b> <span className="muted">· {j.name} · {(j.customers as { name: string } | null)?.name}</span>
                    <div className="text-xs font-bold tracking-wide text-green">
                      {whenLang(lang, j.start_at, shop.time_zone)} · {money(j.total)} {T.jobTotal}
                      {j.sub_cost != null && Number(j.total ?? 0) > 0 ? ` · ${money(Number(j.total) - Number(j.sub_cost))} ${T.margin}` : ""}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{money(j.sub_cost)}</span>
                    {j.sub_paid ? (
                      <>
                        <span className="rounded bg-green-tint px-1.5 text-xs font-bold text-green">{T.paid}</span>
                        <form action={setSubPaid}>
                          <input type="hidden" name="id" value={j.id} />
                          <input type="hidden" name="paid" value="false" />
                          <button className="btn-ghost min-h-9">{T.undoPaid}</button>
                        </form>
                      </>
                    ) : (
                      <form action={setSubPaid}>
                        <input type="hidden" name="id" value={j.id} />
                        <input type="hidden" name="paid" value="true" />
                        <button className="btn-main min-h-9">{T.markPaid}</button>
                      </form>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="muted mt-3">{T.howTo}</p>
      </section>
    </>
  );
}
