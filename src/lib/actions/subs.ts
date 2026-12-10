"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireShop, packHas } from "@/lib/context";
import { friendly, num, str, type ActionState } from "./result";

function touch() {
  revalidatePath("/subs");
  revalidatePath("/jobs");
}

// Add or edit a subcontractor
export async function saveSub(_: ActionState, fd: FormData): Promise<ActionState> {
  const { shop } = await requireShop();
  if (!packHas(shop.pack, "subs")) return { error: "Subs are for roofing shops." };
  const name = str(fd, "name");
  if (!name) return { error: "Add the sub's name or company." };
  const row = {
    shop_id: shop.id,
    name,
    phone: str(fd, "phone"),
    email: str(fd, "email"),
    trade: str(fd, "trade"),
    license: str(fd, "license"),
    insurance_expires: str(fd, "insurance_expires"),
    rate_note: str(fd, "rate_note"),
  };
  const supabase = await createClient();
  const id = str(fd, "id");
  const { error } = id
    ? await supabase.from("subcontractors").update(row).eq("id", id)
    : await supabase.from("subcontractors").insert(row);
  if (error) return { error: friendly(error) };
  touch();
  return { ok: id ? "Saved." : `Added ${name}.` };
}

export async function toggleSubActive(fd: FormData) {
  await requireShop();
  const supabase = await createClient();
  await supabase.from("subcontractors").update({ active: fd.get("active") === "true" }).eq("id", String(fd.get("id") ?? ""));
  touch();
}

// Flip whether a job's sub payout has been paid
export async function setSubPaid(fd: FormData) {
  await requireShop();
  const paid = fd.get("paid") === "true";
  const supabase = await createClient();
  await supabase.from("jobs").update({ sub_paid: paid, sub_paid_at: paid ? new Date().toISOString() : null }).eq("id", String(fd.get("id") ?? ""));
  touch();
}

// Change the sub or cost on one job from the Subs page
export async function setJobSub(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireShop();
  const id = str(fd, "id");
  if (!id) return { error: "Missing job." };
  const supabase = await createClient();
  const { error } = await supabase.from("jobs").update({
    subcontractor_id: str(fd, "subcontractor_id"),
    sub_cost: num(fd, "sub_cost"),
  }).eq("id", id);
  if (error) return { error: friendly(error) };
  touch();
  return { ok: "Saved." };
}
