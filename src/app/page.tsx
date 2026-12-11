import Link from "next/link";
import { redirect } from "next/navigation";
import { BrandBand } from "@/components/brand-band";
import { createClient } from "@/lib/supabase/server";
import { pick, type Lang } from "@/lib/i18n";

export default async function Welcome({ searchParams }: PageProps<"/">) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (data?.claims) redirect("/dashboard");
  const sp = await searchParams;
  // Lite/Pro prices come from Admin settings so this line never drifts from the plan page
  const { data: settings } = await supabase.from("app_settings").select("lite_price, pro_price").single();
  const lite = `$${Number(settings?.lite_price ?? 45)}`;
  const pro = `$${Number(settings?.pro_price ?? 150)}`;
  const lang: Lang = sp.lang === "es" ? "es" : "en";
  const T = pick(lang, {
    en: { eyebrow: "For trades and home-service shops", h1: "Run your shop from your phone.",
      sub: "Jobs, customers, estimates and invoices in one simple app. Built for pest, pool, lawn, cleaning, HVAC and more.",
      pills: ["Month to month", "Cancel anytime", "Your data is yours"],
      create: "Create your shop", enter: "Enter your shop", demo: "Just looking? Try the demo →",
      pricing: `Every price, right here: Lite ${lite}/mo with 2 users. Pro ${pro}/mo with 10 users. Extra users $15/mo each. First 25 founding shops pay $20 or $75, locked in. 7 days free, no card. Month to month.` },
    es: { eyebrow: "Para oficios y servicios a domicilio", h1: "Maneja tu negocio desde tu teléfono.",
      sub: "Trabajos, clientes, cotizaciones y facturas en una sola app simple. Hecha para plagas, albercas, jardinería, limpieza, clima y más.",
      pills: ["Mes a mes", "Cancela cuando quieras", "Tus datos son tuyos"],
      create: "Crea tu negocio", enter: "Entra a tu negocio", demo: "¿Solo mirando? Prueba el demo →",
      pricing: `Todos los precios, aquí mismo: Lite ${lite}/mes con 2 usuarios. Pro ${pro}/mes con 10 usuarios. Usuarios extra $15/mes cada uno. Los primeros 25 negocios fundadores pagan $20 o $75, precio fijo. 7 días gratis, sin tarjeta. Mes a mes.` },
  });
  const q = lang === "es" ? "?lang=es" : "";

  return (
    <>
      <BrandBand lang={lang} />
      <main className="mx-auto max-w-3xl px-4 py-10">
        <div className="eyebrow mb-2">{T.eyebrow}</div>
        <h1 className="mb-3 text-4xl">{T.h1}</h1>
        <p className="mb-6 max-w-xl text-lg">{T.sub}</p>
        <div className="mb-6 flex flex-wrap gap-2 text-sm font-semibold">
          {T.pills.map((p) => (
            <span key={p} className="rounded-full bg-green-tint px-3 py-1 text-green">{p}</span>
          ))}
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link href={`/signup${q}`} className="btn-main sm:w-auto">{T.create}</Link>
          <Link href={`/login${q}`} className="btn-ghost sm:w-auto">{T.enter}</Link>
        </div>
        <p className="mt-4"><Link className="link" href={`/demo${q}`}>{T.demo}</Link></p>
        <p className="muted mt-8 max-w-xl">{T.pricing}</p>
        <div className="mt-10 flex justify-center">
          <a href="https://peerpush.com/p/topknot" target="_blank" rel="noopener">
            {/* eslint-disable-next-line @next/next/no-img-element -- external badge, served as-is */}
            <img src="https://peerpush.com/p/topknot/badge.png" alt="Topknot on PeerPush"
              width={230} height={65} loading="lazy" style={{ width: 230, height: "auto" }} />
          </a>
        </div>
      </main>
    </>
  );
}
