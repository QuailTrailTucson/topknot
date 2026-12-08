"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { friendly, str, type ActionState } from "./result";

async function origin() {
  const h = await headers();
  return h.get("origin") ?? `https://${h.get("host")}`;
}

export async function logIn(_: ActionState, fd: FormData): Promise<ActionState> {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: str(fd, "email") ?? "",
    password: (fd.get("password") as string) ?? "",
  });
  if (error) return { error: "That email and password don't match." };
  redirect("/dashboard");
}

export async function signUp(_: ActionState, fd: FormData): Promise<ActionState> {
  const name = str(fd, "name");
  const shopName = str(fd, "shop");
  const email = str(fd, "email");
  const password = (fd.get("password") as string) ?? "";
  if (!name || !shopName || !email) return { error: "Fill in your name, shop name and email." };
  if (password.length < 8) return { error: "Use a password with at least 8 characters." };

  const lang = str(fd, "lang") === "es" ? "es" : "en";
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { name, shop_name: shopName, language: lang },
      emailRedirectTo: `${await origin()}/auth/callback?next=/plan`,
    },
  });
  if (error) return { error: friendly(error) };

  // If email confirmation is off we're signed in now: make the shop and go pick a plan.
  if (data.session) {
    const { error: shopErr } = await supabase.rpc("create_my_shop", { p_shop_name: shopName });
    if (shopErr && !/already have a shop/.test(shopErr.message)) return { error: friendly(shopErr) };
    redirect("/plan");
  }
  return { ok: "Check your email for a link to finish setting up your shop." };
}

export async function forgotPassword(_: ActionState, fd: FormData): Promise<ActionState> {
  const supabase = await createClient();
  const email = str(fd, "email");
  if (!email) return { error: "Enter your email." };
  await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${await origin()}/auth/callback?next=/reset_password` });
  return { ok: "If that email has a Topknot login, a reset link is on its way." };
}

export async function setNewPassword(_: ActionState, fd: FormData): Promise<ActionState> {
  const password = (fd.get("password") as string) ?? "";
  if (password.length < 8) return { error: "Use at least 8 characters." };
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: friendly(error) };
  redirect("/dashboard");
}

export async function logOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
