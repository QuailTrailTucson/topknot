import { requireShop } from "@/lib/context";
import { createClient } from "@/lib/supabase/server";
import { Empty, PageHead } from "@/components/ui";
import { CustomerForm } from "@/components/forms";

export const metadata = { title: "Customers" };

export default async function Customers({ searchParams }: PageProps<"/customers">) {
  await requireShop();
  const q = ((await searchParams).q as string | undefined)?.trim() ?? "";
  const supabase = await createClient();
  let query = supabase.from("customers").select("*").order("name").limit(200);
  if (q) query = query.or(`name.ilike.%${q.replace(/[,%()]/g, "")}%,phone.ilike.%${q.replace(/[,%()]/g, "")}%,address.ilike.%${q.replace(/[,%()]/g, "")}%`);
  const { data: customers } = await query;

  return (
    <>
      <PageHead title="Customers" />
      <details className="card mb-5" open={(customers?.length ?? 0) === 0 && !q}>
        <summary className="cursor-pointer font-display text-lg font-semibold text-green">+ Add a customer</summary>
        <div className="mt-3"><CustomerForm /></div>
      </details>

      <form className="mb-4 flex gap-2">
        <input className="input" name="q" defaultValue={q} placeholder="Search name, phone or address" />
        <button className="btn-ghost">Search</button>
      </form>

      <div className="card">
        {(customers?.length ?? 0) === 0 ? (
          <Empty>{q ? "No customers match that." : "No customers yet."}</Empty>
        ) : (
          <ul>
            {customers!.map((c) => (
              <li key={c.id} className="border-b border-sand-dark py-3 last:border-b-0">
                <details>
                  <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2">
                    <span>
                      <span className="font-semibold">{c.name}</span>
                      <span className="muted block">{[c.phone, c.address].filter(Boolean).join(" · ") || "No contact info"}</span>
                    </span>
                    <span className="flex gap-2">
                      {c.phone && <a className="btn-ghost min-h-9 px-3" href={`tel:${c.phone}`}>Call</a>}
                      {c.phone && <a className="btn-ghost min-h-9 px-3" href={`sms:${c.phone}`}>Text</a>}
                      {c.email && <a className="btn-ghost min-h-9 px-3" href={`mailto:${c.email}`}>Email</a>}
                    </span>
                  </summary>
                  <div className="mt-3 rounded-lg bg-cream p-3">
                    <CustomerForm c={c} />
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
