"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { friendly, str, type ActionState } from "./result";

// A user writes to Richard (queues an email to him too).
export async function sendSupport(_: ActionState, fd: FormData): Promise<ActionState> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("send_support_message", { p_body: str(fd, "body") ?? "" });
  if (error) return { error: friendly(error) };
  revalidatePath("/messages");
  return { ok: fd.get("lang") === "es" ? "Enviado." : "Sent." };
}

// Richard writes to one user. The database re-checks admin.
export async function adminReply(_: ActionState, fd: FormData): Promise<ActionState> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_send_message", { p_user: fd.get("user") as string, p_body: str(fd, "body") ?? "" });
  if (error) return { error: friendly(error) };
  revalidatePath("/admin/users");
  return { ok: "Sent." };
}

// Richard writes to every current demo login.
export async function adminMessageDemos(_: ActionState, fd: FormData): Promise<ActionState> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_message_demo_users", { p_body: str(fd, "body") ?? "" });
  if (error) return { error: friendly(error) };
  revalidatePath("/admin/users");
  return { ok: data ? `Sent to ${data} demo ${data === 1 ? "login" : "logins"}.` : "No demo shops open right now." };
}
