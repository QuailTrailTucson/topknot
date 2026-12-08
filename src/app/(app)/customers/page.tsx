import { requireShop } from "@/lib/context";
import { createClient } from "@/lib/supabase/server";
import { Empty, PageHead } from "@/components/ui";
import { CustomerForm } from "@/components/forms";
import { chrome, pick } from "@/lib/i18n";

export const metadata = { title: "Customers" };

export default async function Customers({ searchParams }: PageProps<"/customers">) {
  const { profile } = await requireShop();
  const lang = profile.language;
  const C = chrome(lang);
  const T = pick(lang, {
    en: { title: "Customers", add: "+ Add a customer", ph: "Search name, phone or address", none: "No customers yet.", noMatch: "No customers match that.", noContact: "No contact info" },
    es: { title: "Clientes", add: "+ Agregar cliente", ph: "Busca nombre, teléfono o dirección", none: "Todavía no hay clientes.", noMatch: "Ningún cliente coincide.", noContact: "Sin datos de contacto" },
  });
  const q = ((await searchParams).q as string | undefined)?.trim() ?? "";
  const supabase = await createClient();
  let query = supabase.from("customers").select("*").order("name").limit(200);
  if (q) query = query.or(`name.ilike.%${q.replace(/[,%()]/g, "")}%,phone.ilike.%${q.replace(/[,%()]/g, "")}%,address.ilike.%${q.replace(/[,%()]/g, "")}%`);
  const { data: customers } = await query;

  return (
    <>
      <PageHead title={T.title} />
      <details className="card mb-5" open={(customers?.length ?? 0) === 0 && !q}>
        <summary className="cursor-pointer font-display text-lg font-semibold text-green">{T.add}</summary>
        <div className="mt-3"><CustomerForm lang={lang} /></div>
      </details>

      <form className="mb-4 flex gap-2">
        <input className="input" name="q" defaultValue={q} placeholder={T.ph} />
        <button className="btn-ghost">{C.search}</button>
      </form>

      <div className="card">
        {(customers?.length ?? 0) === 0 ? (
          <Empty>{q ? T.noMatch : T.none}</Empty>
        ) : (
          <ul>
            {customers!.map((c) => (
              <li key={c.id} className="border-b border-sand-dark py-3 last:border-b-0">
                <details>
                  <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2">
                    <span>
                      <span className="font-semibold">{c.name}</span>
                      <span className="muted block">{[c.phone, c.address].filter(Boolean).join(" · ") || T.noContact}</span>
                    </span>
                    <span className="flex gap-2">
                      {c.phone && <a className="btn-ghost min-h-9 px-3" href={`tel:${c.phone}`}>{C.call}</a>}
                      {c.phone && <a className="btn-ghost min-h-9 px-3" href={`sms:${c.phone}`}>{C.text}</a>}
                      {c.email && <a className="btn-ghost min-h-9 px-3" href={`mailto:${c.email}`}>{C.email}</a>}
                    </span>
                  </summary>
                  <div className="mt-3 rounded-lg bg-cream p-3">
                    <CustomerForm lang={lang} c={c} />
                  </div>
                </details>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
