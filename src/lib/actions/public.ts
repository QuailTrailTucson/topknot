"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/database.types";
import { friendly, localToIso, str, type ActionState } from "./result";

// Open a throwaway demo shop and sign the visitor into it.
export async function openDemo(_: ActionState, fd: FormData): Promise<ActionState> {
  const supabase = await createClient();
  const pack = str(fd, "pack");
  if (!pack) return { error: "Pick your trade first." };
  const es = str(fd, "lang") === "es";
  const email = str(fd, "email")?.toLowerCase() ?? "";
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return { error: es ? "Pon un correo de verdad." : "Enter a real email address." };
  }
  const { data: me } = await supabase.auth.getClaims();
  if (me?.claims) await supabase.auth.signOut();
  const { data, error } = await supabase.rpc("open_demo", { p_pack: pack as Database["public"]["Enums"]["pack"] });
  if (error) return { error: friendly(error) };
  const login = data as { email: string; password: string };
  const { data: signedIn, error: signInErr } = await supabase.auth.signInWithPassword(login);
  if (signInErr) return { error: "The demo shop was made but sign-in hiccuped. Try again." };
  // Log the email for feedback follow-up. Never blocks the demo if it fails.
  await supabase.rpc("record_demo_lead", { p_email: email, p_lang: es ? "es" : "en" });
  // Keep the visitor's language inside the demo shop
  if (es && signedIn.user) {
    await supabase.from("profiles").update({ language: "es" }).eq("id", signedIn.user.id);
  }
  redirect("/dashboard");
}

// Public booking form. The picked time is read in the shop's own time zone.
export async function submitBooking(_: ActionState, fd: FormData): Promise<ActionState> {
  const supabase = await createClient();
  const shopId = String(fd.get("shop") ?? "");
  const { data: info } = await supabase.rpc("get_booking_shop", { p_shop: shopId });
  const tz = (info as { time_zone?: string } | null)?.time_zone || "America/Phoenix";
  const { error } = await supabase.rpc("submit_booking", {
    p_shop: shopId,
    p_name: str(fd, "name") ?? "",
    p_phone: str(fd, "phone") ?? "",
    p_email: str(fd, "email") ?? "",
    p_address: str(fd, "address") ?? "",
    p_details: str(fd, "details") ?? "",
    p_start: localToIso(str(fd, "start_at"), tz) ?? "",
  });
  if (error) return { error: friendly(error) };
  return { ok: str(fd, "lang") === "es" ? "¡Agendado! El negocio te confirma pronto." : "Booked! The shop will confirm with you shortly." };
}

// Customer picks Good/Better/Best from the estimate link. The database checks the token.
export async function chooseOption(_: ActionState, fd: FormData): Promise<ActionState> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("choose_estimate_option", {
    p_token: String(fd.get("token") ?? ""),
    p_option: fd.get("option") as Database["public"]["Enums"]["estimate_option"],
  });
  if (error) return { error: friendly(error) };
  revalidatePath("/review_estimate");
  return { ok: fd.get("lang") === "es" ? "Listo. ¡Gracias!" : "Got it. Thanks!" };
}
