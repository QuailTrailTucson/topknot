import Link from "next/link";
import { requireShop } from "@/lib/context";
import { createClient } from "@/lib/supabase/server";
import { Badge, Empty, PageHead, Stat } from "@/components/ui";
import { JobForm } from "@/components/forms";
import { money } from "@/lib/labels";
import { JOB_STATUS_ES, chrome, pick, whenLang } from "@/lib/i18n";
import { JOB_STATUS_LABEL } from "@/lib/labels";

export const metadata = { title: "Dashboard" };

function dayBounds(tz: string) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date());
}

export default async function Dashboard() {
  const { shop, profile } = await requireShop();
  const lang = profile.language;
  const C = chrome(lang);
  const T = pick(lang, {
    en: {
      hi: "Hi", unpaid: "Unpaid invoices", open: "open", collected: "Collected this month", openEst: "Open estimates",
      waiting: "waiting on a yes", today: "Today", allJobs: "All jobs", nothingToday: "Nothing on the schedule today.",
      book: "Book a job", addFirst: "Add a customer first.", goCustomers: "Go to customers", noCustomer: "No customer",
    },
    es: {
      hi: "Hola", unpaid: "Facturas sin pagar", open: "abiertas", collected: "Cobrado este mes", openEst: "Cotizaciones abiertas",
      waiting: "esperando un sí", today: "Hoy", allJobs: "Todos los trabajos", nothingToday: "No hay nada en la agenda hoy.",
      book: "Agendar trabajo", addFirst: "Primero agrega un cliente.", goCustomers: "Ir a clientes", noCustomer: "Sin cliente",
    },
  });

  const supabase = await createClient();
  const today = dayBounds(shop.time_zone);
  const start = new Date(`${today}T00:00:00`);
  const from = new Date(start.getTime() - 24 * 3600e3).toISOString();
  const to = new Date(start.getTime() + 48 * 3600e3).toISOString();
  const monthStart = `${today.slice(0, 8)}01`;

  const [jobs, unpaid, openEst, paidMonth, customers, techs, jobTypes] = await Promise.all([
    supabase.from("jobs").select("id, name, status, start_at, total, customers(name), technicians(name)").gte("start_at", from).lt("start_at", to).order("start_at"),
    supabase.from("invoices").select("total").eq("paid", false),
    supabase.from("estimates").select("good_price, better_price, best_price").eq("status", "open"),
    supabase.from("invoices").select("total").eq("paid", true).gte("paid_at", monthStart),
    supabase.from("customers").select("id, name").order("name"),
    supabase.from("technicians").select("id, name").eq("active", true).order("name"),
    supabase.from("job_types").select("id, name").order("name"),
  ]);

  const todayJobs = (jobs.data ?? []).filter(
    (j) => j.start_at && new Intl.DateTimeFormat("en-CA", { timeZone: shop.time_zone }).format(new Date(j.start_at)) === today,
  );
  const sum = (rows: { total: number }[] | null) => (rows ?? []).reduce((s, r) => s + Number(r.total), 0);
  const estValue = (openEst.data ?? []).reduce((s, e) => s + Number(e.better_price ?? e.good_price ?? e.best_price ?? 0), 0);
  const statusLabel = (s: string) => (lang === "es" ? JOB_STATUS_ES[s] : JOB_STATUS_LABEL[s]) ?? s;

  return (
    <>
      <PageHead title={`${T.hi} ${profile.name?.split(" ")[0] ?? ""}`} eyebrow={shop.name} />
      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <Stat label={T.unpaid} value={money(sum(unpaid.data))} note={`${unpaid.data?.length ?? 0} ${T.open}`} />
        <Stat label={T.collected} value={money(sum(paidMonth.data))} />
        <Stat label={T.openEst} value={money(estValue)} note={`${openEst.data?.length ?? 0} ${T.waiting}`} />
      </div>

      <section className="card mb-6">
        <div className="mb-2 flex items-center justify-between">
          <h2>{T.today}</h2>
          <Link className="link text-sm" href="/jobs">{T.allJobs}</Link>
        </div>
        {todayJobs.length === 0 ? (
          <Empty>{T.nothingToday}</Empty>
        ) : (
          <ul>
            {todayJobs.map((j) => (
              <li key={j.id} className="table-row">
                <div>
                  <div className="font-semibold">{j.name}</div>
                  <div className="text-xs font-bold tracking-wide text-green">
                    {whenLang(lang, j.start_at, shop.time_zone)} · {(j.customers as { name: string } | null)?.name ?? T.noCustomer} · {(j.technicians as { name: string } | null)?.name ?? C.unassigned}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-semibold">{money(j.total)}</span>
                  <Badge kind={j.status}>{statusLabel(j.status)}</Badge>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card">
        <h2 className="mb-3">{T.book}</h2>
        {(customers.data?.length ?? 0) === 0 ? (
          <p>{T.addFirst} <Link className="link" href="/customers">{T.goCustomers}</Link></p>
        ) : (
          <JobForm
            lang={lang}
            customers={customers.data ?? []}
            techs={techs.data ?? []}
            jobTypes={jobTypes.data ?? []}
            defaultHours={Number(shop.default_job_hours ?? 1)}
            defaultStartHour={shop.default_start_hour ?? 8}
          />
        )}
      </section>
    </>
  );
}
