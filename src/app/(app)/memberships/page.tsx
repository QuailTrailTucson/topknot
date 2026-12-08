import { redirect } from "next/navigation";
import { requireShop, featureOn } from "@/lib/context";
import { createClient } from "@/lib/supabase/server";
import { Empty, PageHead } from "@/components/ui";
import { ActionForm } from "@/components/action-form";
import { addMember, saveMembershipPlan } from "@/lib/actions/field";
import { money } from "@/lib/labels";

export const metadata = { title: "Memberships" };

export default async function Memberships() {
  const { shop } = await requireShop();
  if (!featureOn(shop, "memberships")) redirect("/dashboard");
  const supabase = await createClient();
  const [{ data: plans }, { data: members }, customers] = await Promise.all([
    supabase.from("membership_plans").select("*").order("name"),
    supabase.from("memberships").select("*, customers(name, phone), membership_plans(name, price)").order("renews_on"),
    supabase.from("customers").select("id, name").order("name"),
  ]);
  if (shop.tier !== "pro") {
    return (
      <>
        <PageHead title="Memberships" />
        <div className="card max-w-xl">
          <h2 className="mb-2">Memberships are a Pro thing</h2>
          <p className="mb-3">Plans your customers pay for monthly or yearly, with perks and included visits. Want to try Pro?</p>
          <a className="btn-main" href={`mailto:quailtrailtucson@gmail.com?subject=${encodeURIComponent("Switch to Topknot Pro: " + shop.name)}`}>Ask about Pro</a>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHead title="Memberships" />
      <div className="mb-5 grid gap-5 lg:grid-cols-2">
        <section className="card">
          <h2 className="mb-3">Plans</h2>
          {(plans?.length ?? 0) > 0 && (
            <ul className="mb-3">
              {plans!.map((p) => (
                <li key={p.id} className="table-row"><b>{p.name}</b><span>{money(p.price)}/mo{p.perks ? <span className="muted"> · {p.perks}</span> : null}</span></li>
              ))}
            </ul>
          )}
          <ActionForm action={saveMembershipPlan} submit="Add plan" submitClass="btn-ghost" resetOnOk>
            <div className="grid gap-2 sm:grid-cols-2">
              <input className="input" name="name" placeholder="Priority Club" required />
              <input className="input" type="number" name="price" min="0" step="0.01" placeholder="Price $/mo" required />
              <input className="input sm:col-span-2" name="perks" placeholder="Perks (priority scheduling, 10% off...)" />
              <input className="input sm:col-span-2" name="visits" placeholder="Included visits (2 tune-ups a year...)" />
            </div>
          </ActionForm>
        </section>
        <section className="card">
          <h2 className="mb-3">Members</h2>
          {(members?.length ?? 0) === 0 ? <Empty>No members yet.</Empty> : (
            <ul className="mb-3">
              {members!.map((m) => (
                <li key={m.id} className="table-row">
                  <span><b>{(m.customers as { name: string } | null)?.name}</b><span className="muted"> · {(m.membership_plans as { name: string } | null)?.name}</span></span>
                  <span className="muted">{m.renews_on ? `renews ${m.renews_on}` : ""}</span>
                </li>
              ))}
            </ul>
          )}
          <ActionForm action={addMember} submit="Add member" submitClass="btn-ghost" resetOnOk>
            <div className="grid gap-2 sm:grid-cols-3">
              <select className="input" name="customer_id" required defaultValue="">
                <option value="" disabled>Customer</option>
                {customers.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <select className="input" name="plan_id" required defaultValue="">
                <option value="" disabled>Plan</option>
                {plans?.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <input className="input" type="date" name="renews_on" />
            </div>
          </ActionForm>
        </section>
      </div>
    </>
  );
}
