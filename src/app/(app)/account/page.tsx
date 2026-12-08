import { requireShop } from "@/lib/context";
import { createClient } from "@/lib/supabase/server";
import { PageHead } from "@/components/ui";
import { ActionForm } from "@/components/action-form";
import { addTeammate, cancelShop, changeMyPassword, changePack, removeTeammate, undoCancel } from "@/lib/actions/shop";
import { ACCESS_LABEL, CANCEL_REASON_LABEL, money, PACK_LABEL } from "@/lib/labels";
import { EXPORTS } from "@/lib/exports";
import { ImportCustomers } from "@/components/import-customers";
import { chrome, pick, ACCESS_ES, CANCEL_REASON_ES, PACK_ES, ROLE_ES, dayLang } from "@/lib/i18n";

export const metadata = { title: "Account" };

const EXPORT_ES: Record<string, string> = {
  customers: "Clientes", jobs: "Trabajos", estimates: "Cotizaciones", invoices: "Facturas",
  line_items: "Líneas de factura", pricebook: "Lista de precios", recurring_plans: "Planes de ruta",
  memberships: "Membresías", membership_plans: "Planes de membresía", service_records: "Registros de servicio",
  seasons: "Temporadas", messages: "Mensajes de texto", technicians: "Técnicos", job_types: "Tipos de trabajo",
};

export default async function Account() {
  const { shop, isOwner, userId, canEdit, profile } = await requireShop();
  const lang = profile.language;
  const C = chrome(lang);
  const T = pick(lang, {
    en: { title: "Account", plan: "Plan & billing", mo: "/mo",
      freeUntil: (d: string) => `Free until ${d}. Your first invoice comes from QuickBooks that day.`,
      seats: (n: number) => `Lite includes 2 users. Pro includes 10. Each extra user is $15 a month, on either plan. Your shop has ${n} active ${n === 1 ? "user" : "users"} right now.`,
      switchQ: "Want to switch plans?", emailUs: "Email us", sameDay: "and we'll change it the same day.",
      team: "Your team", ownerTag: "owner", remove: "Remove", addTeammate: "+ Add a teammate",
      addNote: "No email goes out. You get their login and a one-time password to text or tell them.",
      addBtn: "Add teammate", name: "Name", theirEmail: "Their email (their login)", roleTech: "Tech", roleOffice: "Office",
      password: "Change my password", passwordBtn: "Change password", passwordPh: "New password (8+ characters)",
      download: "Download your data", downloadNote: "Free, any time. One spreadsheet (CSV) per type, with every record your shop has.",
      bring: "Bring your customers", bringNote: "Coming from Jobber, Housecall Pro, QuickBooks or a spreadsheet? Import your customer list here.",
      trade: "Your trade", tradeNote: "Changes which screens and visit fields you see. Old records stay.",
      changeTrade: "Change trade", tradeConfirm: "Change your shop's trade?",
      coop: "Flying the coop",
      canceledLine: (d: string) => `Cancelled. Your shop stays open until ${d}. Download your data before then. We keep it 90 days after that, then delete it.`,
      undo: "Undo, stay with Topknot", cancelSummary: "Cancel my shop",
      cancelNote: "Month to month, so no fees. Your shop stays open until your next bill date. Download your data first.",
      confirmCancel: "Confirm cancel", cancelConfirm: "Cancel your Topknot shop?", why: "Why are you leaving?", pickOne: "Pick one",
      switching: "Switching to something else? (optional)", retention: "What would have kept you? (optional)", anything: "Anything else? (optional)" },
    es: { title: "Cuenta", plan: "Plan y facturación", mo: "/mes",
      freeUntil: (d: string) => `Gratis hasta el ${d}. Tu primera factura llega por QuickBooks ese día.`,
      seats: (n: number) => `Lite incluye 2 usuarios. Pro incluye 10. Cada usuario extra cuesta $15 al mes, en cualquier plan. Tu negocio tiene ${n} ${n === 1 ? "usuario activo" : "usuarios activos"} ahora.`,
      switchQ: "¿Quieres cambiar de plan?", emailUs: "Escríbenos", sameDay: "y lo cambiamos el mismo día.",
      team: "Tu equipo", ownerTag: "dueño", remove: "Quitar", addTeammate: "+ Agregar a alguien del equipo",
      addNote: "No se manda ningún correo. Te damos su login y una contraseña de un solo uso para que se la pases.",
      addBtn: "Agregar", name: "Nombre", theirEmail: "Su correo (su login)", roleTech: "Técnico", roleOffice: "Oficina",
      password: "Cambiar mi contraseña", passwordBtn: "Cambiar contraseña", passwordPh: "Nueva contraseña (8+ caracteres)",
      download: "Descarga tus datos", downloadNote: "Gratis, cuando quieras. Una hoja de cálculo (CSV) por tipo, con todos los registros de tu negocio.",
      bring: "Trae a tus clientes", bringNote: "¿Vienes de Jobber, Housecall Pro, QuickBooks o una hoja de cálculo? Importa tu lista de clientes aquí.",
      trade: "Tu oficio", tradeNote: "Cambia qué pantallas y campos de visita ves. Los registros viejos se quedan.",
      changeTrade: "Cambiar oficio", tradeConfirm: "¿Cambiar el oficio de tu negocio?",
      coop: "Dejar el nido",
      canceledLine: (d: string) => `Cancelado. Tu negocio sigue abierto hasta el ${d}. Descarga tus datos antes. Los guardamos 90 días más y luego se borran.`,
      undo: "Deshacer, me quedo con Topknot", cancelSummary: "Cancelar mi negocio",
      cancelNote: "Es mes a mes, así que no hay cargos. Tu negocio sigue abierto hasta tu próxima fecha de cobro. Descarga tus datos primero.",
      confirmCancel: "Confirmar cancelación", cancelConfirm: "¿Cancelar tu negocio en Topknot?", why: "¿Por qué te vas?", pickOne: "Elige una",
      switching: "¿Te cambias a otra cosa? (opcional)", retention: "¿Qué te hubiera hecho quedarte? (opcional)", anything: "¿Algo más? (opcional)" },
  });
  const supabase = await createClient();
  const [team, settings] = await Promise.all([
    supabase.from("profiles").select("id, name, role, removed").eq("shop_id", shop.id).order("name"),
    supabase.from("app_settings").select("lite_price, pro_price").single(),
  ]);
  const active = (team.data ?? []).filter((p) => !p.removed);
  const listPrice = shop.plan_price ?? (shop.tier === "pro" ? settings.data?.pro_price : settings.data?.lite_price);
  const accessLabel = lang === "es" ? ACCESS_ES[shop.access_status] ?? ACCESS_LABEL[shop.access_status] : ACCESS_LABEL[shop.access_status];
  const roleLabel = (r: string) => (lang === "es" ? ROLE_ES[r] ?? r : r);

  return (
    <>
      <PageHead title={T.title} eyebrow={shop.name} />

      <section className="card mb-5 max-w-3xl">
        <h2 className="mb-2">{T.plan}</h2>
        <p><b>{shop.tier === "pro" ? "Pro" : "Lite"}</b> · {money(listPrice)}{T.mo} · {accessLabel}</p>
        {shop.access_status === "trial" && shop.trial_ends_at && <p className="muted">{T.freeUntil(dayLang(lang, shop.trial_ends_at, shop.time_zone))}</p>}
        <p className="mt-2">{T.seats(active.length)}</p>
        <p className="muted mt-2">{T.switchQ} <a className="link" href={`mailto:quailtrailtucson@gmail.com?subject=${encodeURIComponent("Switch Topknot plan: " + shop.name)}`}>{T.emailUs}</a> {T.sameDay}</p>
      </section>

      <section className="card mb-5 max-w-3xl">
        <h2 className="mb-2">{T.team}</h2>
        <ul>
          {active.map((p) => (
            <li key={p.id} className="table-row">
              <span><b>{p.name}</b> <span className="muted">· {roleLabel(p.role)}{p.id === shop.owner_id ? ` · ${T.ownerTag}` : ""}</span></span>
              {isOwner && p.id !== userId && p.id !== shop.owner_id && (
                <form action={removeTeammate}><input type="hidden" name="user" value={p.id} /><button className="btn-danger min-h-9">{T.remove}</button></form>
              )}
            </li>
          ))}
        </ul>
        {canEdit && !shop.is_demo && (
          <details className="mt-3">
            <summary className="cursor-pointer font-semibold text-green">{T.addTeammate}</summary>
            <p className="muted my-2">{T.addNote}</p>
            <ActionForm action={addTeammate} submit={T.addBtn} workingLabel={C.working} submitClass="btn-ghost" resetOnOk>
              <div className="grid gap-2 sm:grid-cols-3">
                <input className="input" name="name" placeholder={T.name} required />
                <input className="input" name="email" type="email" placeholder={T.theirEmail} required />
                <select className="input" name="role" defaultValue="tech">
                  <option value="tech">{T.roleTech}</option>
                  <option value="office">{T.roleOffice}</option>
                </select>
              </div>
            </ActionForm>
          </details>
        )}
      </section>

      <section className="card mb-5 max-w-3xl">
        <h2 className="mb-2">{T.password}</h2>
        <ActionForm action={changeMyPassword} submit={T.passwordBtn} workingLabel={C.working} submitClass="btn-ghost" resetOnOk>
          <input className="input max-w-sm" type="password" name="password" minLength={8} placeholder={T.passwordPh} autoComplete="new-password" required />
        </ActionForm>
      </section>

      <section className="card mb-5 max-w-3xl">
        <h2 className="mb-1">{T.download}</h2>
        <p className="muted mb-3">{T.downloadNote}</p>
        <div className="flex flex-wrap gap-2">
          {Object.entries(EXPORTS).map(([key, e]) => (
            <a key={key} className="btn-ghost min-h-9" href={`/export/${key}`} download>{lang === "es" ? EXPORT_ES[key] ?? e.label : e.label}</a>
          ))}
        </div>
      </section>

      {isOwner && (
        <section className="card mb-5 max-w-3xl">
          <h2 className="mb-1">{T.bring}</h2>
          <p className="muted mb-3">{T.bringNote}</p>
          <ImportCustomers lang={lang} shopName={shop.name} />
        </section>
      )}

      {isOwner && (
        <section className="card mb-5 max-w-3xl">
          <h2 className="mb-1">{T.trade}</h2>
          <p className="muted mb-3">{T.tradeNote}</p>
          <ActionForm action={changePack} submit={T.changeTrade} workingLabel={C.working} submitClass="btn-ghost" confirm={T.tradeConfirm}>
            <select className="input" name="pack" defaultValue={shop.pack}>
              {Object.entries(PACK_LABEL).map(([k, v]) => <option key={k} value={k}>{lang === "es" ? PACK_ES[k] ?? v : v}</option>)}
            </select>
          </ActionForm>
        </section>
      )}

      {isOwner && (
        <section className="card max-w-3xl border-adobe/40">
          <h2 className="mb-1">{T.coop}</h2>
          {shop.access_status === "canceled" && shop.ends_at ? (
            <>
              <p className="mb-3">{T.canceledLine(dayLang(lang, shop.ends_at, shop.time_zone))}</p>
              <form action={undoCancel}><button className="btn-go">{T.undo}</button></form>
            </>
          ) : (
            <details>
              <summary className="cursor-pointer font-semibold text-adobe">{T.cancelSummary}</summary>
              <p className="my-3">{T.cancelNote}</p>
              <ActionForm action={cancelShop} submit={T.confirmCancel} workingLabel={C.working} submitClass="btn-danger" confirm={T.cancelConfirm}>
                <label><span className="label">{T.why}</span>
                  <select className="input" name="reason" defaultValue="" required>
                    <option value="" disabled>{T.pickOne}</option>
                    {Object.entries(CANCEL_REASON_LABEL).map(([k, v]) => <option key={k} value={k}>{lang === "es" ? CANCEL_REASON_ES[k] ?? v : v}</option>)}
                  </select>
                </label>
                <label><span className="label">{T.switching}</span><input className="input" name="switching_to" /></label>
                <label><span className="label">{T.retention}</span><input className="input" name="retention" /></label>
                <label><span className="label">{T.anything}</span><textarea className="input" name="comments" /></label>
              </ActionForm>
            </details>
          )}
        </section>
      )}
    </>
  );
}
