import { BrandBand, Narrow } from "@/components/brand-band";
import { createClient } from "@/lib/supabase/server";
import { money } from "@/lib/labels";

export const metadata = { title: "Pay your invoice", robots: { index: false } };

type Inv = {
  code: string; name: string; total: number; paid: boolean; shop_name: string; shop_logo: string | null; card_pay: boolean;
  customer_phone: string | null; customer_email: string | null; zelle: string | null; cash_app: string | null; venmo: string | null; other_pay_link: string | null;
};

// Public page from the text link. Shows only the amount and the shop's ways to pay. No customer details.
export default async function PayInvoice({ searchParams }: PageProps<"/pay_invoice">) {
  const sp = await searchParams;
  const token = typeof sp.token === "string" ? sp.token : "";
  const es = sp.lang === "es";
  const supabase = await createClient();
  const { data } = token ? await supabase.rpc("get_invoice_for_payment", { p_token: token }) : { data: null };
  const inv = data as Inv | null;

  const ways: [string, string][] = inv
    ? ([
        ["Zelle", inv.zelle],
        ["Cash App", inv.cash_app],
        ["Venmo", inv.venmo],
        [es ? "Paga en línea" : "Pay online", inv.other_pay_link],
        [es ? "Llama o manda texto" : "Call or text", inv.customer_phone],
        [es ? "Correo" : "Email", inv.customer_email],
      ].filter(([, v]) => v) as [string, string][])
    : [];

  return (
    <>
      <BrandBand logo={inv?.shop_logo} href={`/pay_invoice?token=${token}${es ? "&lang=es" : ""}`} lang={es ? "es" : "en"} />
      <Narrow>
        {!inv ? (
          <>
            <h1 className="mb-2">{es ? "No encontramos esta factura" : "We couldn't find that invoice"}</h1>
            <p>{es ? "Revisa el enlace o comunícate con la empresa." : "Check the link, or reach out to the shop that sent it."}</p>
          </>
        ) : (
          <>
            <div className="eyebrow mb-1">{inv.shop_name}</div>
            <h1 className="mb-1">{inv.name}</h1>
            <p className="muted mb-4">{es ? "Factura" : "Invoice"} {inv.code}</p>
            <div className="card mb-4 flex items-center justify-between">
              <span className="font-display text-lg">{es ? "Total" : "Total"}</span>
              <span className="font-display text-3xl font-semibold">{money(inv.total)}</span>
            </div>
            {inv.paid ? (
              <p className="rounded-lg bg-green-tint p-4 text-lg font-semibold text-green">{es ? "Pagada. ¡Gracias!" : "Paid. Thank you!"}</p>
            ) : (
              <>
                <p className="mb-3">
                  {es
                    ? `Por favor paga a ${inv.shop_name} directamente, como siempre les pagas. ¿Preguntas sobre esta factura? Comunícate con ellos.`
                    : `Please pay ${inv.shop_name} directly, the way you usually pay them. Questions about this bill? Reach out to them.`}
                </p>
                {ways.length > 0 && (
                  <div className="card">
                    <div className="eyebrow mb-2">{es ? `Formas de pagar o contactar a ${inv.shop_name}` : `Ways to pay or reach ${inv.shop_name}`}</div>
                    <ul className="flex flex-col gap-1.5">
                      {ways.map(([k, v]) => (
                        <li key={k}><b>{k}:</b>{" "}
                          {k.startsWith("Pay") || k.startsWith("Paga") ? <a className="link break-all" href={v}>{v}</a>
                            : k.startsWith("Call") || k.startsWith("Llama") ? <a className="link" href={`tel:${v}`}>{v}</a>
                            : k === "Email" || k === "Correo" ? <a className="link" href={`mailto:${v}`}>{v}</a> : v}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
            )}
          </>
        )}
        <p className="muted mt-8 text-center text-xs">Sent with Topknot</p>
      </Narrow>
    </>
  );
}
