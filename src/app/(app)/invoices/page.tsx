import Link from "next/link";
import { requireShop } from "@/lib/context";
import { createClient } from "@/lib/supabase/server";
import { Badge, Empty, PageHead } from "@/components/ui";
import { ActionForm } from "@/components/action-form";
import { createInvoice, invoiceReminder, recordPayment } from "@/lib/actions/work";
import { money, PAYMENT_METHOD_LABEL } from "@/lib/labels";
import { chrome, dayLang, PAY_METHOD_ES, pick } from "@/lib/i18n";

export const metadata = { title: "Invoices" };

export default async function Invoices({ searchParams }: PageProps<"/invoices">) {
  const { shop, profile } = await requireShop();
  const lang = profile.language;
  const C = chrome(lang);
  const T = pick(lang, {
    en: { title: "Invoices", add: "+ New invoice", name: "Invoice name", ph: "Service visit", lines: "Lines", line1: "Service visit",
      desc: "Description", taxNote1: "Tax at", taxNote2: "% and due in", taxNote3: "days (change in Settings).",
      unpaid: "Unpaid", paid: "Paid", overdue: "Overdue", nonePaid: "No paid invoices yet.", noneUnpaid: "Nothing unpaid. Nice.",
      noCustomer: "No customer", paidOn: "paid", by: "by", due: "due", make: "Make invoice", record: "Record payment",
      markPaid: "Mark paid", note: "Check #, note (optional)", remind: "Text a reminder" },
    es: { title: "Facturas", add: "+ Nueva factura", name: "Nombre de la factura", ph: "Visita de servicio", lines: "Partidas", line1: "Visita de servicio",
      desc: "Descripción", taxNote1: "Impuesto del", taxNote2: "% y vence en", taxNote3: "días (cámbialo en Configuración).",
      unpaid: "Sin pagar", paid: "Pagadas", overdue: "Vencida", nonePaid: "Todavía no hay facturas pagadas.", noneUnpaid: "Nada sin pagar. Bien.",
      noCustomer: "Sin cliente", paidOn: "pagada el", by: "con", due: "vence", make: "Hacer factura", record: "Registrar pago",
      markPaid: "Marcar como pagada", note: "Núm. de cheque, nota (opcional)", remind: "Mandar recordatorio" },
  });
  const view = (await searchParams).view === "paid" ? "paid" : "unpaid";
  const supabase = await createClient();
  const [{ data: invoices }, customers, pricebook] = await Promise.all([
    supabase.from("invoices").select("id, code, name, total, due_date, paid, paid_at, paid_by, payment_note, customers(name)")
      .eq("paid", view === "paid").order(view === "paid" ? "paid_at" : "due_date", { ascending: view !== "paid" }).limit(150),
    supabase.from("customers").select("id, name").order("name"),
    supabase.from("pricebook_items").select("id, name, price").order("name"),
  ]);
  const todayStr = new Intl.DateTimeFormat("en-CA", { timeZone: shop.time_zone }).format(new Date());
  const method = (k: string | null) => (k ? (lang === "es" ? PAY_METHOD_ES[k] : PAYMENT_METHOD_LABEL[k]) ?? k : "");

  return (
    <>
      <PageHead title={T.title} />
      <details className="card mb-5">
        <summary className="cursor-pointer font-display text-lg font-semibold text-green">{T.add}</summary>
        <div className="mt-3">
          <ActionForm action={createInvoice} submit={T.make} workingLabel={C.working} resetOnOk
            textLabels={{ title: C.textForCustomer, sms: C.textFromPhone, copy: C.copy }}>
            <div className="grid gap-3 sm:grid-cols-2">
              <label><span className="label">{C.customer}</span>
                <select className="input" name="customer_id" required defaultValue="">
                  <option value="" disabled>{C.pickCustomer}</option>
                  {customers.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
              <label><span className="label">{T.name}</span><input className="input" name="name" placeholder={T.ph} required /></label>
            </div>
            {pricebook.data && pricebook.data.length > 0 && (
              <datalist id="pricebook">{pricebook.data.map((p) => <option key={p.id} value={p.name}>{money(p.price)}</option>)}</datalist>
            )}
            <div className="flex flex-col gap-2">
              <span className="label">{T.lines}</span>
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="grid grid-cols-[1fr_4.5rem_6.5rem] gap-2">
                  <input className="input" name={`line_${i}_desc`} placeholder={i === 0 ? T.line1 : T.desc} list="pricebook" />
                  <input className="input" name={`line_${i}_qty`} type="number" min="0.01" step="0.01" defaultValue="1" aria-label="Qty" />
                  <input className="input" name={`line_${i}_price`} type="number" min="0" step="0.01" placeholder="$0.00" inputMode="decimal" aria-label="Price" />
                </div>
              ))}
              <p className="muted">{T.taxNote1} {Number(shop.default_tax_rate ?? 0)}{T.taxNote2} {shop.invoice_due_days ?? 0} {T.taxNote3}</p>
            </div>
          </ActionForm>
        </div>
      </details>

      <div className="mb-4 flex gap-2">
        <Link href="/invoices" className={view === "unpaid" ? "btn-go min-h-9" : "btn-ghost min-h-9"}>{T.unpaid}</Link>
        <Link href="/invoices?view=paid" className={view === "paid" ? "btn-go min-h-9" : "btn-ghost min-h-9"}>{T.paid}</Link>
      </div>

      <div className="card">
        {(invoices?.length ?? 0) === 0 ? <Empty>{view === "paid" ? T.nonePaid : T.noneUnpaid}</Empty> : (
          <ul>
            {invoices!.map((i) => (
              <li key={i.id} className="border-b border-sand-dark py-3 last:border-b-0">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold">{i.name} <span className="muted">{i.code}</span></div>
                    <div className="muted">
                      {(i.customers as { name: string } | null)?.name ?? T.noCustomer}
                      {i.paid
                        ? ` · ${T.paidOn} ${dayLang(lang, i.paid_at, shop.time_zone)}${i.paid_by ? ` ${T.by} ${method(i.paid_by)}` : ""}${i.payment_note ? ` (${i.payment_note})` : ""}`
                        : i.due_date ? ` · ${T.due} ${new Date(i.due_date + "T12:00:00").toLocaleDateString(lang === "es" ? "es-MX" : "en-US", { month: "short", day: "numeric" })}` : ""}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-display text-lg font-semibold">{money(i.total)}</span>
                    <Badge kind={i.paid ? "paid" : "unpaid"}>{i.paid ? (lang === "es" ? "Pagada" : "Paid") : i.due_date && i.due_date < todayStr ? T.overdue : (lang === "es" ? "Sin pagar" : "Unpaid")}</Badge>
                  </div>
                </div>
                {!i.paid && (
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    <details className="rounded-lg border border-sand-dark bg-cream p-2">
                      <summary className="cursor-pointer font-semibold text-green">{T.record}</summary>
                      <ActionForm action={recordPayment} submit={T.markPaid} workingLabel={C.working} submitClass="btn-go min-h-10" className="mt-2">
                        <input type="hidden" name="id" value={i.id} />
                        <select className="input" name="method" defaultValue="cash">
                          {Object.keys(PAYMENT_METHOD_LABEL).filter((k) => k !== "online").map((k) => <option key={k} value={k}>{method(k)}</option>)}
                        </select>
                        <input className="input" name="note" placeholder={T.note} />
                      </ActionForm>
                    </details>
                    <div className="rounded-lg border border-sand-dark bg-cream p-2">
                      <ActionForm action={invoiceReminder} submit={T.remind} workingLabel={C.working} submitClass="btn-ghost min-h-10"
                        textLabels={{ title: C.textForCustomer, sms: C.textFromPhone, copy: C.copy }}>
                        <input type="hidden" name="id" value={i.id} />
                      </ActionForm>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
