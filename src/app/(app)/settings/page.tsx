import { requireShop, packHas } from "@/lib/context";
import { createClient } from "@/lib/supabase/server";
import { Logo, PageHead } from "@/components/ui";
import { ActionForm } from "@/components/action-form";
import { removeLogo, saveShopSettings, sendFeedback, setCardPay, toggleFeature, uploadLogo } from "@/lib/actions/shop";
import { addJobType, addTechnician } from "@/lib/actions/work";
import { FEATURE_LABEL } from "@/lib/labels";
import type { Feature } from "@/lib/context";

export const metadata = { title: "Settings" };

export default async function Settings() {
  const { shop, canEdit, isOwner } = await requireShop();
  const supabase = await createClient();
  const [techs, jobTypes, settings] = await Promise.all([
    supabase.from("technicians").select("id, name, trade, active").order("name"),
    supabase.from("job_types").select("id, name").order("name"),
    supabase.from("app_settings").select("stripe_on").single(),
  ]);

  // Which feature rows this trade gets (Routes, Records, Booking, Seasons only where they apply)
  const features = (Object.keys(FEATURE_LABEL) as Feature[]).filter((f) => {
    if (f === "routes") return packHas(shop.pack, "routes");
    if (f === "records") return packHas(shop.pack, "records");
    if (f === "booking") return packHas(shop.pack, "booking");
    if (f === "seasons") return packHas(shop.pack, "seasons");
    return true;
  });

  return (
    <>
      <PageHead title="Settings" eyebrow={shop.name} />
      {!canEdit && <p className="card mb-4">Only the owner or office can change shop settings.</p>}

      <section className="card mb-5 max-w-3xl">
        <h2 className="mb-3">Your shop</h2>
        <ActionForm action={saveShopSettings} submit="Save settings">
          <div className="grid gap-3 sm:grid-cols-2">
            <label><span className="label">Shop name</span><input className="input" name="name" defaultValue={shop.name} disabled={!canEdit} /></label>
            <label><span className="label">Short name (used in texts)</span><input className="input" name="short_name" defaultValue={shop.short_name ?? ""} disabled={!canEdit} /></label>
            <label><span className="label">Sales tax rate (%)</span><input className="input" type="number" step="0.001" min="0" name="default_tax_rate" defaultValue={Number(shop.default_tax_rate ?? 0)} disabled={!canEdit} /></label>
            <label><span className="label">Invoices due in (days)</span><input className="input" type="number" min="0" name="invoice_due_days" defaultValue={shop.invoice_due_days ?? 7} disabled={!canEdit} /></label>
            <label><span className="label">Default job length (hours)</span><input className="input" type="number" step="0.25" min="0.25" name="default_job_hours" defaultValue={Number(shop.default_job_hours ?? 1)} disabled={!canEdit} /></label>
            <label><span className="label">Default start hour (0–23)</span><input className="input" type="number" min="0" max="23" name="default_start_hour" defaultValue={shop.default_start_hour ?? 8} disabled={!canEdit} /></label>
            <label className="sm:col-span-2"><span className="label">How texts go out</span>
              <select className="input" name="contact_method" defaultValue={shop.contact_method ?? "device_app"} disabled={!canEdit}>
                <option value="device_app">From my phone (opens my texting app)</option>
                <option value="internal_provider">Topknot sends them for me</option>
              </select>
            </label>
          </div>

          <h3 className="mt-3">Estimates &amp; invoices</h3>
          <p className="muted">This goes at the bottom of every estimate and invoice you text or email. Leave a box blank and it won&apos;t show. Payment options show on invoices only.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <label><span className="label">Phone customers can call or text</span><input className="input" name="customer_phone" type="tel" defaultValue={shop.customer_phone ?? ""} disabled={!canEdit} /></label>
            <label><span className="label">Email customers can reply to</span><input className="input" name="customer_email" type="email" defaultValue={shop.customer_email ?? ""} disabled={!canEdit} /></label>
            <label><span className="label">Zelle (phone or email)</span><input className="input" name="zelle" defaultValue={shop.zelle ?? ""} disabled={!canEdit} /></label>
            <label><span className="label">Cash App</span><input className="input" name="cash_app" placeholder="$yourshop" defaultValue={shop.cash_app ?? ""} disabled={!canEdit} /></label>
            <label><span className="label">Venmo</span><input className="input" name="venmo" placeholder="@yourshop" defaultValue={shop.venmo ?? ""} disabled={!canEdit} /></label>
            <label><span className="label">Other pay link (Square, PayPal, your site)</span><input className="input" name="other_pay_link" type="url" defaultValue={shop.other_pay_link ?? ""} disabled={!canEdit} /></label>
          </div>
        </ActionForm>
      </section>

      {settings.data?.stripe_on && isOwner && (
        <section className="card mb-5 max-w-3xl">
          <h2 className="mb-2">Card payments</h2>
          <form action={setCardPay} className="flex items-center gap-3">
            <input type="hidden" name="on" value={shop.online_payments_on ? "false" : "true"} />
            <span>Let customers pay invoices by card online: <b>{shop.online_payments_on ? "On" : "Off"}</b></span>
            <button className="btn-ghost min-h-9">{shop.online_payments_on ? "Turn off" : "Turn on"}</button>
          </form>
        </section>
      )}

      <section className="card mb-5 max-w-3xl">
        <h2 className="mb-1">Features you use</h2>
        <p className="muted mb-3">Turn off what you don&apos;t use. Nothing gets deleted, and the price stays the same.</p>
        <ul className="flex flex-col gap-3.5">
          {features.map((f) => {
            const on = !shop.disabled_features.includes(f);
            return (
              <li key={f} className="flex items-center justify-between gap-4">
                <span><b>{FEATURE_LABEL[f][0]}</b><span className="muted block">{FEATURE_LABEL[f][1]}</span></span>
                <form action={toggleFeature}>
                  <input type="hidden" name="feature" value={f} />
                  <button role="switch" aria-checked={on} aria-label={FEATURE_LABEL[f][0]} disabled={!canEdit}
                    className={`relative h-8 w-14 rounded-full transition ${on ? "bg-green" : "bg-switch-off"} disabled:opacity-50`}>
                    <span className={`absolute top-[3px] h-[26px] w-[26px] rounded-full bg-cream shadow transition-all ${on ? "right-[3px]" : "left-[3px]"}`} />
                  </button>
                </form>
              </li>
            );
          })}
        </ul>
        {packHas(shop.pack, "booking") && (
          <p className="muted mt-3">Your public booking link: <span className="break-all font-semibold text-green">https://app.topknottrades.com/booking?shop={shop.id}</span></p>
        )}
      </section>

      <section className="card mb-5 max-w-3xl">
        <h2 className="mb-3">Your logo</h2>
        <div className="flex flex-wrap items-center gap-4">
          <Logo size={88} src={shop.logo_path} />
          {canEdit && (
            <div className="flex flex-col gap-2">
              <ActionForm action={uploadLogo} submit="Upload logo" submitClass="btn-ghost">
                <input className="text-sm" type="file" name="logo" accept="image/png,image/jpeg,image/webp,image/svg+xml" required />
              </ActionForm>
              {shop.logo_path && <form action={removeLogo}><button className="btn-danger min-h-9">Remove logo</button></form>}
            </div>
          )}
        </div>
        <p className="muted mt-2">Shows on the pay, estimate and booking pages your customers see. Square PNG or JPG works best.</p>
      </section>

      <section className="card mb-5 max-w-3xl">
        <h2 className="mb-3">Techs</h2>
        <ul className="mb-3">
          {techs.data?.length ? techs.data.map((t) => (
            <li key={t.id} className="table-row"><span><b>{t.name}</b>{t.trade ? <span className="muted"> · {t.trade}</span> : null}</span>{!t.active && <span className="muted">Inactive</span>}</li>
          )) : <li className="muted">No techs yet. Add yourself if you run the jobs.</li>}
        </ul>
        <ActionForm action={addTechnician} submit="Add tech" submitClass="btn-ghost" resetOnOk>
          <div className="grid gap-2 sm:grid-cols-3">
            <input className="input" name="name" placeholder="Name" required />
            <input className="input" name="trade" placeholder="Trade (optional)" />
            <input className="input" name="license" placeholder="License # (optional)" />
          </div>
        </ActionForm>
      </section>

      <section className="card mb-5 max-w-3xl">
        <h2 className="mb-3">Job types</h2>
        <p className="mb-3">{jobTypes.data?.length ? jobTypes.data.map((t) => t.name).join(", ") : <span className="muted">None yet.</span>}</p>
        <ActionForm action={addJobType} submit="Add job type" submitClass="btn-ghost" resetOnOk>
          <input className="input" name="name" placeholder="Service call" required />
        </ActionForm>
      </section>

      <section className="card mb-5 max-w-3xl">
        <h2 className="mb-1">Suggest a feature or report a bug</h2>
        <p className="muted mb-3">Tell us what you need or what went wrong. We read every one.</p>
        <ActionForm action={sendFeedback} submit="Send it" resetOnOk>
          <select className="input" name="type" defaultValue="Suggest a feature">
            <option>Suggest a feature</option>
            <option>Report a bug</option>
          </select>
          <textarea className="input min-h-[120px]" name="message" placeholder="What's the idea, or what did you tap and what did you expect?" required />
        </ActionForm>
      </section>
    </>
  );
}
