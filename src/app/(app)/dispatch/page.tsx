import Link from "next/link";
import { redirect } from "next/navigation";
import { requireShop, featureOn } from "@/lib/context";
import { createClient } from "@/lib/supabase/server";
import { Badge, Empty, PageHead } from "@/components/ui";
import { ActionForm } from "@/components/action-form";
import { advanceJob, assignTech } from "@/lib/actions/work";
import { money, NEXT_STEP_LABEL } from "@/lib/labels";
import { chrome, pick, JOB_STATUS_ES, NEXT_STEP_ES } from "@/lib/i18n";

export const metadata = { title: "Dispatch" };

function shiftDay(ymd: string, days: number) {
  const d = new Date(ymd + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export default async function Dispatch({ searchParams }: PageProps<"/dispatch">) {
  const { shop, profile } = await requireShop();
  if (!featureOn(shop, "dispatch")) redirect("/dashboard");
  const lang = profile.language;
  const C = chrome(lang);
  const T = pick(lang, {
    en: { title: "Dispatch", today: "Today", nothing: "Nothing scheduled this day. Book jobs from the Jobs page.",
      unassigned: "Unassigned", noStops: "No stops.", assign: "Assign", confirm: "Complete this job and make the invoice?" },
    es: { title: "Despacho", today: "Hoy", nothing: "No hay nada agendado este día. Agenda trabajos desde la página de Trabajos.",
      unassigned: "Sin asignar", noStops: "Sin paradas.", assign: "Asignar", confirm: "¿Completar este trabajo y hacer la factura?" },
  });
  const sp = await searchParams;
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: shop.time_zone }).format(new Date());
  const day = typeof sp.day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.day) ? sp.day : today;

  const supabase = await createClient();
  const [{ data: jobs }, { data: techs }] = await Promise.all([
    supabase.from("jobs").select("id, name, status, start_at, total, technician_id, customers(name, address)").order("start_at"),
    supabase.from("technicians").select("id, name").eq("active", true).order("name"),
  ]);
  const fmt = new Intl.DateTimeFormat("en-CA", { timeZone: shop.time_zone });
  const dayJobs = (jobs ?? []).filter((j) => j.start_at && fmt.format(new Date(j.start_at)) === day);
  const timeOf = (iso: string | null) => (iso ? new Date(iso).toLocaleTimeString(lang === "es" ? "es-MX" : "en-US", { timeZone: shop.time_zone, hour: "numeric", minute: "2-digit" }) : "");
  const lanes = [...(techs ?? []).map((t) => ({ id: t.id as string | null, name: t.name })), { id: null, name: T.unassigned }];
  const stepOf = (status: string) => (lang === "es" ? NEXT_STEP_ES[status] : NEXT_STEP_LABEL[status]);
  const statusLabel = (status: string) => (lang === "es" ? JOB_STATUS_ES[status] : undefined);

  return (
    <>
      <PageHead title={T.title}>
        <div className="flex items-center gap-2">
          <Link className="btn-ghost min-h-9" href={`/dispatch?day=${shiftDay(day, -1)}`}>←</Link>
          <span className="font-display font-semibold">{day === today ? T.today : day}</span>
          <Link className="btn-ghost min-h-9" href={`/dispatch?day=${shiftDay(day, 1)}`}>→</Link>
        </div>
      </PageHead>

      {dayJobs.length === 0 ? (
        <div className="card"><Empty>{T.nothing}</Empty></div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
          {lanes.map((lane) => {
            const laneJobs = dayJobs.filter((j) => j.technician_id === lane.id);
            if (lane.id === null && laneJobs.length === 0) return null;
            return (
              <section key={lane.id ?? "none"} className="card">
                <h2 className="mb-2">{lane.name}</h2>
                {laneJobs.length === 0 ? <Empty>{T.noStops}</Empty> : (
                  <ul className="flex flex-col gap-3">
                    {laneJobs.map((j) => {
                      const step = stepOf(j.status);
                      return (
                        <li key={j.id} className="rounded-lg border border-sand-dark bg-cream p-3">
                          <div className="flex items-center justify-between gap-2">
                            <b>{timeOf(j.start_at)}</b>
                            <Badge kind={j.status}>{statusLabel(j.status)}</Badge>
                          </div>
                          <div className="font-semibold">{j.name} · {money(j.total)}</div>
                          <div className="muted">{(j.customers as { name: string; address: string | null } | null)?.name}{(j.customers as { address: string | null } | null)?.address ? ` · ${(j.customers as { address: string }).address}` : ""}</div>
                          <div className="mt-2 flex flex-wrap gap-2">
                            {lane.id === null ? (
                              <ActionForm action={assignTech} submit={T.assign} workingLabel={C.working} submitClass="btn-ghost min-h-9" className="sm:flex-row">
                                <input type="hidden" name="id" value={j.id} />
                                <select className="input min-h-9 py-1" name="technician_id" defaultValue="" required>
                                  <option value="" disabled>{C.pickTech}</option>
                                  {(techs ?? []).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                                </select>
                              </ActionForm>
                            ) : step ? (
                              <ActionForm action={advanceJob} submit={step} workingLabel={C.working} submitClass={j.status === "working" ? "btn-go min-h-9" : "btn-main min-h-9"}
                                confirm={j.status === "working" ? T.confirm : undefined}
                                textLabels={{ title: C.textForCustomer, sms: C.textFromPhone, copy: C.copy }}>
                                <input type="hidden" name="id" value={j.id} />
                              </ActionForm>
                            ) : null}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
