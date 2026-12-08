import Link from "next/link";
import { requireShop } from "@/lib/context";
import { createClient } from "@/lib/supabase/server";
import { Badge, Empty, PageHead } from "@/components/ui";
import { ActionForm } from "@/components/action-form";
import { JobForm } from "@/components/forms";
import { advanceJob, assignTech } from "@/lib/actions/work";
import { money, NEXT_STEP_LABEL, when } from "@/lib/labels";

export const metadata = { title: "Jobs" };

function hoursAgo(h: number) {
  return new Date(Date.now() - h * 3600e3).toISOString();
}

const VIEWS = { upcoming: "Upcoming", open: "Not done", done: "Completed" } as const;

export default async function Jobs({ searchParams }: PageProps<"/jobs">) {
  const { shop } = await requireShop();
  const view = ((await searchParams).view as keyof typeof VIEWS) ?? "upcoming";
  const supabase = await createClient();

  let q = supabase.from("jobs").select("id, code, name, status, start_at, total, technician_id, customers(name, phone, address), technicians(name)").limit(150);
  const dayAgo = hoursAgo(24);
  if (view === "upcoming") q = q.gte("start_at", dayAgo).order("start_at");
  else if (view === "open") q = q.neq("status", "completed").order("start_at");
  else q = q.eq("status", "completed").order("start_at", { ascending: false });

  const [{ data: jobs }, customers, techs, jobTypes] = await Promise.all([
    q,
    supabase.from("customers").select("id, name").order("name"),
    supabase.from("technicians").select("id, name").eq("active", true).order("name"),
    supabase.from("job_types").select("id, name").order("name"),
  ]);

  return (
    <>
      <PageHead title="Jobs" />
      <details className="card mb-5">
        <summary className="cursor-pointer font-display text-lg font-semibold text-green">+ Book a job</summary>
        <div className="mt-3">
          <JobForm customers={customers.data ?? []} techs={techs.data ?? []} jobTypes={jobTypes.data ?? []}
            defaultHours={Number(shop.default_job_hours ?? 1)} defaultStartHour={shop.default_start_hour ?? 8} />
        </div>
      </details>

      <div className="mb-4 flex flex-wrap gap-2">
        {Object.entries(VIEWS).map(([k, v]) => (
          <Link key={k} href={`/jobs?view=${k}`} className={k === view ? "btn-go min-h-9" : "btn-ghost min-h-9"}>{v}</Link>
        ))}
      </div>

      <div className="card">
        {(jobs?.length ?? 0) === 0 ? (
          <Empty>No jobs here.</Empty>
        ) : (
          <ul>
            {jobs!.map((j) => {
              const cust = j.customers as { name: string; phone: string | null; address: string | null } | null;
              const step = NEXT_STEP_LABEL[j.status];
              return (
                <li key={j.id} className="border-b border-sand-dark py-3 last:border-b-0">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="font-semibold">{j.name} <span className="muted">{j.code}</span></div>
                      <div className="text-xs font-bold tracking-wide text-green">
                        {when(j.start_at, shop.time_zone)} · {(j.technicians as { name: string } | null)?.name ?? "Unassigned"}
                      </div>
                      <div className="muted">{cust?.name ?? "No customer"}{cust?.address ? ` · ${cust.address}` : ""}</div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-semibold">{money(j.total)}</span>
                      <Badge kind={j.status} />
                    </div>
                  </div>
                  {step && (
                    <div className="mt-2">
                      {j.technician_id ? (
                        <ActionForm action={advanceJob} submit={step} submitClass={j.status === "working" ? "btn-go min-h-10" : "btn-main min-h-10"}
                          confirm={j.status === "working" ? "Complete this job and make the invoice?" : undefined}>
                          <input type="hidden" name="id" value={j.id} />
                        </ActionForm>
                      ) : (techs.data?.length ?? 0) > 0 ? (
                        <ActionForm action={assignTech} submit="Assign" submitClass="btn-ghost min-h-10" className="sm:flex-row sm:items-start">
                          <input type="hidden" name="id" value={j.id} />
                          <select className="input sm:max-w-60" name="technician_id" defaultValue="" required>
                            <option value="" disabled>Assign a tech</option>
                            {techs.data!.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                          </select>
                        </ActionForm>
                      ) : (
                        <p className="muted">Add a tech in <Link className="link" href="/settings">Settings</Link> to move this job along.</p>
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
