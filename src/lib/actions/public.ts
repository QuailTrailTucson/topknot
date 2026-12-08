"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/database.types";
import { friendly, type ActionState } from "./result";

// Customer picks Good/Better/Best from the estimate link. The database checks the token.
export async function chooseOption(_: ActionState, fd: FormData): Promise<ActionState> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("choose_estimate_option", {
    p_token: String(fd.get("token") ?? ""),
    p_option: fd.get("option") as Database["public"]["Enums"]["estimate_option"],
  });
  if (error) return { error: friendly(error) };
  revalidatePath("/review_estimate");
  return { ok: "Got it. Thanks!" };
}
