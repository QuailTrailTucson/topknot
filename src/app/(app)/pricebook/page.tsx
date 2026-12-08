import { redirect } from "next/navigation";
import { requireShop, featureOn } from "@/lib/context";
import { createClient } from "@/lib/supabase/server";
import { Empty, PageHead } from "@/components/ui";
import { ActionForm } from "@/components/action-form";
import { deletePricebookItem, savePricebookItem } from "@/lib/actions/field";
import { money } from "@/lib/labels";

export const metadata = { title: "Pricebook" };

export default async function Pricebook() {
  const { shop } = await requireShop();
  if (!featureOn(shop, "pricebook")) redirect("/dashboard");
  const supabase = await createClient();
  const { data: items } = await supabase.from("pricebook_items").select("*").order("category").order("name");

  return (
    <>
      <PageHead title="Pricebook" eyebrow="Your saved prices for quick invoices" />
      <details className="card mb-5">
        <summary className="cursor-pointer font-display text-lg font-semibold text-green">+ Add an item</summary>
        <div className="mt-3">
          <ActionForm action={savePricebookItem} submit="Add item" resetOnOk>
            <div className="grid gap-3 sm:grid-cols-2">
              <label><span className="label">Name</span><input className="input" name="name" placeholder="Service call" required /></label>
              <label><span className="label">Category (optional)</span><input className="input" name="category" /></label>
              <label><span className="label">Type</span>
                <select className="input" name="item_type" defaultValue="task">
                  <option value="fee">Fee</option><option value="task">Task</option><option value="material">Material</option>
                </select>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label><span className="label">Price ($)</span><input className="input" type="number" name="price" min="0" step="0.01" required /></label>
                <label><span className="label">Your cost ($)</span><input className="input" type="number" name="cost" min="0" step="0.01" /></label>
              </div>
            </div>
          </ActionForm>
        </div>
      </details>
      <div className="card">
        {(items?.length ?? 0) === 0 ? <Empty>Nothing in the pricebook yet.</Empty> : (
          <ul>
            {items!.map((i) => (
              <li key={i.id} className="table-row">
                <span><b>{i.name}</b><span className="muted"> {[i.category, i.item_type].filter(Boolean).join(" · ")}</span></span>
                <span className="flex items-center gap-3">
                  <span className="font-semibold">{money(i.price)}</span>
                  <form action={deletePricebookItem}><input type="hidden" name="id" value={i.id} /><button className="btn-danger min-h-9" >Remove</button></form>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
