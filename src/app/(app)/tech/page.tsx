import { redirect } from "next/navigation";
import { requireShop, featureOn } from "@/lib/context";
import { createClient } from "@/lib/supabase/server";
import { Badge, Empty, PageHead } from "@/components/ui";
import { ActionForm } from "@/components/action-form";
import { advanceJob } from "@/lib/actions/work";
import { money, NEXT_STEP_LABEL, when } from "@/lib/labels";

export const metadata = { title: "My jobs" };

// Tech view: just this login's jobs, biggest buttons. Office/owner see all techs' jobs here too.
export default async function TechApp() {
  const { shop, userId, profile } = await requireShop();
  if (!featureOn(shop, "tech_app")) redirect("/dashboard");
  const supabase = await createClient();
  const { data: myTechs } = await supabase.from("technicians").select("id").eq("user_id", userId);
  const techIds = (myTechs ?? []).map((t) => t.id);

  let q = supabase.from("jobs").select("id, name, status, start_at, total, customers(name, phone, address)")
    .neq("status", "completed").order("start_at").limit(50);
  if (profile.role === "tech" && techIds.length > 0) q = q.in("technician_id", techIds);
  const { data: jobs } = await q;

  return (
    <>
      <PageHead title="My jobs" eyebrow={profile.name ?? ""} />
      <div className="mx-auto flex max-w-xl flex-col gap-4">
        {(jobs?.length ?? 0) === 0 ? (
          <div className="card"><Empty>Nothing on your list. Nice.</Empty></div>
        ) : (
          jobs!.map((j) => {
            const cust = j.customers as { name: string; phone: string | null; address: string | null } | null;
            const step = NEXT_STEP_LABEL[j.status];
            return (
              <div key={j.id} className="card">
                <div className="flex items-center justify-between gap-2">
                  <b>{when(j.start_at, shop.time_zone)}</b>
                  <Badge kind={j.status} />
                </div>
                <div className="my-1 font-display text-xl font-semibold text-ink">{j.name} · {money(j.total)}</div>
                <div className="muted">{cust?.name}{cust?.address ? ` · ${cust.address}` : ""}</div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {cust?.phone && <a className="btn-ghost" href={`tel:${cust.phone}`}>Call</a>}
                  {cust?.address && <a className="btn-ghost" href={`https://maps.apple.com/?q=${encodeURIComponent(cust.address)}`}>Map</a>}
                </div>
                {step && (
                  <div className="mt-3">
                    <ActionForm action={advanceJob} submit={step} submitClass={j.status === "working" ? "btn-go w-full" : "btn-main w-full"}
                      confirm={j.status === "working" ? "Complete this job and make the invoice?" : undefined}>
                      <input type="hidden" name="id" value={j.id} />
                    </ActionForm>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </>
  );
}
