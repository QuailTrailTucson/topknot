import { BrandBand, Narrow } from "@/components/brand-band";
import { ActionForm } from "@/components/action-form";
import { setNewPassword } from "@/lib/actions/auth";
import { chrome, pick, type Lang } from "@/lib/i18n";

export const metadata = { title: "Set a new password" };

export default async function ResetPassword({ searchParams }: PageProps<"/reset_password">) {
  const sp = await searchParams;
  const lang: Lang = sp.lang === "es" ? "es" : "en";
  const C = chrome(lang);
  const T = pick(lang, {
    en: { h1: "Set a new password", label: "New password (8+ characters)", btn: "Save password" },
    es: { h1: "Pon una contraseña nueva", label: "Nueva contraseña (8+ caracteres)", btn: "Guardar contraseña" },
  });
  return (
    <>
      <BrandBand lang={lang} />
      <Narrow>
        <h1 className="mb-4">{T.h1}</h1>
        <div className="card">
          <ActionForm action={setNewPassword} submit={T.btn} workingLabel={C.working}>
            <label><span className="label">{T.label}</span><input className="input" name="password" type="password" minLength={8} autoComplete="new-password" required /></label>
          </ActionForm>
        </div>
      </Narrow>
    </>
  );
}
