"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireShop } from "@/lib/context";
import { friendly, type ActionState } from "./result";

export type ImportRow = { name: string; phone?: string | null; email?: string | null; address?: string | null };

const MAX_ROWS = 2000;
const CHUNK = 500;

// "Bring your customers": bulk insert rows the browser mapped from a Jobber /
// Housecall Pro / QuickBooks / spreadsheet CSV. Owner only, like Bubble had it.
export async function importCustomers(rows: ImportRow[]): Promise<ActionState> {
  const { shop, isOwner } = await requireShop();
  if (!isOwner) return { error: "Only the owner can import customers." };
  if (!Array.isArray(rows) || rows.length === 0) return { error: "Nothing to import." };
  if (rows.length > MAX_ROWS) return { error: `That's over ${MAX_ROWS} rows. Split the file and import in parts.` };

  const clean = rows
    .map((r) => ({
      shop_id: shop.id,
      name: String(r.name ?? "").trim().slice(0, 200),
      phone: r.phone ? String(r.phone).trim().slice(0, 50) : null,
      email: r.email ? String(r.email).trim().slice(0, 200) : null,
      address: r.address ? String(r.address).trim().slice(0, 400) : null,
    }))
    .filter((r) => r.name.length > 0);
  if (clean.length === 0) return { error: "No rows had a name. Check the file's columns." };

  const supabase = await createClient();
  let imported = 0;
  for (let i = 0; i < clean.length; i += CHUNK) {
    const { error } = await supabase.from("customers").insert(clean.slice(i, i + CHUNK));
    if (error) {
      return imported > 0
        ? { error: `${imported} imported, then it stopped: ${friendly(error)}` }
        : { error: friendly(error) };
    }
    imported += Math.min(CHUNK, clean.length - i);
  }
  revalidatePath("/customers");
  revalidatePath("/dashboard");
  return { ok: `${imported} customer${imported === 1 ? "" : "s"} imported.` };
}
