import { redirect } from "next/navigation";
import { BrandBand, Narrow } from "@/components/brand-band";
import { ActionForm } from "@/components/action-form";
import { finishPlan } from "@/lib/actions/shop";
import { getContext } from "@/lib/context";
import { createClient } from "@/lib/supabase/server";
import { day, money } from "@/lib/labels";

export const metadata = { title: "Pick your plan" };

export default async function PlanPage() {
  const ctx = await getContext();
  if (!ctx) redirect("/login");
  if (ctx.shop.billing_set_up || !ctx.isOwner || ctx.shop.is_demo) redirect("/dashboard");
  const supabase = await createClient();
  const { data: s } = await supabase.from("app_settings").select("lite_price, pro_price").single();

  return (
    <>
      <BrandBand />
      <Narrow>
        <div className="eyebrow mb-1">Last step before your shop opens</div>
        <h1 className="mb-2">Pick your plan</h1>
        <p className="mb-5">
          Your first 14 days are free, no card. Your first invoice comes through QuickBooks on {day(ctx.shop.trial_ends_at, ctx.shop.time_zone)}.
        </p>
        <ActionForm action={finishPlan} submit="Start my 14 free days →">
          <fieldset className="grid gap-3">
            {[
              { v: "lite", name: "Lite", price: s?.lite_price, users: 2, note: "Good for an owner-operator and a helper." },
              { v: "pro", name: "Pro", price: s?.pro_price, users: 10, note: "Good for crews, dispatch and an office." },
            ].map((p) => (
              <label key={p.v} className="card flex cursor-pointer items-start gap-3 has-[:checked]:border-2 has-[:checked]:border-green has-[:checked]:bg-green-tint">
                <input type="radio" name="plan" value={p.v} defaultChecked={p.v === "lite"} className="mt-1.5 h-5 w-5 accent-green" />
                <span>
                  <span className="font-display text-xl font-semibold text-green">{p.name}</span>
                  <span className="block font-semibold">{money(p.price)}/mo with {p.users} users included</span>
                  <span className="muted">{p.note}</span>
                </span>
              </label>
            ))}
          </fieldset>
          <p className="muted">Extra users are $15/mo each on either plan. The first 25 founding shops pay $20 (Lite) or $75 (Pro), locked in.</p>
          <label>
            <span className="label">Send invoices to</span>
            <input className="input" type="email" name="email" defaultValue={ctx.shop.billing_email ?? ctx.email} required />
          </label>
          <label className="flex items-start gap-3">
            <input type="checkbox" name="agree" required className="mt-1 h-5 w-5 accent-green" />
            <span>I understand Topknot bills me monthly by QuickBooks invoice after my 14 free days, and my shop pauses if the first invoice isn&apos;t paid within 3 days.</span>
          </label>
        </ActionForm>
      </Narrow>
    </>
  );
}
