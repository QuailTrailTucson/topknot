import Link from "next/link";
import { requireShop } from "@/lib/context";
import { createClient } from "@/lib/supabase/server";
import { Badge, Empty, PageHead, Stat } from "@/components/ui";
import { JobForm } from "@/components/forms";
import { money, when } from "@/lib/labels";

export const metadata = { title: "Dashboard" };

function dayBounds(tz: string) {
  const ymd = new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date());
  return ymd; // YYYY-MM-DD in the shop's time zone
}

export default async function Dashboard() {
  const { shop, profile } = await requireShop();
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

  return (
    <>
      <PageHead title={`Hi ${profile.name?.split(" ")[0] ?? "there"}`} eyebrow={shop.name} />
      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <Stat label="Unpaid invoices" value={money(sum(unpaid.data))} note={`${unpaid.data?.length ?? 0} open`} />
        <Stat label="Collected this month" value={money(sum(paidMonth.data))} />
        <Stat label="Open estimates" value={money(estValue)} note={`${openEst.data?.length ?? 0} waiting on a yes`} />
      </div>

      <section className="card mb-6">
        <div className="mb-2 flex items-center justify-between">
          <h2>Today</h2>
          <Link className="link text-sm" href="/jobs">All jobs</Link>
        </div>
        {todayJobs.length === 0 ? (
          <Empty>Nothing on the schedule today.</Empty>
        ) : (
          <ul>
            {todayJobs.map((j) => (
              <li key={j.id} className="table-row">
                <div>
                  <div className="font-semibold">{j.name}</div>
                  <div className="text-xs font-bold tracking-wide text-green">
                    {when(j.start_at, shop.time_zone)} · {(j.customers as { name: string } | null)?.name ?? "No customer"} · {(j.technicians as { name: string } | null)?.name ?? "Unassigned"}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-semibold">{money(j.total)}</span>
                  <Badge kind={j.status} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card">
        <h2 className="mb-3">Book a job</h2>
        {(customers.data?.length ?? 0) === 0 ? (
          <p>Add a customer first. <Link className="link" href="/customers">Go to customers</Link></p>
        ) : (
          <JobForm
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
