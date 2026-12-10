import { BrandBand, Narrow } from "@/components/brand-band";
import { ActionForm } from "@/components/action-form";
import { openDemo } from "@/lib/actions/public";
import { PACK_LABEL } from "@/lib/labels";
import { chrome, pick, PACK_ES, type Lang } from "@/lib/i18n";

export const metadata = { title: "Try the demo" };

export default async function Demo({ searchParams }: PageProps<"/demo">) {
  const sp = await searchParams;
  const lang: Lang = sp.lang === "es" ? "es" : "en";
  const C = chrome(lang);
  const T = pick(lang, {
    en: { eyebrow: "No sign-up, no card",
      email: "Your email", emailHelp: "So I can ask what you thought. One email from me, Richard, no spam, no list.", h1: "Poke around a demo shop",
      body: "Pick your trade and we'll open a sample shop full of customers, jobs and invoices. Click anything — texts and emails don't go out, and the whole thing deletes itself in 24 hours.",
      open: "Open the demo shop →", trade: "Your trade", pickTrade: "Pick your trade",
      ready: "Ready for the real thing?", create: "Create your shop", free: "— 7 days free, no card." },
    es: { eyebrow: "Sin registro, sin tarjeta",
      email: "Tu correo", emailHelp: "Para preguntarte qué te pareció. Un solo correo de mí, Richard. Nada de spam ni listas.", h1: "Échale un ojo a un negocio de demo",
      body: "Elige tu oficio y abrimos un negocio de muestra lleno de clientes, trabajos y facturas. Toca lo que quieras — no se mandan mensajes ni correos, y todo se borra solo en 24 horas.",
      open: "Abrir el negocio de demo →", trade: "Tu oficio", pickTrade: "Elige tu oficio",
      ready: "¿Listo para el de verdad?", create: "Crea tu negocio", free: "— 7 días gratis, sin tarjeta." },
  });
  const q = lang === "es" ? "?lang=es" : "";

  return (
    <>
      <BrandBand lang={lang} />
      <Narrow>
        <div className="eyebrow mb-1">{T.eyebrow}</div>
        <h1 className="mb-2">{T.h1}</h1>
        <p className="mb-4">{T.body}</p>
        <div className="card">
          <ActionForm action={openDemo} submit={T.open} workingLabel={C.working}>
            <input type="hidden" name="lang" value={lang} />
            <label>
              <span className="label">{T.trade}</span>
              <select className="input" name="pack" required defaultValue="">
                <option value="" disabled>{T.pickTrade}</option>
                {Object.entries(PACK_LABEL).map(([k, v]) => <option key={k} value={k}>{lang === "es" ? PACK_ES[k] ?? v : v}</option>)}
              </select>
            </label>
            <label>
              <span className="label">{T.email}</span>
              <input className="input" type="email" name="email" required autoComplete="email" inputMode="email" maxLength={254} />
              <span className="muted mt-1 block text-sm">{T.emailHelp}</span>
            </label>
          </ActionForm>
        </div>
        <p className="muted mt-4">{T.ready} <a className="link" href={`/signup${q}`}>{T.create}</a> {T.free}</p>
      </Narrow>
    </>
  );
}
