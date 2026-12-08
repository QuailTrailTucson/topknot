import Link from "next/link";
import { requireShop } from "@/lib/context";
import { createClient } from "@/lib/supabase/server";
import { Badge, Empty, PageHead } from "@/components/ui";
import { ActionForm } from "@/components/action-form";
import { createInvoice, invoiceReminder, recordPayment } from "@/lib/actions/work";
import { day, money, PAYMENT_METHOD_LABEL } from "@/lib/labels";

export const metadata = { title: "Invoices" };

export default async function Invoices({ searchParams }: PageProps<"/invoices">) {
  const { shop } = await requireShop();
  const view = (await searchParams).view === "paid" ? "paid" : "unpaid";
  const supabase = await createClient();
  const [{ data: invoices }, customers, pricebook] = await Promise.all([
    supabase.from("invoices").select("id, code, name, total, due_date, paid, paid_at, paid_by, payment_note, customers(name)")
      .eq("paid", view === "paid").order(view === "paid" ? "paid_at" : "due_date", { ascending: view !== "paid" }).limit(150),
    supabase.from("customers").select("id, name").order("name"),
    supabase.from("pricebook_items").select("id, name, price").order("name"),
  ]);
  const todayStr = new Intl.DateTimeFormat("en-CA", { timeZone: shop.time_zone }).format(new Date());

  return (
    <>
      <PageHead title="Invoices" />
      <details className="card mb-5">
        <summary className="cursor-pointer font-display text-lg font-semibold text-green">+ New invoice</summary>
        <div className="mt-3">
          <ActionForm action={createInvoice} submit="Make invoice" resetOnOk>
            <div className="grid gap-3 sm:grid-cols-2">
              <label><span className="label">Customer</span>
                <select className="input" name="customer_id" required defaultValue="">
                  <option value="" disabled>Pick a customer</option>
                  {customers.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
              <label><span className="label">Invoice name</span><input className="input" name="name" placeholder="Service visit" required /></label>
            </div>
            {pricebook.data && pricebook.data.length > 0 && (
              <datalist id="pricebook">{pricebook.data.map((p) => <option key={p.id} value={p.name}>{money(p.price)}</option>)}</datalist>
            )}
            <div className="flex flex-col gap-2">
              <span className="label">Lines</span>
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="grid grid-cols-[1fr_4.5rem_6.5rem] gap-2">
                  <input className="input" name={`line_${i}_desc`} placeholder={i === 0 ? "Service visit" : "Description"} list="pricebook" />
                  <input className="input" name={`line_${i}_qty`} type="number" min="0.01" step="0.01" defaultValue="1" aria-label="Quantity" />
                  <input className="input" name={`line_${i}_price`} type="number" min="0" step="0.01" placeholder="$0.00" inputMode="decimal" aria-label="Price" />
                </div>
              ))}
              <p className="muted">Tax at {Number(shop.default_tax_rate ?? 0)}% and due in {shop.invoice_due_days ?? 0} days (change in Settings).</p>
            </div>
          </ActionForm>
        </div>
      </details>

      <div className="mb-4 flex gap-2">
        <Link href="/invoices" className={view === "unpaid" ? "btn-go min-h-9" : "btn-ghost min-h-9"}>Unpaid</Link>
        <Link href="/invoices?view=paid" className={view === "paid" ? "btn-go min-h-9" : "btn-ghost min-h-9"}>Paid</Link>
      </div>

      <div className="card">
        {(invoices?.length ?? 0) === 0 ? <Empty>{view === "paid" ? "No paid invoices yet." : "Nothing unpaid. Nice."}</Empty> : (
          <ul>
            {invoices!.map((i) => (
              <li key={i.id} className="border-b border-sand-dark py-3 last:border-b-0">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold">{i.name} <span className="muted">{i.code}</span></div>
                    <div className="muted">
                      {(i.customers as { name: string } | null)?.name ?? "No customer"}
                      {i.paid
                        ? ` · paid ${day(i.paid_at, shop.time_zone)}${i.paid_by ? ` by ${PAYMENT_METHOD_LABEL[i.paid_by]}` : ""}${i.payment_note ? ` (${i.payment_note})` : ""}`
                        : i.due_date ? ` · due ${new Date(i.due_date + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" })}` : ""}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-display text-lg font-semibold">{money(i.total)}</span>
                    <Badge kind={i.paid ? "paid" : "unpaid"}>{i.paid ? "Paid" : i.due_date && i.due_date < todayStr ? "Overdue" : "Unpaid"}</Badge>
                  </div>
                </div>
                {!i.paid && (
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    <details className="rounded-lg border border-sand-dark bg-cream p-2">
                      <summary className="cursor-pointer font-semibold text-green">Record payment</summary>
                      <ActionForm action={recordPayment} submit="Mark paid" submitClass="btn-go min-h-10" className="mt-2">
                        <input type="hidden" name="id" value={i.id} />
                        <select className="input" name="method" defaultValue="cash">
                          {Object.entries(PAYMENT_METHOD_LABEL).filter(([k]) => k !== "online").map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                        </select>
                        <input className="input" name="note" placeholder="Check #, note (optional)" />
                      </ActionForm>
                    </details>
                    <div className="rounded-lg border border-sand-dark bg-cream p-2">
                      <ActionForm action={invoiceReminder} submit="Text a reminder" submitClass="btn-ghost min-h-10">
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
