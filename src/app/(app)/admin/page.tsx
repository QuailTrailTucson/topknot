import Link from "next/link";
import { redirect } from "next/navigation";
import { requireShop } from "@/lib/context";
import { createClient } from "@/lib/supabase/server";
import { PageHead } from "@/components/ui";
import { ActionForm } from "@/components/action-form";
import { adminSetStatus, adminSetTier, adminSaveSettings, adminMarkFeedbackAsked } from "@/lib/actions/admin";
import { ACCESS_LABEL, day, money, PACK_LABEL } from "@/lib/labels";

export const metadata = { title: "Admin" };

export default async function Admin() {
  const { profile } = await requireShop();
  if (!profile.is_admin) redirect("/dashboard");
  const supabase = await createClient();
  const [{ data: shops }, { data: s }, { data: leads }] = await Promise.all([
    supabase.rpc("admin_shops"),
    supabase.from("app_settings").select("*").single(),
    supabase.from("demo_leads").select("*").order("created_at", { ascending: false }).limit(500),
  ]);
  const waiting = (leads ?? []).filter((l) => !l.feedback_asked_at).length;
  const askLink = (email: string, pack: string, es: boolean) => {
    const trade = PACK_LABEL[pack] ?? "your trade";
    const subject = es ? "¿Qué te pareció el demo de Topknot?" : "What did you think of the Topknot demo?";
    const body = es
      ? `Hola,\n\nSoy Richard, el que hizo Topknot. Vi que probaste el demo (${trade}). ¿Qué te gustó, qué te confundió y qué le falta para que lo usaras en tu negocio?\n\nCon dos o tres líneas me ayudas mucho.\n\nGracias,\nRichard`
      : `Hey,\n\nRichard here, I built Topknot. Saw you tried the ${trade} demo. What did you like, what confused you, and what would it need before you'd run your shop on it?\n\nEven two or three lines helps a ton.\n\nThanks,\nRichard`;
    return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  return (
    <>
      <PageHead title="Admin" eyebrow="Quail Trail only">
        <Link className="btn-main" href="/admin/users">Users &amp; messages →</Link>
      </PageHead>

      <section className="card mb-5 max-w-3xl">
        <h2 className="mb-3">Billing setup &amp; switches</h2>
        <ActionForm action={adminSaveSettings} submit="Save">
          <div className="grid gap-3 sm:grid-cols-2">
            <label><span className="label">Lite price ($/mo)</span><input className="input" type="number" step="0.01" name="lite_price" defaultValue={Number(s?.lite_price ?? 45)} /></label>
            <label><span className="label">Pro price ($/mo)</span><input className="input" type="number" step="0.01" name="pro_price" defaultValue={Number(s?.pro_price ?? 150)} /></label>
            <label className="flex items-center gap-2"><input type="checkbox" name="stripe_on" defaultChecked={s?.stripe_on} className="h-5 w-5 accent-green" /> Card payments (Stripe) on</label>
            <label className="flex items-center gap-2"><input type="checkbox" name="quickbooks_on" defaultChecked={s?.quickbooks_on} className="h-5 w-5 accent-green" /> QuickBooks sync on</label>
          </div>
          <p className="muted">Leave Stripe and QuickBooks off until each shop can connect its own account.</p>
        </ActionForm>
      </section>

      <section className="card mb-5">
        <h2 className="mb-1">Demo emails</h2>
        <p className="muted mb-3">{(leads ?? []).length} total · {waiting} not asked for feedback yet. Kept after the demo shop deletes itself.</p>
        {(leads ?? []).length === 0 ? <p className="muted">Nobody yet.</p> : (
          <ul>
            {(leads ?? []).map((l) => (
              <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-sand-dark py-2 last:border-b-0">
                <div>
                  <b>{l.email}</b>
                  <div className="muted">
                    {PACK_LABEL[l.pack]}{l.language === "es" ? " · Spanish" : ""} · {day(l.created_at)}
                    {l.feedback_asked_at ? ` · asked ${day(l.feedback_asked_at)}` : ""}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <a className="btn-ghost min-h-9" href={askLink(l.email, l.pack, l.language === "es")}>Ask for feedback</a>
                  <ActionForm action={adminMarkFeedbackAsked} submit={l.feedback_asked_at ? "Undo asked" : "Mark asked"} submitClass="btn-ghost min-h-9">
                    <input type="hidden" name="lead" value={l.id} />
                    <input type="hidden" name="asked" value={l.feedback_asked_at ? "no" : "yes"} />
                  </ActionForm>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card">
        <h2 className="mb-3">Shops</h2>
        <ul>
          {(shops ?? []).map((sh) => (
            <li key={sh.id} className="border-b border-sand-dark py-3 last:border-b-0">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <b>{sh.name}</b>{sh.is_demo && <span className="ml-2 rounded bg-gold px-1.5 text-xs font-bold text-navy">DEMO</span>}
                  <div className="muted">
                    {PACK_LABEL[sh.pack]} · {sh.tier === "pro" ? "Pro" : "Lite"} {sh.plan_price ? money(sh.plan_price) : ""} · {ACCESS_LABEL[sh.access_status]} · {sh.active_users} users
                  </div>
                  <div className="muted">
                    {sh.billing_email ?? "no billing email"}
                    {sh.trial_ends_at ? ` · trial ends ${day(sh.trial_ends_at)}` : ""}
                    {sh.ends_at ? ` · ends ${day(sh.ends_at)}` : ""}
                  </div>
                  <div className="text-xs text-ink/70">Shop ID {sh.id}</div>
                </div>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                <ActionForm action={adminSetStatus} submit="Set status" submitClass="btn-ghost min-h-9" className="sm:flex-row sm:items-center">
                  <input type="hidden" name="shop" value={sh.id} />
                  <select className="input min-h-9 py-1" name="status" defaultValue={sh.access_status}>
                    {Object.entries(ACCESS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </ActionForm>
                <ActionForm action={adminSetTier} submit={sh.tier === "pro" ? "Switch to Lite" : "Switch to Pro"} submitClass="btn-ghost min-h-9">
                  <input type="hidden" name="shop" value={sh.id} />
                  <input type="hidden" name="tier" value={sh.tier === "pro" ? "lite" : "pro"} />
                </ActionForm>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
