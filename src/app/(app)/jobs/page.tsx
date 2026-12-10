import Link from "next/link";
import { packHas, requireShop } from "@/lib/context";
import { createClient } from "@/lib/supabase/server";
import { Badge, Empty, PageHead } from "@/components/ui";
import { ActionForm } from "@/components/action-form";
import { JobForm } from "@/components/forms";
import { advanceJob, assignTech } from "@/lib/actions/work";
import { money, NEXT_STEP_LABEL, JOB_STATUS_LABEL } from "@/lib/labels";
import { chrome, JOB_STATUS_ES, NEXT_STEP_ES, pick, whenLang } from "@/lib/i18n";

export const metadata = { title: "Jobs" };

function hoursAgo(h: number) {
  return new Date(Date.now() - h * 3600e3).toISOString();
}

export default async function Jobs({ searchParams }: PageProps<"/jobs">) {
  const { shop, profile } = await requireShop();
  const lang = profile.language;
  const C = chrome(lang);
  const T = pick(lang, {
    en: { title: "Jobs", book: "+ Book a job", upcoming: "Upcoming", open: "Not done", done: "Completed", none: "No jobs here.",
      noCustomer: "No customer", assign: "Assign", assignTech: "Assign a tech", addTech: "Add a tech in", settings: "Settings",
      toMove: "to move this job along.", confirmDone: "Complete this job and make the invoice?" },
    es: { title: "Trabajos", book: "+ Agendar trabajo", upcoming: "Próximos", open: "Sin terminar", done: "Completados", none: "No hay trabajos aquí.",
      noCustomer: "Sin cliente", assign: "Asignar", assignTech: "Asigna un técnico", addTech: "Agrega un técnico en", settings: "Configuración",
      toMove: "para avanzar este trabajo.", confirmDone: "¿Completar este trabajo y hacer la factura?" },
  });
  const VIEWS = { upcoming: T.upcoming, open: T.open, done: T.done } as const;
  const rawView = (await searchParams).view;
  const view: keyof typeof VIEWS = typeof rawView === "string" && rawView in VIEWS ? (rawView as keyof typeof VIEWS) : "upcoming";
  const supabase = await createClient();

  let q = supabase.from("jobs").select("id, code, name, status, start_at, total, technician_id, sub_cost, customers(name, phone, address), technicians(name), subcontractors(name)").limit(150);
  if (view === "upcoming") q = q.gte("start_at", hoursAgo(24)).order("start_at");
  else if (view === "open") q = q.neq("status", "completed").order("start_at");
  else q = q.eq("status", "completed").order("start_at", { ascending: false });

  const [{ data: jobs }, customers, techs, jobTypes] = await Promise.all([
    q,
    supabase.from("customers").select("id, name").order("name"),
    supabase.from("technicians").select("id, name").eq("active", true).order("name"),
    supabase.from("job_types").select("id, name").order("name"),
  ]);
  const hasSubs = packHas(shop.pack, "subs");
  const { data: subs } = hasSubs
    ? await supabase.from("subcontractors").select("id, name").eq("active", true).order("name")
    : { data: null };
  const statusLabel = (s: string) => (lang === "es" ? JOB_STATUS_ES[s] : JOB_STATUS_LABEL[s]) ?? s;
  const stepLabel = (s: string) => (lang === "es" ? NEXT_STEP_ES[s] : NEXT_STEP_LABEL[s]);

  return (
    <>
      <PageHead title={T.title} />
      <details className="card mb-5">
        <summary className="cursor-pointer font-display text-lg font-semibold text-green">{T.book}</summary>
        <div className="mt-3">
          <JobForm lang={lang} customers={customers.data ?? []} techs={techs.data ?? []} jobTypes={jobTypes.data ?? []}
            defaultHours={Number(shop.default_job_hours ?? 1)} defaultStartHour={shop.default_start_hour ?? 8} subs={subs ?? undefined} />
        </div>
      </details>

      <div className="mb-4 flex flex-wrap gap-2">
        {Object.entries(VIEWS).map(([k, v]) => (
          <Link key={k} href={`/jobs?view=${k}`} className={k === view ? "btn-go min-h-9" : "btn-ghost min-h-9"}>{v}</Link>
        ))}
      </div>

      <div className="card">
        {(jobs?.length ?? 0) === 0 ? (
          <Empty>{T.none}</Empty>
        ) : (
          <ul>
            {jobs!.map((j) => {
              const cust = j.customers as { name: string; phone: string | null; address: string | null } | null;
              const step = stepLabel(j.status);
              return (
                <li key={j.id} className="border-b border-sand-dark py-3 last:border-b-0">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="font-semibold">{j.name} <span className="muted">{j.code}</span></div>
                      <div className="text-xs font-bold tracking-wide text-green">
                        {whenLang(lang, j.start_at, shop.time_zone)} · {(j.technicians as { name: string } | null)?.name ?? C.unassigned}
                      </div>
                      <div className="muted">{cust?.name ?? T.noCustomer}{cust?.address ? ` · ${cust.address}` : ""}</div>
                      {(j.subcontractors as { name: string } | null)?.name && (
                        <div className="muted">Sub: {(j.subcontractors as { name: string }).name}{j.sub_cost != null ? ` · ${money(j.sub_cost)}` : ""}</div>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-semibold">{money(j.total)}</span>
                      <Badge kind={j.status}>{statusLabel(j.status)}</Badge>
                    </div>
                  </div>
                  {step && (
                    <div className="mt-2">
                      {j.technician_id ? (
                        <ActionForm action={advanceJob} submit={step} workingLabel={C.working} submitClass={j.status === "working" ? "btn-go min-h-10" : "btn-main min-h-10"}
                          confirm={j.status === "working" ? T.confirmDone : undefined}
                          textLabels={{ title: C.textForCustomer, sms: C.textFromPhone, copy: C.copy }}>
                          <input type="hidden" name="id" value={j.id} />
                        </ActionForm>
                      ) : (techs.data?.length ?? 0) > 0 ? (
                        <ActionForm action={assignTech} submit={T.assign} workingLabel={C.working} submitClass="btn-ghost min-h-10" className="sm:flex-row sm:items-start">
                          <input type="hidden" name="id" value={j.id} />
                          <select className="input sm:max-w-60" name="technician_id" defaultValue="" required>
                            <option value="" disabled>{T.assignTech}</option>
                            {techs.data!.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                          </select>
                        </ActionForm>
                      ) : (
                        <p className="muted">{T.addTech} <Link className="link" href="/settings">{T.settings}</Link> {T.toMove}</p>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
}
