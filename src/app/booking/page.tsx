import { BrandBand, Narrow } from "@/components/brand-band";
import { ActionForm } from "@/components/action-form";
import { createClient } from "@/lib/supabase/server";
import { submitBooking } from "@/lib/actions/public";
import { chrome, pick, type Lang } from "@/lib/i18n";

export const metadata = { title: "Book a visit", robots: { index: false } };

// Public booking page: /booking?shop=<shop id>. House cleaning and Pressure washing only.
export default async function Booking({ searchParams }: PageProps<"/booking">) {
  const sp = await searchParams;
  const shopId = typeof sp.shop === "string" ? sp.shop : "";
  const lang: Lang = sp.lang === "es" ? "es" : "en";
  const C = chrome(lang);
  const T = pick(lang, {
    en: { notFound: "We couldn't find that booking page", check: "Check the link, or reach out to the shop directly.",
      noBooking: "Online booking isn't available", reachOut: (n: string) => `Reach out to ${n} directly to book a visit.`,
      h1: "Book a visit", sub: "Tell us where and when, and we'll confirm it with you.", book: "Book it",
      name: "Your name", phone: "Phone", email: "Email (optional)", address: "Service address",
      details: "What do you need done?", when: "When works for you?", powered: "Powered by Topknot" },
    es: { notFound: "No encontramos esa página de citas", check: "Revisa el link, o contacta al negocio directamente.",
      noBooking: "Las citas en línea no están disponibles", reachOut: (n: string) => `Contacta a ${n} directamente para agendar una visita.`,
      h1: "Agenda una visita", sub: "Dinos dónde y cuándo, y te lo confirmamos.", book: "Agendar",
      name: "Tu nombre", phone: "Teléfono", email: "Correo (opcional)", address: "Dirección del servicio",
      details: "¿Qué necesitas que hagamos?", when: "¿Cuándo te queda bien?", powered: "Con tecnología de Topknot" },
  });
  const supabase = await createClient();
  const { data } = shopId ? await supabase.rpc("get_booking_shop", { p_shop: shopId }) : { data: null };
  const shop = data as { name: string; pack: string; logo: string | null; available: boolean } | null;

  return (
    <>
      <BrandBand logo={shop?.logo} href={`/booking?shop=${shopId}${lang === "es" ? "&lang=es" : ""}`} lang={lang} />
      <Narrow>
        {!shop ? (
          <>
            <h1 className="mb-2">{T.notFound}</h1>
            <p>{T.check}</p>
          </>
        ) : !shop.available ? (
          <>
            <div className="eyebrow mb-1">{shop.name}</div>
            <h1 className="mb-2">{T.noBooking}</h1>
            <p>{T.reachOut(shop.name)}</p>
          </>
        ) : (
          <>
            <div className="eyebrow mb-1">{shop.name}</div>
            <h1 className="mb-1">{T.h1}</h1>
            <p className="muted mb-4">{T.sub}</p>
            <div className="card">
              <ActionForm action={submitBooking} submit={T.book} workingLabel={C.working} resetOnOk>
                <input type="hidden" name="shop" value={shopId} />
                <input type="hidden" name="lang" value={lang} />
                <label><span className="label">{T.name}</span><input className="input" name="name" autoComplete="name" required /></label>
                <label><span className="label">{T.phone}</span><input className="input" name="phone" type="tel" autoComplete="tel" required /></label>
                <label><span className="label">{T.email}</span><input className="input" name="email" type="email" autoComplete="email" /></label>
                <label><span className="label">{T.address}</span><input className="input" name="address" autoComplete="street-address" required /></label>
                <label><span className="label">{T.details}</span><textarea className="input" name="details" required /></label>
                <label><span className="label">{T.when}</span><input className="input" type="datetime-local" name="start_at" required /></label>
              </ActionForm>
            </div>
          </>
        )}
        <p className="muted mt-8 text-center text-xs">{T.powered}</p>
      </Narrow>
    </>
  );
}
