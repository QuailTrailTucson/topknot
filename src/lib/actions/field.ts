"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireShop } from "@/lib/context";
import { VISIT_FIELDS } from "@/lib/packs";
import { smsLink } from "@/lib/labels";
import { friendly, localToIso, num, str, type ActionState } from "./result";

// Log a visit (records page / job screen). If a plan is picked, finishes the recurring visit too.
export async function logVisit(_: ActionState, fd: FormData): Promise<ActionState> {
  const { shop } = await requireShop();
  const customer = str(fd, "customer_id");
  if (!customer) return { error: "Pick a customer." };

  const details: Record<string, string | number> = {};
  for (const f of VISIT_FIELDS[shop.pack] ?? []) {
    const v = f.kind === "number" ? num(fd, `f_${f.key}`) : str(fd, `f_${f.key}`);
    if (v !== null) details[f.key] = v;
  }

  const supabase = await createClient();
  const { data: rec, error } = await supabase
    .from("service_records")
    .insert({
      shop_id: shop.id,
      customer_id: customer,
      technician_id: str(fd, "technician_id"),
      plan_id: str(fd, "plan_id"),
      job_id: str(fd, "job_id"),
      notes: str(fd, "notes"),
      work: str(fd, "work"),
      details,
    })
    .select("id, plan_id")
    .single();
  if (error) return { error: friendly(error) };
  revalidatePath("/records");

  if (rec.plan_id) {
    const { data, error: e2 } = await supabase.rpc("complete_recurring_visit", { p_record: rec.id });
    if (e2) return { error: friendly(e2) };
    const r = data as { body?: string };
    revalidatePath("/invoices");
    revalidatePath("/routes");
    const { data: cust } = await supabase.from("customers").select("phone").eq("id", customer).single();
    return { ok: "Visit logged. Invoice made and next visit scheduled.", text: r.body, sms: r.body ? smsLink(cust?.phone, r.body) : undefined };
  }
  return { ok: "Visit logged." };
}

// Routes: add or edit a recurring plan
export async function savePlan(_: ActionState, fd: FormData): Promise<ActionState> {
  const { shop } = await requireShop();
  const name = str(fd, "name");
  const customer = str(fd, "customer_id");
  const tech = str(fd, "technician_id");
  const interval = num(fd, "interval_days");
  const price = num(fd, "price") ?? 0;
  const nextDue = str(fd, "next_due");
  const hour = num(fd, "start_hour") ?? shop.default_start_hour ?? 8;
  if (!name || !customer) return { error: "Pick a customer and name the plan." };
  if (!tech) return { error: "Routes need a tech." };
  if (!interval || interval <= 0) return { error: "How many days between visits?" };
  if (!nextDue) return { error: "Pick the next visit day." };
  if (price < 0) return { error: "Price can't be negative." };

  const row = { shop_id: shop.id, name, customer_id: customer, technician_id: tech, interval_days: interval, price, next_due: nextDue, start_hour: hour };
  const supabase = await createClient();
  const id = str(fd, "id");
  const { error } = id ? await supabase.from("recurring_plans").update(row).eq("id", id) : await supabase.from("recurring_plans").insert(row);
  if (error) return { error: friendly(error) };
  revalidatePath("/routes");
  return { ok: id ? "Plan saved." : "Plan added. Jobs will schedule themselves." };
}

export async function togglePlanPaused(fd: FormData) {
  await requireShop();
  const supabase = await createClient();
  await supabase.from("recurring_plans").update({ paused: fd.get("paused") === "true" }).eq("id", fd.get("id") as string);
  revalidatePath("/routes");
}

export async function skipStop(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireShop();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("skip_stop", {
    p_plan: fd.get("id") as string,
    p_reason: str(fd, "reason") ?? "other",
    p_note: str(fd, "note") ?? "",
    p_reschedule_to: str(fd, "reschedule_to") ?? "",
  });
  if (error) return { error: friendly(error) };
  revalidatePath("/routes");
  revalidatePath("/jobs");
  const r = data as { body?: string };
  return { ok: "Stop skipped and rescheduled.", text: r?.body };
}

// Pricebook
export async function savePricebookItem(_: ActionState, fd: FormData): Promise<ActionState> {
  const { shop } = await requireShop();
  const name = str(fd, "name");
  const price = num(fd, "price");
  const cost = num(fd, "cost");
  if (!name || price === null) return { error: "Name it and give it a price." };
  if (price < 0 || (cost !== null && cost < 0)) return { error: "No negative numbers." };
  const supabase = await createClient();
  const id = str(fd, "id");
  const row = { shop_id: shop.id, name, price, cost, category: str(fd, "category"), item_type: (str(fd, "item_type") ?? null) as never };
  const { error } = id ? await supabase.from("pricebook_items").update(row).eq("id", id) : await supabase.from("pricebook_items").insert(row);
  if (error) return { error: friendly(error) };
  revalidatePath("/pricebook");
  return { ok: "Saved." };
}

export async function deletePricebookItem(fd: FormData) {
  await requireShop();
  const supabase = await createClient();
  await supabase.from("pricebook_items").delete().eq("id", fd.get("id") as string);
  revalidatePath("/pricebook");
}

// Memberships
export async function saveMembershipPlan(_: ActionState, fd: FormData): Promise<ActionState> {
  const { shop } = await requireShop();
  const name = str(fd, "name");
  const price = num(fd, "price");
  if (!name || price === null || price < 0) return { error: "Name the plan and give it a price." };
  const supabase = await createClient();
  const { error } = await supabase.from("membership_plans").insert({ shop_id: shop.id, name, price, perks: str(fd, "perks"), visits: str(fd, "visits") });
  if (error) return { error: friendly(error) };
  revalidatePath("/memberships");
  return { ok: "Plan added." };
}

export async function addMember(_: ActionState, fd: FormData): Promise<ActionState> {
  const { shop } = await requireShop();
  const customer = str(fd, "customer_id");
  const plan = str(fd, "plan_id");
  if (!customer || !plan) return { error: "Pick a customer and a plan." };
  const supabase = await createClient();
  const { error } = await supabase.from("memberships").insert({ shop_id: shop.id, customer_id: customer, plan_id: plan, renews_on: str(fd, "renews_on") });
  if (error) return { error: friendly(error) };
  revalidatePath("/memberships");
  return { ok: "Member added." };
}

// Seasons (lighting). Saving a season with a takedown date also books the takedown job.
export async function saveSeason(_: ActionState, fd: FormData): Promise<ActionState> {
  const { shop } = await requireShop();
  const customer = str(fd, "customer_id");
  if (!customer) return { error: "Pick a customer." };
  const takedown = str(fd, "takedown_on");
  const supabase = await createClient();
  const { error } = await supabase.from("seasons").insert({
    shop_id: shop.id, customer_id: customer,
    install_on: str(fd, "install_on"), takedown_on: takedown,
    roofline: str(fd, "roofline"), storage: str(fd, "storage"),
  });
  if (error) return { error: friendly(error) };
  if (takedown) {
    const hour = String(shop.default_start_hour ?? 8).padStart(2, "0");
    const { error: jobErr } = await supabase.from("jobs").insert({
      shop_id: shop.id,
      name: "Light takedown",
      customer_id: customer,
      status: "scheduled",
      start_at: localToIso(`${takedown}T${hour}:00`, shop.time_zone),
      duration_hours: Number(shop.default_job_hours ?? 1),
      total: 0,
    });
    if (jobErr) {
      revalidatePath("/seasons");
      return { error: `Season added, but the takedown job didn't book (${friendly(jobErr)}). Book it on Jobs.` };
    }
    revalidatePath("/jobs");
    revalidatePath("/dashboard");
  }
  revalidatePath("/seasons");
  return { ok: takedown ? "Season added and the takedown job is booked." : "Season added." };
}

export async function markRebooked(fd: FormData) {
  await requireShop();
  const supabase = await createClient();
  await supabase.from("seasons").update({ rebooked: true }).eq("id", fd.get("id") as string);
  revalidatePath("/seasons");
}
