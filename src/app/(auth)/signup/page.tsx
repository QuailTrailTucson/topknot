import Link from "next/link";
import { BrandBand, Narrow } from "@/components/brand-band";
import { ActionForm } from "@/components/action-form";
import { signUp } from "@/lib/actions/auth";
import { chrome, pick, type Lang } from "@/lib/i18n";

export const metadata = { title: "Create your shop" };

export default async function Signup({ searchParams }: PageProps<"/signup">) {
  const sp = await searchParams;
  const lang: Lang = sp.lang === "es" ? "es" : "en";
  const C = chrome(lang);
  const T = pick(lang, {
    en: { h1: "Create your shop", sub: "14 days free. No card. Month to month after that.", btn: "Create my shop",
      name: "Your name", shop: "Shop name", email: "Email", password: "Password (8+ characters)",
      have: "Already have a shop?", logIn: "Log in" },
    es: { h1: "Crea tu negocio", sub: "14 días gratis. Sin tarjeta. Mes a mes después.", btn: "Crear mi negocio",
      name: "Tu nombre", shop: "Nombre del negocio", email: "Correo", password: "Contraseña (8+ caracteres)",
      have: "¿Ya tienes un negocio?", logIn: "Iniciar sesión" },
  });
  const q = lang === "es" ? "?lang=es" : "";
  return (
    <>
      <BrandBand lang={lang} />
      <Narrow>
        <h1 className="mb-1">{T.h1}</h1>
        <p className="muted mb-4">{T.sub}</p>
        <div className="card">
          <ActionForm action={signUp} submit={T.btn} workingLabel={C.working}>
            <input type="hidden" name="lang" value={lang} />
            <label><span className="label">{T.name}</span><input className="input" name="name" autoComplete="name" required /></label>
            <label><span className="label">{T.shop}</span><input className="input" name="shop" autoComplete="organization" required /></label>
            <label><span className="label">{T.email}</span><input className="input" name="email" type="email" autoComplete="email" required /></label>
            <label><span className="label">{T.password}</span><input className="input" name="password" type="password" minLength={8} autoComplete="new-password" required /></label>
          </ActionForm>
        </div>
        <p className="mt-4">{T.have} <Link className="link" href={`/login${q}`}>{T.logIn}</Link></p>
      </Narrow>
    </>
  );
}
