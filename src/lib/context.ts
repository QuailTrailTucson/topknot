import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/database.types";

export type Shop = Database["public"]["Tables"]["shops"]["Row"];
export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type Pack = Database["public"]["Enums"]["pack"];
export type Feature = Database["public"]["Enums"]["shop_feature"];

export type Ctx = {
  userId: string;
  email: string;
  profile: Profile;
  shop: Shop;
  isOwner: boolean;
  canEdit: boolean;
};

// Signed-in user, their profile and shop. Creates the shop on first login if sign-up
// needed an email confirmation before the shop could be made.
export const getContext = cache(async (): Promise<Ctx | null> => {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  const user = auth.user;
  if (!user) return null;

  let { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  if (profile && !profile.shop_id && typeof user.user_metadata?.shop_name === "string") {
    await supabase.rpc("create_my_shop", { p_shop_name: user.user_metadata.shop_name });
    ({ data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single());
  }
  if (!profile?.shop_id) return null;

  const { data: shop } = await supabase.from("shops").select("*").eq("id", profile.shop_id).single();
  if (!shop) return null;

  const isOwner = shop.owner_id === user.id;
  return {
    userId: user.id,
    email: user.email ?? "",
    profile,
    shop,
    isOwner,
    canEdit: isOwner || profile.role === "office",
  };
});

// For shop pages: sends people where they belong (plan page, paused page, login).
export async function requireShop(): Promise<Ctx> {
  const ctx = await getContext();
  if (!ctx) redirect("/login");
  if (ctx.profile.removed) redirect("/login?removed=1");
  if (ctx.shop.access_status === "ended" || ctx.shop.access_status === "suspended") redirect("/paused");
  if (ctx.isOwner && ctx.shop.access_status === "trial" && !ctx.shop.billing_set_up && !ctx.shop.is_demo) redirect("/plan");
  return ctx;
}

export function featureOn(shop: Shop, f: Feature) {
  return !shop.disabled_features.includes(f);
}

// Which trade-specific pages each pack gets (Business Rules → Packs table)
const RECORDS_OFF: Pack[] = ["hvac_plumbing_electrical", "holiday_lighting"];
const ROUTE_PACKS: Pack[] = ["pest_control", "pool_service", "lawn_care", "house_cleaning", "pressure_washing", "pet_waste_removal", "chimney_dryer_vent", "garage_doors", "roofing"];
export const BOOKING_FORM_PACKS: Pack[] = ["house_cleaning", "pressure_washing"];

export function packHas(pack: Pack, page: "records" | "routes" | "seasons" | "booking" | "subs") {
  if (page === "records") return !RECORDS_OFF.includes(pack);
  if (page === "subs") return pack === "roofing";
  if (page === "routes") return ROUTE_PACKS.includes(pack);
  if (page === "seasons") return pack === "holiday_lighting";
  return BOOKING_FORM_PACKS.includes(pack);
}
