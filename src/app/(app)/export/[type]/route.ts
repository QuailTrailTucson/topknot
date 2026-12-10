import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getContext } from "@/lib/context";
import { EXPORTS, toCsv } from "@/lib/exports";

// CSV download of one data type (owner/office). Row-level security limits it to the signed-in shop.
export async function GET(_req: Request, ctx: RouteContext<"/export/[type]">) {
  const { type } = await ctx.params;
  const spec = Object.hasOwn(EXPORTS, type) ? EXPORTS[type] : undefined;
  const me = await getContext();
  if (!spec || !me || me.profile.removed) return new NextResponse("Not found", { status: 404 });
  // Full data download is for the owner and office, not techs
  if (!me.canEdit) return new NextResponse("Only the owner or office can download shop data", { status: 403 });
  if (me.shop.access_status === "ended" || me.shop.access_status === "suspended") return new NextResponse("Access ended", { status: 403 });

  const supabase = await createClient();
  const rows: Record<string, unknown>[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from(spec.table).select("*").eq("shop_id" as never, me.shop.id as never).range(from, from + 999);
    if (error) return new NextResponse(error.message, { status: 500 });
    rows.push(...(data as Record<string, unknown>[]));
    if (!data || data.length < 1000) break;
  }
  if (me.isOwner) await supabase.rpc("mark_exported");

  const stamp = new Date().toISOString().slice(0, 10);
  return new NextResponse(toCsv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="topknot-${type}-${stamp}.csv"`,
    },
  });
}
