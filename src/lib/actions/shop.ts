"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getContext } from "@/lib/context";
import type { Database } from "@/lib/database.types";
import { friendly, num, str, type ActionState } from "./result";
import { APP_URL } from "@/lib/config";

type Enums = Database["public"]["Enums"];

export async function finishPlan(_: ActionState, fd: FormData): Promise<ActionState> {
  if (fd.get("agree") !== "on") return { error: "Check the box to say you understand how billing works." };
  const plan = fd.get("plan") === "pro" ? "pro" : "lite";
  const supabase = await createClient();
  const { error } = await supabase.rpc("finish_billing_setup", { p_plan: plan, p_invoice_email: str(fd, "email") ?? "" });
  if (error) return { error: friendly(error) };
  redirect("/dashboard");
}

export async function saveShopSettings(_: ActionState, fd: FormData): Promise<ActionState> {
  const ctx = await getContext();
  if (!ctx?.canEdit) return { error: "Only the owner or office can change settings." };
  const other = str(fd, "other_pay_link");
  if (other && !/^https:\/\/\S+$/i.test(other)) return { error: "The online pay link has to start with https://" };
  const s = ctx.shop;
  const supabase = await createClient();
  const { error } = await supabase
    .from("shops")
    .update({
      name: str(fd, "name") ?? ctx.shop.name,
      short_name: str(fd, "short_name"),
      // a blank or mistyped number keeps what was there instead of wiping it
      default_tax_rate: num(fd, "default_tax_rate") ?? s.default_tax_rate ?? 0,
      invoice_due_days: num(fd, "invoice_due_days") ?? s.invoice_due_days ?? 0,
      default_job_hours: num(fd, "default_job_hours") ?? s.default_job_hours ?? 1,
      default_start_hour: num(fd, "default_start_hour") ?? s.default_start_hour ?? 8,
      default_payment: (str(fd, "default_payment") as Enums["default_payment"] | null) ?? null,
      contact_method: (str(fd, "contact_method") as Enums["contact_method"] | null) ?? "device_app",
      customer_phone: str(fd, "customer_phone"),
      customer_email: str(fd, "customer_email"),
      zelle: str(fd, "zelle"),
      cash_app: str(fd, "cash_app"),
      venmo: str(fd, "venmo"),
      other_pay_link: other,
    })
    .eq("id", ctx.shop.id);
  if (error) return { error: friendly(error) };
  revalidatePath("/", "layout");
  return { ok: "Saved." };
}

export async function toggleFeature(fd: FormData) {
  const ctx = await getContext();
  if (!ctx?.canEdit) return;
  const f = fd.get("feature") as Enums["shop_feature"];
  const off = ctx.shop.disabled_features.includes(f);
  const next = off ? ctx.shop.disabled_features.filter((x) => x !== f) : [...ctx.shop.disabled_features, f];
  const supabase = await createClient();
  await supabase.from("shops").update({ disabled_features: next }).eq("id", ctx.shop.id);
  revalidatePath("/", "layout");
}

export async function uploadLogo(_: ActionState, fd: FormData): Promise<ActionState> {
  const ctx = await getContext();
  if (!ctx?.canEdit) return { error: "Only the owner or office can change the logo." };
  const file = fd.get("logo");
  if (!(file instanceof File) || file.size === 0) return { error: "Pick an image first." };
  if (file.size > 2 * 1024 * 1024) return { error: "Keep the logo under 2 MB." };
  const ext = (file.name.split(".").pop() ?? "png").toLowerCase();
  const path = `${ctx.shop.id}/logo-${Date.now()}.${ext}`;
  const supabase = await createClient();
  const { error } = await supabase.storage.from("shop-logos").upload(path, file, { contentType: file.type, upsert: true });
  if (error) return { error: friendly(error) };
  const { data } = supabase.storage.from("shop-logos").getPublicUrl(path);
  const { error: e2 } = await supabase.from("shops").update({ logo_path: data.publicUrl }).eq("id", ctx.shop.id);
  if (e2) return { error: friendly(e2) };
  revalidatePath("/", "layout");
  return { ok: "Logo saved." };
}

export async function removeLogo() {
  const ctx = await getContext();
  if (!ctx?.canEdit) return;
  const supabase = await createClient();
  await supabase.from("shops").update({ logo_path: null }).eq("id", ctx.shop.id);
  revalidatePath("/", "layout");
}

export async function setCardPay(fd: FormData) {
  const supabase = await createClient();
  await supabase.rpc("set_online_payments", { p_on: fd.get("on") === "true" });
  revalidatePath("/settings");
}

export async function changePack(_: ActionState, fd: FormData): Promise<ActionState> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("change_my_pack", { p_pack: fd.get("pack") as Enums["pack"] });
  if (error) return { error: friendly(error) };
  revalidatePath("/", "layout");
  return { ok: "Trade changed. Your old records are still here." };
}

export async function sendFeedback(_: ActionState, fd: FormData): Promise<ActionState> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("send_feedback", { p_type: str(fd, "type") ?? "Suggest a feature", p_message: str(fd, "message") ?? "" });
  if (error) return { error: friendly(error) };
  return { ok: "Thanks. We got it and we'll reply by email." };
}

export async function setLanguage(fd: FormData) {
  const ctx = await getContext();
  if (!ctx) return;
  const supabase = await createClient();
  await supabase.from("profiles").update({ language: fd.get("lang") === "es" ? "es" : "en" }).eq("id", ctx.userId);
  revalidatePath("/", "layout");
}

export async function cancelShop(_: ActionState, fd: FormData): Promise<ActionState> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("cancel_my_shop", {
    p_reason: (str(fd, "reason") ?? "other") as Enums["cancel_reason"],
    p_switching_to: str(fd, "switching_to") ?? "",
    p_retention: str(fd, "retention") ?? "",
    p_comments: str(fd, "comments") ?? "",
  });
  if (error) return { error: friendly(error) };
  revalidatePath("/", "layout");
  if (!data) return { ok: "This is a demo shop, so nothing was cancelled." };
  return { ok: "Cancelled. Your shop stays open until the end date shown above." };
}

export async function undoCancel() {
  const supabase = await createClient();
  await supabase.rpc("undo_cancel");
  revalidatePath("/", "layout");
}

// Add a teammate: no email sending needed. Returns their login + one-time password to hand them.
export async function addTeammate(_: ActionState, fd: FormData): Promise<ActionState> {
  const ctx = await getContext();
  if (!ctx) return { error: "Sign in first." };
  const supabase = await createClient();
  const role = fd.get("role") === "office" ? "office" : "tech";
  const { data, error } = await supabase.rpc("add_teammate", {
    p_name: str(fd, "name") ?? "",
    p_email: str(fd, "email") ?? "",
    p_role: role,
  });
  if (error) return { error: friendly(error) };
  const login = data as { email: string; password: string };
  revalidatePath("/account");
  revalidatePath("/settings");
  return {
    ok: "Teammate added.",
    text: `Your Topknot login for ${ctx.shop.name}:\nGo to ${APP_URL}/login\nEmail: ${login.email}\nPassword: ${login.password}\n\nChange the password on your Account page once you're in.`,
  };
}

export async function changeMyPassword(_: ActionState, fd: FormData): Promise<ActionState> {
  const pw = (fd.get("password") as string) ?? "";
  if (pw.length < 8) return { error: "Use at least 8 characters." };
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: pw });
  if (error) return { error: friendly(error) };
  return { ok: "Password changed." };
}

export async function removeTeammate(fd: FormData) {
  const supabase = await createClient();
  await supabase.rpc("remove_teammate", { p_user: fd.get("user") as string });
  revalidatePath("/account");
}
