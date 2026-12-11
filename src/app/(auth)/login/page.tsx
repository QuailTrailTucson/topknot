import Link from "next/link";
import { BrandBand, Narrow } from "@/components/brand-band";
import { ActionForm } from "@/components/action-form";
import { logIn, forgotPassword } from "@/lib/actions/auth";
import { chrome, pick, type Lang } from "@/lib/i18n";

export const metadata = { title: "Log in" };

export default async function Login({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  const lang: Lang = sp.lang === "es" ? "es" : "en";
  const C = chrome(lang);
  const T = pick(lang, {
    en: { h1: "Enter your shop", expired: "That link expired. Log in or ask for a new one.",
      removed: "Your login was removed from this shop.", email: "Email", password: "Password",
      newHere: "New here?", create: "Create your shop", forgot: "Forgot your password?", sendReset: "Send reset link" },
    es: { h1: "Entra a tu negocio", expired: "Ese link ya venció. Inicia sesión o pide uno nuevo.",
      removed: "Tu acceso a este negocio fue eliminado.", email: "Correo", password: "Contraseña",
      newHere: "¿Primera vez aquí?", create: "Crea tu negocio", forgot: "¿Olvidaste tu contraseña?", sendReset: "Mandar link para restablecer" },
  });
  const q = lang === "es" ? "?lang=es" : "";
  return (
    <>
      <BrandBand lang={lang} />
      <Narrow>
        <h1 className="mb-4">{T.h1}</h1>
        {sp.link === "expired" && <p className="mb-3 font-semibold text-adobe">{T.expired}</p>}
        {sp.removed && <p className="mb-3 font-semibold text-adobe">{T.removed}</p>}
        <div className="card">
          <ActionForm action={logIn} submit={C.logIn} workingLabel={C.working}>
            <label><span className="label">{T.email}</span><input className="input" name="email" type="email" autoComplete="email" required /></label>
            <label><span className="label">{T.password}</span><input className="input" name="password" type="password" autoComplete="current-password" required /></label>
          </ActionForm>
        </div>
        <p className="mt-4">{T.newHere} <Link className="link" href={`/signup${q}`}>{T.create}</Link></p>
        <details className="mt-6">
          <summary className="cursor-pointer font-semibold text-green">{T.forgot}</summary>
          <div className="card mt-3">
            <ActionForm action={forgotPassword} submit={T.sendReset} workingLabel={C.working} submitClass="btn-ghost">
              <label><span className="label">{T.email}</span><input className="input" name="email" type="email" required /></label>
            </ActionForm>
          </div>
        </details>
        <div className="mt-10 flex justify-center">
          <a href="https://peerpush.com/p/topknot" target="_blank" rel="noopener">
            {/* eslint-disable-next-line @next/next/no-img-element -- external badge, served as-is */}
            <img src="https://peerpush.com/p/topknot/badge.png" alt="Topknot on PeerPush"
              width={230} height={65} loading="lazy" style={{ width: 230, height: "auto" }} />
          </a>
        </div>
      </Narrow>
    </>
  );
}
