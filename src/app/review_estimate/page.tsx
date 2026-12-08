import { BrandBand, Narrow } from "@/components/brand-band";
import { ActionForm } from "@/components/action-form";
import { createClient } from "@/lib/supabase/server";
import { chooseOption } from "@/lib/actions/public";
import { money } from "@/lib/labels";

export const metadata = { title: "Your options", robots: { index: false } };

type Est = {
  name: string; status: string; sold_option: string | null; sold_value: number | null; shop_name: string; shop_logo: string | null;
  customer_phone: string | null; customer_email: string | null;
  good_description: string | null; good_price: number | null; better_description: string | null; better_price: number | null;
  best_description: string | null; best_price: number | null;
};

const OPTS = [["good", "Good"], ["better", "Better"], ["best", "Best"]] as const;

export default async function ReviewEstimate({ searchParams }: PageProps<"/review_estimate">) {
  const sp = await searchParams;
  const token = typeof sp.token === "string" ? sp.token : "";
  const supabase = await createClient();
  const { data } = token ? await supabase.rpc("get_estimate_for_review", { p_token: token }) : { data: null };
  const e = data as Est | null;

  return (
    <>
      <BrandBand logo={e?.shop_logo} href={`/review_estimate?token=${token}`} />
      <Narrow>
        {!e ? (
          <>
            <h1 className="mb-2">We couldn&apos;t find that estimate</h1>
            <p>Check the link, or reach out to the shop that sent it.</p>
          </>
        ) : (
          <>
            <div className="eyebrow mb-1">{e.shop_name}</div>
            <h1 className="mb-4">{e.name}</h1>
            {e.status === "sold" && <p className="mb-4 rounded-lg bg-green-tint p-3 font-semibold text-green">You picked {e.sold_option} · {money(e.sold_value)}. {e.shop_name} will be in touch to schedule.</p>}
            {e.status === "lost" && <p className="mb-4 rounded-lg bg-adobe-tint p-3 font-semibold text-adobe">This estimate is closed. Reach out to {e.shop_name} with questions.</p>}
            <div className="flex flex-col gap-3">
              {OPTS.map(([k, label]) => {
                const price = e[`${k}_price` as const];
                if (price === null) return null;
                const picked = e.sold_option === k;
                return (
                  <div key={k} className={`card ${picked ? "border-2 border-green bg-green-tint" : ""}`}>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-display text-xl font-semibold text-green">{label}</span>
                      <span className="font-display text-2xl font-semibold">{money(price)}</span>
                    </div>
                    {e[`${k}_description` as const] && <p className="mt-1">{e[`${k}_description` as const]}</p>}
                    {e.status === "open" && (
                      <div className="mt-3">
                        <ActionForm action={chooseOption} submit={`Pick ${label}`} submitClass="btn-main w-full" confirm={`Pick ${label} for ${money(price)}?`}>
                          <input type="hidden" name="token" value={token} />
                          <input type="hidden" name="option" value={k} />
                        </ActionForm>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            {(e.customer_phone || e.customer_email) && (
              <p className="mt-5">
                Questions?{" "}
                {e.customer_phone && <a className="link" href={`tel:${e.customer_phone}`}>Call or text {e.customer_phone}</a>}
                {e.customer_phone && e.customer_email && " · "}
                {e.customer_email && <a className="link" href={`mailto:${e.customer_email}`}>{e.customer_email}</a>}
              </p>
            )}
          </>
        )}
        <p className="muted mt-8 text-center text-xs">Sent with Topknot</p>
      </Narrow>
    </>
  );
}
