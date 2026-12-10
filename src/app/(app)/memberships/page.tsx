import { redirect } from "next/navigation";
import { requireShop, featureOn } from "@/lib/context";
import { createClient } from "@/lib/supabase/server";
import { Empty, PageHead } from "@/components/ui";
import { ActionForm } from "@/components/action-form";
import { addMember, saveMembershipPlan } from "@/lib/actions/field";
import { money } from "@/lib/labels";
import { chrome, pick } from "@/lib/i18n";
import { mailto } from "@/lib/config";

export const metadata = { title: "Memberships" };

export default async function Memberships() {
  const { shop, profile, canEdit } = await requireShop();
  if (!featureOn(shop, "memberships")) redirect("/dashboard");
  const lang = profile.language;
  const C = chrome(lang);
  const T = pick(lang, {
    en: { title: "Memberships", proTitle: "Memberships are a Pro thing",
      proBody: "Plans your customers pay for monthly or yearly, with perks and included visits. Want to try Pro?",
      proBtn: "Ask about Pro", plans: "Plans", addPlan: "Add plan", planName: "Priority Club", pricePh: "Price $/mo",
      perksPh: "Perks (priority scheduling, 10% off...)", visitsPh: "Included visits (2 tune-ups a year...)",
      members: "Members", noMembers: "No members yet.", addMember: "Add member", plan: "Plan", renews: "renews", mo: "/mo",
      remind: "Text renewal reminder",
      remindBody: (first: string, plan: string, shopName: string, date: string) => `Hi ${first}! Your ${plan} membership with ${shopName} renews on ${date}. Questions? Just reply here.` },
    es: { title: "Membresías", proTitle: "Las membresías son de Pro",
      proBody: "Planes que tus clientes pagan cada mes o año, con beneficios y visitas incluidas. ¿Quieres probar Pro?",
      proBtn: "Preguntar por Pro", plans: "Planes", addPlan: "Agregar plan", planName: "Club Prioridad", pricePh: "Precio $/mes",
      perksPh: "Beneficios (prioridad al agendar, 10% de descuento...)", visitsPh: "Visitas incluidas (2 afinaciones al año...)",
      members: "Miembros", noMembers: "Todavía no hay miembros.", addMember: "Agregar miembro", plan: "Plan", renews: "renueva", mo: "/mes",
      remind: "Mandar recordatorio de renovación",
      remindBody: (first: string, plan: string, shopName: string, date: string) => `¡Hola ${first}! Tu membresía ${plan} con ${shopName} se renueva el ${date}. ¿Preguntas? Respóndenos por aquí.` },
  });
  const supabase = await createClient();
  const [{ data: plans }, { data: members }, customers] = await Promise.all([
    supabase.from("membership_plans").select("*").order("name"),
    supabase.from("memberships").select("*, customers(name, phone), membership_plans(name, price)").order("renews_on"),
    supabase.from("customers").select("id, name").order("name"),
  ]);
  if (shop.tier !== "pro") {
    return (
      <>
        <PageHead title={T.title} />
        <div className="card max-w-xl">
          <h2 className="mb-2">{T.proTitle}</h2>
          <p className="mb-3">{T.proBody}</p>
          <a className="btn-main" href={mailto("Switch to Topknot Pro: " + shop.name)}>{T.proBtn}</a>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHead title={T.title} />
      <div className="mb-5 grid gap-5 lg:grid-cols-2">
        <section className="card">
          <h2 className="mb-3">{T.plans}</h2>
          {(plans?.length ?? 0) > 0 && (
            <ul className="mb-3">
              {plans!.map((p) => (
                <li key={p.id} className="table-row"><b>{p.name}</b><span>{money(p.price)}{T.mo}{p.perks ? <span className="muted"> · {p.perks}</span> : null}</span></li>
              ))}
            </ul>
          )}
          {canEdit && (
          <ActionForm action={saveMembershipPlan} submit={T.addPlan} workingLabel={C.working} submitClass="btn-ghost" resetOnOk>
            <div className="grid gap-2 sm:grid-cols-2">
              <input className="input" name="name" placeholder={T.planName} required />
              <input className="input" type="number" name="price" min="0" step="0.01" placeholder={T.pricePh} required />
              <input className="input sm:col-span-2" name="perks" placeholder={T.perksPh} />
              <input className="input sm:col-span-2" name="visits" placeholder={T.visitsPh} />
            </div>
          </ActionForm>
          )}
        </section>
        <section className="card">
          <h2 className="mb-3">{T.members}</h2>
          {(members?.length ?? 0) === 0 ? <Empty>{T.noMembers}</Empty> : (
            <ul className="mb-3">
              {members!.map((m) => {
                const cust = m.customers as { name: string; phone: string | null } | null;
                const plan = m.membership_plans as { name: string } | null;
                return (
                  <li key={m.id} className="table-row">
                    <span><b>{cust?.name}</b><span className="muted"> · {plan?.name}</span></span>
                    <span className="flex items-center gap-2">
                      <span className="muted">{m.renews_on ? `${T.renews} ${m.renews_on}` : ""}</span>
                      {cust?.phone && m.renews_on && (
                        <a className="btn-ghost min-h-9" href={`sms:${cust.phone}?&body=${encodeURIComponent(T.remindBody(cust.name.split(" ")[0], plan?.name ?? "", shop.short_name ?? shop.name, m.renews_on))}`}>{T.remind}</a>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
          <ActionForm action={addMember} submit={T.addMember} workingLabel={C.working} submitClass="btn-ghost" resetOnOk>
            <div className="grid gap-2 sm:grid-cols-3">
              <select className="input" name="customer_id" required defaultValue="">
                <option value="" disabled>{C.customer}</option>
                {customers.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <select className="input" name="plan_id" required defaultValue="">
                <option value="" disabled>{T.plan}</option>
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
