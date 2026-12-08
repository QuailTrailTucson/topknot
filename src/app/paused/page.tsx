import { redirect } from "next/navigation";
import { BrandBand, Narrow } from "@/components/brand-band";
import { getContext } from "@/lib/context";
import { logOut } from "@/lib/actions/auth";
import { chrome, pick } from "@/lib/i18n";

export const metadata = { title: "Shop on hold" };

export default async function Paused() {
  const ctx = await getContext();
  if (!ctx) redirect("/login");
  const s = ctx.shop;
  if (s.access_status !== "ended" && s.access_status !== "suspended") redirect("/dashboard");
  const lang = ctx.profile.language;
  const C = chrome(lang);
  const T = pick(lang, {
    en: { closed: "Your shop has closed", paused: "Your shop is paused",
      unpaid: "Your shop is paused because your first Topknot invoice hasn't been paid yet. Nothing has been deleted. Pay the invoice from the QuickBooks email we sent, or reach out, and we'll turn your shop back on the same day.",
      ended: "Your Topknot access has ended. We keep your records for 90 days after your end date. Email us any time in that window for a copy.",
      hold: "Your shop is on hold. Nothing has been deleted. Reach out and we'll sort it out.",
      email: "Email Topknot", copy: "Ask for a copy of my records" },
    es: { closed: "Tu negocio cerró", paused: "Tu negocio está en pausa",
      unpaid: "Tu negocio está en pausa porque tu primera factura de Topknot no se ha pagado. No se ha borrado nada. Paga la factura del correo de QuickBooks que te mandamos, o escríbenos, y lo reactivamos el mismo día.",
      ended: "Tu acceso a Topknot terminó. Guardamos tus registros 90 días después de tu fecha de cierre. Escríbenos en ese tiempo y te mandamos una copia.",
      hold: "Tu negocio está en pausa. No se ha borrado nada. Escríbenos y lo arreglamos.",
      email: "Escribir a Topknot", copy: "Pedir una copia de mis registros" },
  });
  const unpaid = s.suspended_reason === "Unpaid Topknot invoice";

  return (
    <>
      <BrandBand lang={lang} signedIn />
      <Narrow>
        <h1 className="mb-3">{s.access_status === "ended" ? T.closed : T.paused}</h1>
        <p className="mb-4">
          {unpaid ? T.unpaid : s.access_status === "ended" ? T.ended : T.hold}
        </p>
        <div className="flex flex-col gap-3">
          <a className="btn-main" href={`mailto:quailtrailtucson@gmail.com?subject=${encodeURIComponent("Topknot: " + s.name)}`}>{T.email}</a>
          <a className="btn-ghost" href={`mailto:quailtrailtucson@gmail.com?subject=${encodeURIComponent("Copy of my records: " + s.name)}`}>{T.copy}</a>
          <form action={logOut}><button className="btn-danger w-full">{C.logOut}</button></form>
        </div>
      </Narrow>
    </>
  );
}
