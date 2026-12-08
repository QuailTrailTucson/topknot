import { BrandBand, Narrow } from "@/components/brand-band";
import { ActionForm } from "@/components/action-form";
import { createClient } from "@/lib/supabase/server";
import { chooseOption } from "@/lib/actions/public";
import { money } from "@/lib/labels";
import { chrome, pick, OPTION_ES, type Lang } from "@/lib/i18n";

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
  const lang: Lang = sp.lang === "es" ? "es" : "en";
  const C = chrome(lang);
  const T = pick(lang, {
    en: { notFound: "We couldn't find that estimate", check: "Check the link, or reach out to the shop that sent it.",
      sold: (opt: string, val: string, shop: string) => `You picked ${opt} · ${val}. ${shop} will be in touch to schedule.`,
      lost: (shop: string) => `This estimate is closed. Reach out to ${shop} with questions.`,
      pickBtn: (l: string) => `Pick ${l}`, pickConfirm: (l: string, p: string) => `Pick ${l} for ${p}?`,
      questions: "Questions?", callOrText: "Call or text", sent: "Sent with Topknot" },
    es: { notFound: "No encontramos esa cotización", check: "Revisa el link, o contacta al negocio que te la mandó.",
      sold: (opt: string, val: string, shop: string) => `Elegiste ${opt} · ${val}. ${shop} te contacta para agendar.`,
      lost: (shop: string) => `Esta cotización está cerrada. Contacta a ${shop} si tienes preguntas.`,
      pickBtn: (l: string) => `Elegir ${l}`, pickConfirm: (l: string, p: string) => `¿Elegir ${l} por ${p}?`,
      questions: "¿Preguntas?", callOrText: "Llama o manda texto al", sent: "Mandado con Topknot" },
  });
  const optLabel = (k: string, en: string) => (lang === "es" ? OPTION_ES[k] ?? en : en);
  const supabase = await createClient();
  const { data } = token ? await supabase.rpc("get_estimate_for_review", { p_token: token }) : { data: null };
  const e = data as Est | null;

  return (
    <>
      <BrandBand logo={e?.shop_logo} href={`/review_estimate?token=${token}${lang === "es" ? "&lang=es" : ""}`} lang={lang} />
      <Narrow>
        {!e ? (
          <>
            <h1 className="mb-2">{T.notFound}</h1>
            <p>{T.check}</p>
          </>
        ) : (
          <>
            <div className="eyebrow mb-1">{e.shop_name}</div>
            <h1 className="mb-4">{e.name}</h1>
            {e.status === "sold" && <p className="mb-4 rounded-lg bg-green-tint p-3 font-semibold text-green">{T.sold(optLabel(e.sold_option ?? "", e.sold_option ?? ""), money(e.sold_value), e.shop_name)}</p>}
            {e.status === "lost" && <p className="mb-4 rounded-lg bg-adobe-tint p-3 font-semibold text-adobe">{T.lost(e.shop_name)}</p>}
            <div className="flex flex-col gap-3">
              {OPTS.map(([k, enLabel]) => {
                const price = e[`${k}_price` as const];
                if (price === null) return null;
                const picked = e.sold_option === k;
                const label = optLabel(k, enLabel);
                return (
                  <div key={k} className={`card ${picked ? "border-2 border-green bg-green-tint" : ""}`}>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-display text-xl font-semibold text-green">{label}</span>
                      <span className="font-display text-2xl font-semibold">{money(price)}</span>
                    </div>
                    {e[`${k}_description` as const] && <p className="mt-1">{e[`${k}_description` as const]}</p>}
                    {e.status === "open" && (
                      <div className="mt-3">
                        <ActionForm action={chooseOption} submit={T.pickBtn(label)} workingLabel={C.working} submitClass="btn-main w-full" confirm={T.pickConfirm(label, money(price))}>
                          <input type="hidden" name="token" value={token} />
                          <input type="hidden" name="option" value={k} />
                          <input type="hidden" name="lang" value={lang} />
                        </ActionForm>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            {(e.customer_phone || e.customer_email) && (
              <p className="mt-5">
                {T.questions}{" "}
                {e.customer_phone && <a className="link" href={`tel:${e.customer_phone}`}>{T.callOrText} {e.customer_phone}</a>}
                {e.customer_phone && e.customer_email && " · "}
                {e.customer_email && <a className="link" href={`mailto:${e.customer_email}`}>{e.customer_email}</a>}
              </p>
            )}
          </>
        )}
        <p className="muted mt-8 text-center text-xs">{T.sent}</p>
      </Narrow>
    </>
  );
}
