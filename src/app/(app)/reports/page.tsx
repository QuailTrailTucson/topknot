import { redirect } from "next/navigation";
import { requireShop, featureOn } from "@/lib/context";
import { createClient } from "@/lib/supabase/server";
import { PageHead, Stat } from "@/components/ui";
import { LEAD_LABEL, money } from "@/lib/labels";
import { pick, LEAD_ES } from "@/lib/i18n";

export const metadata = { title: "Reports" };

function yearAgoIso() {
  return new Date(Date.now() - 365 * 86400e3).toISOString();
}

export default async function Reports() {
  const { shop, profile } = await requireShop();
  if (!featureOn(shop, "reports")) redirect("/dashboard");
  const lang = profile.language;
  const T = pick(lang, {
    en: { title: "Reports", eyebrow: "Last 12 months", proTitle: "Reports are a Pro thing",
      proBody: "Revenue by month, win rate on estimates, and where your customers come from. Want to try Pro?",
      proBtn: "Ask about Pro", collected: "Collected (12 mo)", winRate: "Estimate win rate", sold: "sold", lost: "lost",
      won: "won", jobsDone: "Jobs completed", total: "total", byMonth: "Money collected by month",
      noPaid: "No paid invoices yet.", leads: "Where customers come from", notRecorded: "Not recorded" },
    es: { title: "Reportes", eyebrow: "Últimos 12 meses", proTitle: "Los reportes son de Pro",
      proBody: "Ingresos por mes, cotizaciones ganadas y de dónde llegan tus clientes. ¿Quieres probar Pro?",
      proBtn: "Preguntar por Pro", collected: "Cobrado (12 meses)", winRate: "Cotizaciones ganadas", sold: "vendidas", lost: "perdidas",
      won: "ganado", jobsDone: "Trabajos completados", total: "en total", byMonth: "Dinero cobrado por mes",
      noPaid: "Todavía no hay facturas pagadas.", leads: "De dónde llegan tus clientes", notRecorded: "Sin registrar" },
  });
  if (shop.tier !== "pro") {
    return (
      <>
        <PageHead title={T.title} />
        <div className="card max-w-xl">
          <h2 className="mb-2">{T.proTitle}</h2>
          <p className="mb-3">{T.proBody}</p>
          <a className="btn-main" href={`mailto:quailtrailtucson@gmail.com?subject=${encodeURIComponent("Switch to Topknot Pro: " + shop.name)}`}>{T.proBtn}</a>
        </div>
      </>
    );
  }

  const supabase = await createClient();
  const yearAgo = yearAgoIso();
  const [paid, est, customers, jobs] = await Promise.all([
    supabase.from("invoices").select("total, paid_at").eq("paid", true).gte("paid_at", yearAgo),
    supabase.from("estimates").select("status, sold_value"),
    supabase.from("customers").select("lead_source"),
    supabase.from("jobs").select("status"),
  ]);

  // Revenue by month (last 12)
  const byMonth = new Map<string, number>();
  for (const i of paid.data ?? []) {
    const m = new Date(i.paid_at!).toLocaleDateString(lang === "es" ? "es-MX" : "en-US", { timeZone: shop.time_zone, year: "numeric", month: "short" });
    byMonth.set(m, (byMonth.get(m) ?? 0) + Number(i.total));
  }
  const months = [...byMonth.entries()];
  const maxMonth = Math.max(1, ...months.map(([, v]) => v));

  const sold = (est.data ?? []).filter((e) => e.status === "sold");
  const lost = (est.data ?? []).filter((e) => e.status === "lost");
  const winRate = sold.length + lost.length > 0 ? Math.round((sold.length / (sold.length + lost.length)) * 100) : null;
  const soldValue = sold.reduce((s, e) => s + Number(e.sold_value ?? 0), 0);

  const byLead = new Map<string, number>();
  for (const c of customers.data ?? []) {
    const k = c.lead_source ? (lang === "es" ? LEAD_ES[c.lead_source] ?? LEAD_LABEL[c.lead_source] : LEAD_LABEL[c.lead_source]) : T.notRecorded;
    byLead.set(k, (byLead.get(k) ?? 0) + 1);
  }
  const done = (jobs.data ?? []).filter((j) => j.status === "completed").length;

  return (
    <>
      <PageHead title={T.title} eyebrow={T.eyebrow} />
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <Stat label={T.collected} value={money((paid.data ?? []).reduce((s, i) => s + Number(i.total), 0))} />
        <Stat label={T.winRate} value={winRate === null ? "—" : `${winRate}%`} note={`${sold.length} ${T.sold} · ${lost.length} ${T.lost} · ${money(soldValue)} ${T.won}`} />
        <Stat label={T.jobsDone} value={String(done)} note={`${jobs.data?.length ?? 0} ${T.total}`} />
      </div>

      <section className="card mb-5">
        <h2 className="mb-3">{T.byMonth}</h2>
        {months.length === 0 ? <p className="muted">{T.noPaid}</p> : (
          <ul className="flex flex-col gap-2">
            {months.map(([m, v]) => (
              <li key={m} className="grid grid-cols-[6rem_1fr_6rem] items-center gap-2">
                <span className="muted">{m}</span>
                <span className="h-5 rounded bg-green" style={{ width: `${Math.max(2, (v / maxMonth) * 100)}%` }} />
                <span className="text-right font-semibold">{money(v)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card max-w-xl">
        <h2 className="mb-3">{T.leads}</h2>
        <ul>
          {[...byLead.entries()].sort((a, b) => b[1] - a[1]).map(([k, v]) => (
            <li key={k} className="table-row"><span>{k}</span><b>{v}</b></li>
          ))}
        </ul>
      </section>
    </>
  );
}
