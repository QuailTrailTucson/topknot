"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireShop } from "@/lib/context";
import { smsLink } from "@/lib/labels";
import type { Database } from "@/lib/database.types";
import { friendly, localToIso, num, str, type ActionState } from "./result";

type Enums = Database["public"]["Enums"];

// ---------- Customers ----------
export async function saveCustomer(_: ActionState, fd: FormData): Promise<ActionState> {
  const { shop } = await requireShop();
  const name = str(fd, "name");
  if (!name) return { error: "Add the customer's name." };
  const row = {
    shop_id: shop.id,
    name,
    phone: str(fd, "phone"),
    email: str(fd, "email"),
    address: str(fd, "address"),
    property: str(fd, "property"),
    gate: str(fd, "gate"),
    pets: str(fd, "pets"),
    equipment: str(fd, "equipment"),
    lead_source: (str(fd, "lead_source") as Enums["lead_source"] | null) ?? null,
  };
  const supabase = await createClient();
  const id = str(fd, "id");
  const { error } = id
    ? await supabase.from("customers").update(row).eq("id", id)
    : await supabase.from("customers").insert(row);
  if (error) return { error: friendly(error) };
  revalidatePath("/customers");
  return { ok: id ? "Saved." : `Added ${name}.` };
}

// ---------- Jobs ----------
export async function saveJob(_: ActionState, fd: FormData): Promise<ActionState> {
  const { shop } = await requireShop();
  const name = str(fd, "name");
  const duration = num(fd, "duration_hours") ?? Number(shop.default_job_hours ?? 1);
  const total = num(fd, "total") ?? 0;
  if (!name) return { error: "Give the job a name (like \"AC tune-up\")." };
  if (duration <= 0) return { error: "Job length has to be more than 0 hours." };
  if (total < 0) return { error: "Job total can't be negative." };
  const technician = str(fd, "technician_id");
  const row = {
    shop_id: shop.id,
    name,
    customer_id: str(fd, "customer_id"),
    technician_id: technician,
    job_type_id: str(fd, "job_type_id"),
    start_at: localToIso(str(fd, "start_at"), shop.time_zone),
    duration_hours: duration,
    total,
    subcontractor_id: str(fd, "subcontractor_id"),
    sub_cost: num(fd, "sub_cost"),
  };
  const supabase = await createClient();
  const id = str(fd, "id");
  const { error } = id
    ? await supabase.from("jobs").update(row).eq("id", id)
    : await supabase.from("jobs").insert({ ...row, status: technician ? "dispatched" : "scheduled" });
  if (error) return { error: friendly(error) };
  revalidatePath("/jobs");
  revalidatePath("/dashboard");
  return { ok: id ? "Job saved." : "Job booked." };
}

// Dispatch → On my way → Start job → Complete job. Completing makes the invoice and the text.
export async function advanceJob(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireShop();
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("advance_job", { p_job: fd.get("id") as string });
  if (error) return { error: friendly(error) };
  revalidatePath("/jobs");
  revalidatePath("/dashboard");
  revalidatePath("/invoices");
  const r = data as { status: string; created?: boolean; body?: string; customer_phone?: string | null };
  if (r.status === "completed" && r.created && r.body) {
    return { ok: "Job complete. Invoice made.", text: r.body, sms: smsLink(r.customer_phone, r.body) };
  }
  return { ok: "Updated." };
}

export async function assignTech(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireShop();
  const tech = str(fd, "technician_id");
  if (!tech) return { error: "Pick a tech." };
  const supabase = await createClient();
  const { error } = await supabase.from("jobs").update({ technician_id: tech }).eq("id", fd.get("id") as string);
  if (error) return { error: friendly(error) };
  revalidatePath("/jobs");
  revalidatePath("/dashboard");
  return { ok: "Assigned." };
}

export async function addTechnician(_: ActionState, fd: FormData): Promise<ActionState> {
  const { shop } = await requireShop();
  const name = str(fd, "name");
  if (!name) return { error: "Add the tech's name." };
  const supabase = await createClient();
  const { error } = await supabase.from("technicians").insert({ shop_id: shop.id, name, trade: str(fd, "trade"), license: str(fd, "license") });
  if (error) return { error: friendly(error) };
  revalidatePath("/settings");
  revalidatePath("/jobs");
  return { ok: `Added ${name}.` };
}

export async function addJobType(_: ActionState, fd: FormData): Promise<ActionState> {
  const { shop } = await requireShop();
  const name = str(fd, "name");
  if (!name) return { error: "Name the job type." };
  const supabase = await createClient();
  const { error } = await supabase.from("job_types").insert({ shop_id: shop.id, name });
  if (error) return { error: friendly(error) };
  revalidatePath("/settings");
  return { ok: "Added." };
}

// ---------- Estimates ----------
export async function saveEstimate(_: ActionState, fd: FormData): Promise<ActionState> {
  const { shop } = await requireShop();
  const name = str(fd, "name");
  const customer = str(fd, "customer_id");
  if (!name || !customer) return { error: "Pick a customer and name the estimate." };
  const prices = ["good", "better", "best"].map((k) => num(fd, `${k}_price`));
  if (prices.every((p) => p === null)) return { error: "Add at least one option with a price." };
  if (prices.some((p) => p !== null && p < 0)) return { error: "Prices can't be negative." };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("estimates")
    .insert({
      shop_id: shop.id,
      name,
      customer_id: customer,
      technician_id: str(fd, "technician_id"),
      good_description: str(fd, "good_description"), good_price: prices[0],
      better_description: str(fd, "better_description"), better_price: prices[1],
      best_description: str(fd, "best_description"), best_price: prices[2],
    })
    .select("id, customers(phone)")
    .single();
  if (error) return { error: friendly(error) };
  revalidatePath("/estimates");
  const { data: text } = await supabase.rpc("estimate_text", { p_estimate: data.id });
  const phone = (data.customers as { phone: string | null } | null)?.phone;
  return { ok: "Estimate saved.", text: text ?? undefined, sms: text ? smsLink(phone, text) : undefined };
}

export async function markEstimate(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireShop();
  const supabase = await createClient();
  const status = fd.get("status") as Enums["estimate_status"];
  const { error } = await supabase.rpc("mark_estimate", {
    p_estimate: fd.get("id") as string,
    p_status: status,
    p_option: (fd.get("option") as Enums["estimate_option"]) || undefined,
  });
  if (error) return { error: friendly(error) };
  revalidatePath("/estimates");
  return { ok: status === "sold" ? "Marked sold." : status === "lost" ? "Marked lost." : "Reopened." };
}

// Log a follow-up on an estimate (count, method, note) and hand back the options
// text so it can be re-sent from the phone.
export async function logFollowup(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireShop();
  const id = str(fd, "id");
  if (!id) return { error: "Missing estimate." };
  const method = (str(fd, "method") ?? "call") as Enums["followup_method"];
  const supabase = await createClient();
  const { data: est, error: readErr } = await supabase
    .from("estimates").select("followup_count, customers(phone)").eq("id", id).single();
  if (readErr) return { error: friendly(readErr) };
  const { error } = await supabase
    .from("estimates")
    .update({ followup_count: (est.followup_count ?? 0) + 1, followup_method: method, followup_note: str(fd, "note") })
    .eq("id", id);
  if (error) return { error: friendly(error) };
  revalidatePath("/estimates");
  const { data: text } = await supabase.rpc("estimate_text", { p_estimate: id });
  const phone = (est.customers as { phone: string | null } | null)?.phone;
  return { ok: "Follow-up logged.", text: text ?? undefined, sms: text ? smsLink(phone, text) : undefined };
}

export async function bookFromEstimate(_: ActionState, fd: FormData): Promise<ActionState> {
  const { shop } = await requireShop();
  const start = localToIso(str(fd, "start_at"), shop.time_zone);
  if (!start) return { error: "Pick a day and time." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("book_job_from_estimate", {
    p_estimate: fd.get("id") as string,
    p_start: start,
    p_technician: str(fd, "technician_id") ?? undefined,
  });
  if (error) return { error: friendly(error) };
  revalidatePath("/estimates");
  revalidatePath("/jobs");
  return { ok: "Job booked." };
}

// ---------- Invoices ----------
export async function createInvoice(_: ActionState, fd: FormData): Promise<ActionState> {
  const { shop } = await requireShop();
  const customer = str(fd, "customer_id");
  const name = str(fd, "name");
  if (!customer || !name) return { error: "Pick a customer and name the invoice." };

  // Up to 6 lines: description, qty, price
  const lines: { description: string; quantity: number; price: number }[] = [];
  for (let i = 0; i < 6; i++) {
    const d = str(fd, `line_${i}_desc`);
    const q = num(fd, `line_${i}_qty`) ?? 1;
    const p = num(fd, `line_${i}_price`);
    if (d && p !== null) {
      if (q <= 0 || p < 0) return { error: `Line ${i + 1}: quantity must be more than 0 and price can't be negative.` };
      lines.push({ description: d, quantity: q, price: p });
    }
  }
  if (lines.length === 0) return { error: "Add at least one line with a price." };

  const subtotal = lines.reduce((s, l) => s + l.quantity * l.price, 0);
  const tax = Math.round(subtotal * Number(shop.default_tax_rate ?? 0)) / 100;
  const due = new Date(Date.now() + Number(shop.invoice_due_days ?? 0) * 86400000).toISOString().slice(0, 10);

  const supabase = await createClient();
  const { data: inv, error } = await supabase
    .from("invoices")
    .insert({ shop_id: shop.id, customer_id: customer, name, subtotal, tax, total: subtotal + tax, due_date: due })
    .select("id, customers(phone)")
    .single();
  if (error) return { error: friendly(error) };
  const { error: lineErr } = await supabase.from("line_items").insert(lines.map((l) => ({ ...l, shop_id: shop.id, invoice_id: inv.id })));
  if (lineErr) return { error: friendly(lineErr) };

  revalidatePath("/invoices");
  revalidatePath("/dashboard");
  const { data: text } = await supabase.rpc("invoice_text", { p_invoice: inv.id, p_reminder: false });
  const phone = (inv.customers as { phone: string | null } | null)?.phone;
  return { ok: "Invoice made.", text: text ?? undefined, sms: text ? smsLink(phone, text) : undefined };
}

export async function recordPayment(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireShop();
  const supabase = await createClient();
  const { error } = await supabase.rpc("record_payment", {
    p_invoice: fd.get("id") as string,
    p_method: (fd.get("method") as Enums["payment_method"]) || "other",
    p_note: str(fd, "note") ?? undefined,
  });
  if (error) return { error: friendly(error) };
  revalidatePath("/invoices");
  revalidatePath("/dashboard");
  return { ok: "Marked paid." };
}

export async function invoiceReminder(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireShop();
  const supabase = await createClient();
  const id = fd.get("id") as string;
  const { data: text, error } = await supabase.rpc("invoice_text", { p_invoice: id, p_reminder: true });
  if (error || !text) return { error: friendly(error) };
  const { data: inv } = await supabase.from("invoices").select("customers(phone)").eq("id", id).single();
  const phone = (inv?.customers as { phone: string | null } | null)?.phone;
  return { text, sms: smsLink(phone, text) };
}
