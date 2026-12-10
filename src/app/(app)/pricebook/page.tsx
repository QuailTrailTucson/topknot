import { redirect } from "next/navigation";
import { requireShop, featureOn } from "@/lib/context";
import { createClient } from "@/lib/supabase/server";
import { Empty, PageHead } from "@/components/ui";
import { ActionForm } from "@/components/action-form";
import { deletePricebookItem, savePricebookItem } from "@/lib/actions/field";
import { money } from "@/lib/labels";
import { chrome, pick, ITEM_TYPE_ES } from "@/lib/i18n";

export const metadata = { title: "Pricebook" };

export default async function Pricebook() {
  const { shop, profile, canEdit } = await requireShop();
  if (!featureOn(shop, "pricebook")) redirect("/dashboard");
  const lang = profile.language;
  const C = chrome(lang);
  const T = pick(lang, {
    en: { title: "Pricebook", eyebrow: "Your saved prices for quick invoices", add: "+ Add an item", addBtn: "Add item",
      name: "Name", ph: "Service call", category: "Category (optional)", type: "Type",
      fee: "Fee", task: "Task", material: "Material", price: "Price ($)", cost: "Your cost ($)",
      none: "Nothing in the pricebook yet.", remove: "Remove" },
    es: { title: "Lista de precios", eyebrow: "Tus precios guardados para facturar rápido", add: "+ Agregar artículo", addBtn: "Agregar",
      name: "Nombre", ph: "Visita de servicio", category: "Categoría (opcional)", type: "Tipo",
      fee: "Cargo", task: "Servicio", material: "Material", price: "Precio ($)", cost: "Tu costo ($)",
      none: "Todavía no hay nada en la lista de precios.", remove: "Quitar" },
  });
  const supabase = await createClient();
  const { data: items } = await supabase.from("pricebook_items").select("*").order("category").order("name");
  const typeLabel = (t: string | null) => (t ? (lang === "es" ? ITEM_TYPE_ES[t] ?? t : t) : null);

  return (
    <>
      <PageHead title={T.title} eyebrow={T.eyebrow} />
      {canEdit && (
      <details className="card mb-5">
        <summary className="cursor-pointer font-display text-lg font-semibold text-green">{T.add}</summary>
        <div className="mt-3">
          <ActionForm action={savePricebookItem} submit={T.addBtn} workingLabel={C.working} resetOnOk>
            <div className="grid gap-3 sm:grid-cols-2">
              <label><span className="label">{T.name}</span><input className="input" name="name" placeholder={T.ph} required /></label>
              <label><span className="label">{T.category}</span><input className="input" name="category" /></label>
              <label><span className="label">{T.type}</span>
                <select className="input" name="item_type" defaultValue="task">
                  <option value="fee">{T.fee}</option><option value="task">{T.task}</option><option value="material">{T.material}</option>
                </select>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label><span className="label">{T.price}</span><input className="input" type="number" name="price" min="0" step="0.01" required /></label>
                <label><span className="label">{T.cost}</span><input className="input" type="number" name="cost" min="0" step="0.01" /></label>
              </div>
            </div>
          </ActionForm>
        </div>
      </details>
      )}
      <div className="card">
        {(items?.length ?? 0) === 0 ? <Empty>{T.none}</Empty> : (
          <ul>
            {items!.map((i) => (
              <li key={i.id} className="table-row">
                <span><b>{i.name}</b><span className="muted"> {[i.category, typeLabel(i.item_type)].filter(Boolean).join(" · ")}</span></span>
                <span className="flex items-center gap-3">
                  <span className="font-semibold">{money(i.price)}</span>
                  {canEdit && <form action={deletePricebookItem}><input type="hidden" name="id" value={i.id} /><button className="btn-danger min-h-9" >{T.remove}</button></form>}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
