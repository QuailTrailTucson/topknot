import { requireShop } from "@/lib/context";
import { createClient } from "@/lib/supabase/server";
import { PageHead } from "@/components/ui";
import { ActionForm } from "@/components/action-form";
import { addTeammate, cancelShop, changeMyPassword, changePack, removeTeammate, undoCancel } from "@/lib/actions/shop";
import { ACCESS_LABEL, CANCEL_REASON_LABEL, day, money, PACK_LABEL } from "@/lib/labels";
import { EXPORTS } from "@/lib/exports";

export const metadata = { title: "Account" };

export default async function Account() {
  const { shop, isOwner, userId, canEdit } = await requireShop();
  const supabase = await createClient();
  const [team, settings] = await Promise.all([
    supabase.from("profiles").select("id, name, role, removed").eq("shop_id", shop.id).order("name"),
    supabase.from("app_settings").select("lite_price, pro_price").single(),
  ]);
  const active = (team.data ?? []).filter((p) => !p.removed);
  const listPrice = shop.plan_price ?? (shop.tier === "pro" ? settings.data?.pro_price : settings.data?.lite_price);

  return (
    <>
      <PageHead title="Account" eyebrow={shop.name} />

      <section className="card mb-5 max-w-3xl">
        <h2 className="mb-2">Plan &amp; billing</h2>
        <p><b>{shop.tier === "pro" ? "Pro" : "Lite"}</b> · {money(listPrice)}/mo · {ACCESS_LABEL[shop.access_status]}</p>
        {shop.access_status === "trial" && shop.trial_ends_at && <p className="muted">Free until {day(shop.trial_ends_at, shop.time_zone)}. Your first invoice comes from QuickBooks that day.</p>}
        <p className="mt-2">Lite includes 2 users. Pro includes 10. Each extra user is $15 a month, on either plan. Your shop has <b>{active.length}</b> active {active.length === 1 ? "user" : "users"} right now.</p>
        <p className="muted mt-2">Want to switch plans? <a className="link" href={`mailto:quailtrailtucson@gmail.com?subject=${encodeURIComponent("Switch Topknot plan: " + shop.name)}`}>Email us</a> and we&apos;ll change it the same day.</p>
      </section>

      <section className="card mb-5 max-w-3xl">
        <h2 className="mb-2">Your team</h2>
        <ul>
          {active.map((p) => (
            <li key={p.id} className="table-row">
              <span><b>{p.name}</b> <span className="muted">· {p.role}{p.id === shop.owner_id ? " · owner" : ""}</span></span>
              {isOwner && p.id !== userId && p.id !== shop.owner_id && (
                <form action={removeTeammate}><input type="hidden" name="user" value={p.id} /><button className="btn-danger min-h-9">Remove</button></form>
              )}
            </li>
          ))}
        </ul>
        {canEdit && !shop.is_demo && (
          <details className="mt-3">
            <summary className="cursor-pointer font-semibold text-green">+ Add a teammate</summary>
            <p className="muted my-2">No email goes out. You get their login and a one-time password to text or tell them.</p>
            <ActionForm action={addTeammate} submit="Add teammate" submitClass="btn-ghost" resetOnOk>
              <div className="grid gap-2 sm:grid-cols-3">
                <input className="input" name="name" placeholder="Name" required />
                <input className="input" name="email" type="email" placeholder="Their email (their login)" required />
                <select className="input" name="role" defaultValue="tech">
                  <option value="tech">Tech</option>
                  <option value="office">Office</option>
                </select>
              </div>
            </ActionForm>
          </details>
        )}
      </section>

      <section className="card mb-5 max-w-3xl">
        <h2 className="mb-2">Change my password</h2>
        <ActionForm action={changeMyPassword} submit="Change password" submitClass="btn-ghost" resetOnOk>
          <input className="input max-w-sm" type="password" name="password" minLength={8} placeholder="New password (8+ characters)" autoComplete="new-password" required />
        </ActionForm>
      </section>

      <section className="card mb-5 max-w-3xl">
        <h2 className="mb-1">Download your data</h2>
        <p className="muted mb-3">Free, any time. One spreadsheet (CSV) per type, with every record your shop has.</p>
        <div className="flex flex-wrap gap-2">
          {Object.entries(EXPORTS).map(([key, e]) => (
            <a key={key} className="btn-ghost min-h-9" href={`/export/${key}`} download>{e.label}</a>
          ))}
        </div>
      </section>

      {isOwner && (
        <section className="card mb-5 max-w-3xl">
          <h2 className="mb-1">Your trade</h2>
          <p className="muted mb-3">Changes which screens and visit fields you see. Old records stay.</p>
          <ActionForm action={changePack} submit="Change trade" submitClass="btn-ghost" confirm="Change your shop's trade?">
            <select className="input" name="pack" defaultValue={shop.pack}>
              {Object.entries(PACK_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </ActionForm>
        </section>
      )}

      {isOwner && (
        <section className="card max-w-3xl border-adobe/40">
          <h2 className="mb-1">Flying the coop</h2>
          {shop.access_status === "canceled" && shop.ends_at ? (
            <>
              <p className="mb-3">Cancelled. Your shop stays open until <b>{day(shop.ends_at, shop.time_zone)}</b>. Download your data before then. We keep it 90 days after that, then delete it.</p>
              <form action={undoCancel}><button className="btn-go">Undo, stay with Topknot</button></form>
            </>
          ) : (
            <details>
              <summary className="cursor-pointer font-semibold text-adobe">Cancel my shop</summary>
              <p className="my-3">Month to month, so no fees. Your shop stays open until your next bill date. Download your data first.</p>
              <ActionForm action={cancelShop} submit="Confirm cancel" submitClass="btn-danger" confirm="Cancel your Topknot shop?">
                <label><span className="label">Why are you leaving?</span>
                  <select className="input" name="reason" defaultValue="" required>
                    <option value="" disabled>Pick one</option>
                    {Object.entries(CANCEL_REASON_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </label>
                <label><span className="label">Switching to something else? (optional)</span><input className="input" name="switching_to" /></label>
                <label><span className="label">What would have kept you? (optional)</span><input className="input" name="retention" /></label>
                <label><span className="label">Anything else? (optional)</span><textarea className="input" name="comments" /></label>
              </ActionForm>
            </details>
          )}
        </section>
      )}
    </>
  );
}
