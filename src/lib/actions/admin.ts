"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/database.types";
import { friendly, num, type ActionState } from "./result";

type Enums = Database["public"]["Enums"];

// Every admin function re-checks "is admin" inside the database.
export async function adminSetStatus(_: ActionState, fd: FormData): Promise<ActionState> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_access_status", {
    p_shop: fd.get("shop") as string,
    p_status: fd.get("status") as Enums["access_status"],
  });
  if (error) return { error: friendly(error) };
  revalidatePath("/admin");
  return { ok: "Status saved." };
}

export async function adminSetTier(_: ActionState, fd: FormData): Promise<ActionState> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_tier", { p_shop: fd.get("shop") as string, p_tier: fd.get("tier") as Enums["tier"] });
  if (error) return { error: friendly(error) };
  revalidatePath("/admin");
  return { ok: "Plan changed." };
}

export async function adminSaveSettings(_: ActionState, fd: FormData): Promise<ActionState> {
  const supabase = await createClient();
  const { data: cur } = await supabase.from("app_settings").select("*").single();
  const { error } = await supabase.rpc("admin_update_settings", {
    p_stripe_on: fd.get("stripe_on") === "on",
    p_quickbooks_on: fd.get("quickbooks_on") === "on",
    p_lite_price: num(fd, "lite_price") ?? 45,
    p_pro_price: num(fd, "pro_price") ?? 150,
    p_lite_pay_link: cur?.lite_pay_link ?? "",
    p_pro_pay_link: cur?.pro_pay_link ?? "",
    p_billing_portal_link: cur?.billing_portal_link ?? "",
  });
  if (error) return { error: friendly(error) };
  revalidatePath("/admin");
  return { ok: "Saved." };
}

// Demo emails: mark that feedback was asked for (or undo).
export async function adminMarkFeedbackAsked(_: ActionState, fd: FormData): Promise<ActionState> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_mark_feedback_asked", {
    p_lead: fd.get("lead") as string,
    p_asked: fd.get("asked") === "yes",
  });
  if (error) return { error: friendly(error) };
  revalidatePath("/admin");
  return { ok: "Saved." };
}
