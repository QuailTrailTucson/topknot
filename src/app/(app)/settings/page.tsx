import { requireShop, packHas } from "@/lib/context";
import { createClient } from "@/lib/supabase/server";
import { Logo, PageHead } from "@/components/ui";
import { ActionForm } from "@/components/action-form";
import { removeLogo, saveShopSettings, sendFeedback, setCardPay, toggleFeature, uploadLogo } from "@/lib/actions/shop";
import { addJobType, addTechnician } from "@/lib/actions/work";
import { FEATURE_LABEL, money } from "@/lib/labels";
import { chrome, pick, FEATURE_ES } from "@/lib/i18n";
import type { Feature } from "@/lib/context";
import { APP_URL } from "@/lib/config";

export const metadata = { title: "Settings" };

export default async function Settings() {
  const { shop, canEdit, isOwner, profile } = await requireShop();
  const lang = profile.language;
  const C = chrome(lang);
  const T = pick(lang, {
    en: { title: "Settings", viewOnly: "Only the owner or office can change shop settings.",
      yourShop: "Your shop", save: "Save settings", shopName: "Shop name", shortName: "Short name (used in texts)",
      taxRate: "Sales tax rate (%)", dueDays: "Invoices due in (days)", jobHours: "Default job length (hours)",
      startHour: "Default start hour (0–23)", howTexts: "How texts go out",
      fromPhone: "From my phone (opens my texting app)", internal: "Topknot sends them for me",
      estInv: "Estimates & invoices",
      footerNote: "This goes at the bottom of every estimate and invoice you text or email. Leave a box blank and it won't show. Payment options show on invoices only.",
      custPhone: "Phone customers can call or text", custEmail: "Email customers can reply to",
      zelle: "Zelle (phone or email)", cashApp: "Cash App", venmo: "Venmo", otherPay: "Other pay link (Square, PayPal, your site)",
      cardPay: "Card payments", cardPayLine: "Let customers pay invoices by card online:", on: "On", off: "Off",
      turnOn: "Turn on", turnOff: "Turn off",
      features: "Features you use", featuresNote: "Turn off what you don't use. Nothing gets deleted, and the price stays the same.",
      bookingLink: "Your public booking link:",
      logo: "Your logo", uploadLogo: "Upload logo", removeLogo: "Remove logo",
      logoNote: "Shows on the pay, estimate and booking pages your customers see. Square PNG or JPG works best.",
      techs: "Techs", noTechs: "No techs yet. Add yourself if you run the jobs.", inactive: "Inactive",
      addTech: "Add tech", techName: "Name", trade: "Trade (optional)", license: "License # (optional)",
      jobTypes: "Job types", noneYet: "None yet.", addJobType: "Add job type", jobTypePh: "Service call",
      docs: "Customer documents", docsNote: "A quick look at what your customers get, using your settings. Nothing is created or sent.",
      previewInv: "Preview an invoice", previewEst: "Preview an estimate", billTo: "Bill to: Jane Sample, 123 Main St",
      invNo: "Invoice #1042", lineService: "Service visit", lineLabor: "Labor, 1 hour", lineMaterials: "Materials",
      subtotal: "Subtotal", taxLbl: "Tax", totalLbl: "Total",
      dueIn: (n: number) => (n > 0 ? `Due within ${n} days` : "Due on receipt"),
      payCard: "Your customer gets a link to pay by card online.",
      payDirect: (s: string) => `Pay ${s} directly. Cash, check, or however you usually pay us.`,
      estFor: "Estimate for Jane Sample", estNote: "Your customer taps one to approve it.",
      estGoodD: "Gets the job done", estBetterD: "Most popular", estBestD: "The works",
      feedback: "Suggest a feature or report a bug", feedbackNote: "Tell us what you need or what went wrong. We read every one.",
      suggest: "Suggest a feature", bug: "Report a bug", sendIt: "Send it",
      feedbackPh: "What's the idea, or what did you tap and what did you expect?" },
    es: { title: "Configuración", viewOnly: "Solo el dueño o la oficina pueden cambiar la configuración.",
      yourShop: "Tu negocio", save: "Guardar configuración", shopName: "Nombre del negocio", shortName: "Nombre corto (va en los mensajes)",
      taxRate: "Impuesto de venta (%)", dueDays: "Facturas vencen en (días)", jobHours: "Duración normal del trabajo (horas)",
      startHour: "Hora normal de inicio (0–23)", howTexts: "Cómo salen los mensajes",
      fromPhone: "Desde mi teléfono (abre mi app de mensajes)", internal: "Topknot los manda por mí",
      estInv: "Cotizaciones y facturas",
      footerNote: "Esto va al pie de cada cotización y factura que mandes. Deja un campo vacío y no aparece. Las opciones de pago solo van en facturas.",
      custPhone: "Teléfono donde te llaman o escriben", custEmail: "Correo donde te responden",
      zelle: "Zelle (teléfono o correo)", cashApp: "Cash App", venmo: "Venmo", otherPay: "Otro link de pago (Square, PayPal, tu sitio)",
      cardPay: "Pagos con tarjeta", cardPayLine: "Dejar que los clientes paguen facturas con tarjeta en línea:", on: "Activado", off: "Apagado",
      turnOn: "Activar", turnOff: "Apagar",
      features: "Funciones que usas", featuresNote: "Apaga lo que no uses. No se borra nada y el precio no cambia.",
      bookingLink: "Tu link público de citas:",
      logo: "Tu logo", uploadLogo: "Subir logo", removeLogo: "Quitar logo",
      logoNote: "Aparece en las páginas de pago, cotización y citas que ven tus clientes. Un PNG o JPG cuadrado funciona mejor.",
      techs: "Técnicos", noTechs: "Todavía no hay técnicos. Agrégate tú si haces los trabajos.", inactive: "Inactivo",
      addTech: "Agregar técnico", techName: "Nombre", trade: "Oficio (opcional)", license: "Núm. de licencia (opcional)",
      jobTypes: "Tipos de trabajo", noneYet: "Ninguno todavía.", addJobType: "Agregar tipo", jobTypePh: "Visita de servicio",
      docs: "Documentos del cliente", docsNote: "Un vistazo a lo que reciben tus clientes, con tu configuración. No se crea ni se manda nada.",
      previewInv: "Ver una factura de muestra", previewEst: "Ver una cotización de muestra", billTo: "Facturar a: Jane Sample, 123 Main St",
      invNo: "Factura #1042", lineService: "Visita de servicio", lineLabor: "Mano de obra, 1 hora", lineMaterials: "Materiales",
      subtotal: "Subtotal", taxLbl: "Impuesto", totalLbl: "Total",
      dueIn: (n: number) => (n > 0 ? `Vence en ${n} días` : "Se paga al recibirla"),
      payCard: "Tu cliente recibe un link para pagar con tarjeta en línea.",
      payDirect: (s: string) => `Paga a ${s} directamente. Efectivo, cheque, o como siempre nos pagas.`,
      estFor: "Cotización para Jane Sample", estNote: "Tu cliente toca una opción para aprobarla.",
      estGoodD: "Cumple con el trabajo", estBetterD: "La más pedida", estBestD: "Con todo",
      feedback: "Sugiere algo o reporta un problema", feedbackNote: "Dinos qué necesitas o qué salió mal. Leemos todos.",
      suggest: "Sugerir una función", bug: "Reportar un problema", sendIt: "Mandar",
      feedbackPh: "¿Cuál es la idea, o qué tocaste y qué esperabas que pasara?" },
  });
  const supabase = await createClient();
  const [techs, jobTypes, settings] = await Promise.all([
    supabase.from("technicians").select("id, name, trade, active").order("name"),
    supabase.from("job_types").select("id, name").order("name"),
    supabase.from("app_settings").select("stripe_on").single(),
  ]);

  // Which feature rows this trade gets (Routes, Records, Booking, Seasons only where they apply)
  const features = (Object.keys(FEATURE_LABEL) as Feature[]).filter((f) => {
    if (f === "routes") return packHas(shop.pack, "routes");
    if (f === "records") return packHas(shop.pack, "records");
    if (f === "booking") return packHas(shop.pack, "booking");
    if (f === "seasons") return packHas(shop.pack, "seasons");
    if (f === "subs") return packHas(shop.pack, "subs");
    return true;
  });
  const featureLabel = (f: Feature): [string, string] => (lang === "es" ? FEATURE_ES[f] ?? FEATURE_LABEL[f] : FEATURE_LABEL[f]);

  return (
    <>
      <PageHead title={T.title} eyebrow={shop.name} />
      {!canEdit && <p className="card mb-4">{T.viewOnly}</p>}

      <section className="card mb-5 max-w-3xl">
        <h2 className="mb-3">{T.yourShop}</h2>
        <ActionForm action={saveShopSettings} submit={T.save} workingLabel={C.working}>
          <div className="grid gap-3 sm:grid-cols-2">
            <label><span className="label">{T.shopName}</span><input className="input" name="name" defaultValue={shop.name} disabled={!canEdit} /></label>
            <label><span className="label">{T.shortName}</span><input className="input" name="short_name" defaultValue={shop.short_name ?? ""} disabled={!canEdit} /></label>
            <label><span className="label">{T.taxRate}</span><input className="input" type="number" step="0.001" min="0" name="default_tax_rate" defaultValue={Number(shop.default_tax_rate ?? 0)} disabled={!canEdit} /></label>
            <label><span className="label">{T.dueDays}</span><input className="input" type="number" min="0" name="invoice_due_days" defaultValue={shop.invoice_due_days ?? 7} disabled={!canEdit} /></label>
            <label><span className="label">{T.jobHours}</span><input className="input" type="number" step="0.25" min="0.25" name="default_job_hours" defaultValue={Number(shop.default_job_hours ?? 1)} disabled={!canEdit} /></label>
            <label><span className="label">{T.startHour}</span><input className="input" type="number" min="0" max="23" name="default_start_hour" defaultValue={shop.default_start_hour ?? 8} disabled={!canEdit} /></label>
            <label className="sm:col-span-2"><span className="label">{T.howTexts}</span>
              <select className="input" name="contact_method" defaultValue={shop.contact_method ?? "device_app"} disabled={!canEdit}>
                <option value="device_app">{T.fromPhone}</option>
                <option value="internal_provider">{T.internal}</option>
              </select>
            </label>
          </div>

          <h3 className="mt-3">{T.estInv}</h3>
          <p className="muted">{T.footerNote}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <label><span className="label">{T.custPhone}</span><input className="input" name="customer_phone" type="tel" defaultValue={shop.customer_phone ?? ""} disabled={!canEdit} /></label>
            <label><span className="label">{T.custEmail}</span><input className="input" name="customer_email" type="email" defaultValue={shop.customer_email ?? ""} disabled={!canEdit} /></label>
            <label><span className="label">{T.zelle}</span><input className="input" name="zelle" defaultValue={shop.zelle ?? ""} disabled={!canEdit} /></label>
            <label><span className="label">{T.cashApp}</span><input className="input" name="cash_app" placeholder="$yourshop" defaultValue={shop.cash_app ?? ""} disabled={!canEdit} /></label>
            <label><span className="label">{T.venmo}</span><input className="input" name="venmo" placeholder="@yourshop" defaultValue={shop.venmo ?? ""} disabled={!canEdit} /></label>
            <label><span className="label">{T.otherPay}</span><input className="input" name="other_pay_link" type="url" defaultValue={shop.other_pay_link ?? ""} disabled={!canEdit} /></label>
          </div>
        </ActionForm>
      </section>

      {settings.data?.stripe_on && isOwner && (
        <section className="card mb-5 max-w-3xl">
          <h2 className="mb-2">{T.cardPay}</h2>
          <form action={setCardPay} className="flex items-center gap-3">
            <input type="hidden" name="on" value={shop.online_payments_on ? "false" : "true"} />
            <span>{T.cardPayLine} <b>{shop.online_payments_on ? T.on : T.off}</b></span>
            <button className="btn-ghost min-h-9">{shop.online_payments_on ? T.turnOff : T.turnOn}</button>
          </form>
        </section>
      )}

      <section className="card mb-5 max-w-3xl">
        <h2 className="mb-1">{T.features}</h2>
        <p className="muted mb-3">{T.featuresNote}</p>
        <ul className="flex flex-col gap-3.5">
          {features.map((f) => {
            const on = !shop.disabled_features.includes(f);
            const [fname, fdesc] = featureLabel(f);
            return (
              <li key={f} className="flex items-center justify-between gap-4">
                <span><b>{fname}</b><span className="muted block">{fdesc}</span></span>
                <form action={toggleFeature}>
                  <input type="hidden" name="feature" value={f} />
                  <button role="switch" aria-checked={on} aria-label={fname} disabled={!canEdit}
                    className={`relative h-8 w-14 rounded-full transition ${on ? "bg-green" : "bg-switch-off"} disabled:opacity-50`}>
                    <span className={`absolute top-[3px] h-[26px] w-[26px] rounded-full bg-cream shadow transition-all ${on ? "right-[3px]" : "left-[3px]"}`} />
                  </button>
                </form>
              </li>
            );
          })}
        </ul>
        {packHas(shop.pack, "booking") && (
          <p className="muted mt-3">{T.bookingLink} <span className="break-all font-semibold text-green">{APP_URL}/booking?shop={shop.id}</span></p>
        )}
      </section>

      <section className="card mb-5 max-w-3xl">
        <h2 className="mb-3">{T.logo}</h2>
        <div className="flex flex-wrap items-center gap-4">
          <Logo size={88} src={shop.logo_path} />
          {canEdit && (
            <div className="flex flex-col gap-2">
              <ActionForm action={uploadLogo} submit={T.uploadLogo} workingLabel={C.working} submitClass="btn-ghost">
                <input className="text-sm" type="file" name="logo" accept="image/png,image/jpeg,image/webp,image/svg+xml" required />
              </ActionForm>
              {shop.logo_path && <form action={removeLogo}><button className="btn-danger min-h-9">{T.removeLogo}</button></form>}
            </div>
          )}
        </div>
        <p className="muted mt-2">{T.logoNote}</p>
      </section>

      <section className="card mb-5 max-w-3xl">
        <h2 className="mb-1">{T.docs}</h2>
        <p className="muted mb-3">{T.docsNote}</p>
        {(() => {
          const rate = Number(shop.default_tax_rate ?? 0);
          const sub = 254;
          const tax = Math.round(sub * rate) / 100;
          const pays = [
            shop.zelle && `Zelle: ${shop.zelle}`, shop.cash_app && `Cash App: ${shop.cash_app}`,
            shop.venmo && `Venmo: ${shop.venmo}`, shop.other_pay_link,
          ].filter(Boolean) as string[];
          return (
            <div className="flex flex-col gap-3">
              <details>
                <summary className="cursor-pointer font-semibold text-green">{T.previewInv}</summary>
                <div className="mt-3 max-w-md rounded-lg border border-sand-dark bg-cream p-4">
                  <div className="mb-2 flex items-center gap-3"><Logo size={44} src={shop.logo_path} /><b className="font-display text-lg">{shop.name}</b></div>
                  <div className="font-semibold">{T.invNo}</div>
                  <div className="muted mb-2">{T.billTo}</div>
                  <ul className="text-sm">
                    <li className="flex justify-between border-t border-sand-dark py-1"><span>{T.lineService}</span><span>{money(89)}</span></li>
                    <li className="flex justify-between border-t border-sand-dark py-1"><span>{T.lineLabor}</span><span>{money(120)}</span></li>
                    <li className="flex justify-between border-t border-sand-dark py-1"><span>{T.lineMaterials}</span><span>{money(45)}</span></li>
                    <li className="flex justify-between border-t border-sand-dark py-1"><span>{T.subtotal}</span><span>{money(sub)}</span></li>
                    <li className="flex justify-between py-1"><span>{T.taxLbl} ({rate}%)</span><span>{money(tax)}</span></li>
                    <li className="flex justify-between border-t-2 border-navy py-1 font-bold"><span>{T.totalLbl}</span><span>{money(sub + tax)}</span></li>
                  </ul>
                  <div className="mt-2 text-sm font-semibold">{T.dueIn(shop.invoice_due_days ?? 0)}</div>
                  <p className="muted mt-2 text-sm">{shop.online_payments_on ? T.payCard : T.payDirect(shop.short_name ?? shop.name)}</p>
                  {pays.length > 0 && <p className="muted text-sm">{pays.join(" · ")}</p>}
                  {(shop.customer_phone || shop.customer_email) && (
                    <p className="muted text-sm">{[shop.customer_phone, shop.customer_email].filter(Boolean).join(" · ")}</p>
                  )}
                </div>
              </details>
              <details>
                <summary className="cursor-pointer font-semibold text-green">{T.previewEst}</summary>
                <div className="mt-3 max-w-md rounded-lg border border-sand-dark bg-cream p-4">
                  <div className="mb-2 flex items-center gap-3"><Logo size={44} src={shop.logo_path} /><b className="font-display text-lg">{shop.name}</b></div>
                  <div className="mb-2 font-semibold">{T.estFor}</div>
                  <div className="grid gap-2">
                    {([["Básico", "Good", 189, T.estGoodD], ["Mejor", "Better", 289, T.estBetterD], ["Premium", "Best", 449, T.estBestD]] as const).map(([es, en, p, d]) => (
                      <div key={en} className="rounded-lg border border-sand-dark bg-sand-light p-2 text-sm">
                        <b>{lang === "es" ? es : en} · {money(p)}</b>
                        <div className="muted">{d}</div>
                      </div>
                    ))}
                  </div>
                  <p className="muted mt-2 text-sm">{T.estNote}</p>
                </div>
              </details>
            </div>
          );
        })()}
      </section>

      <section className="card mb-5 max-w-3xl">
        <h2 className="mb-3">{T.techs}</h2>
        <ul className="mb-3">
          {techs.data?.length ? techs.data.map((t) => (
            <li key={t.id} className="table-row"><span><b>{t.name}</b>{t.trade ? <span className="muted"> · {t.trade}</span> : null}</span>{!t.active && <span className="muted">{T.inactive}</span>}</li>
          )) : <li className="muted">{T.noTechs}</li>}
        </ul>
        <ActionForm action={addTechnician} submit={T.addTech} workingLabel={C.working} submitClass="btn-ghost" resetOnOk>
          <div className="grid gap-2 sm:grid-cols-3">
            <input className="input" name="name" placeholder={T.techName} required />
            <input className="input" name="trade" placeholder={T.trade} />
            <input className="input" name="license" placeholder={T.license} />
          </div>
        </ActionForm>
      </section>

      <section className="card mb-5 max-w-3xl">
        <h2 className="mb-3">{T.jobTypes}</h2>
        <p className="mb-3">{jobTypes.data?.length ? jobTypes.data.map((t) => t.name).join(", ") : <span className="muted">{T.noneYet}</span>}</p>
        <ActionForm action={addJobType} submit={T.addJobType} workingLabel={C.working} submitClass="btn-ghost" resetOnOk>
          <input className="input" name="name" placeholder={T.jobTypePh} required />
        </ActionForm>
      </section>

      <section className="card mb-5 max-w-3xl">
        <h2 className="mb-1">{T.feedback}</h2>
        <p className="muted mb-3">{T.feedbackNote}</p>
        <ActionForm action={sendFeedback} submit={T.sendIt} workingLabel={C.working} resetOnOk>
          <select className="input" name="type" defaultValue="Suggest a feature">
            <option value="Suggest a feature">{T.suggest}</option>
            <option value="Report a bug">{T.bug}</option>
          </select>
          <textarea className="input min-h-[120px]" name="message" placeholder={T.feedbackPh} required />
        </ActionForm>
      </section>
    </>
  );
}
