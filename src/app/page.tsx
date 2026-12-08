import Link from "next/link";
import { redirect } from "next/navigation";
import { BrandBand } from "@/components/brand-band";
import { createClient } from "@/lib/supabase/server";

export default async function Welcome() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (data?.claims) redirect("/dashboard");

  return (
    <>
      <BrandBand />
      <main className="mx-auto max-w-3xl px-4 py-10">
        <div className="eyebrow mb-2">For trades and home-service shops</div>
        <h1 className="mb-3 text-4xl">Run your shop from your phone.</h1>
        <p className="mb-6 max-w-xl text-lg">
          Jobs, customers, estimates and invoices in one simple app. Built for pest, pool, lawn, cleaning, HVAC and more.
        </p>
        <div className="mb-6 flex flex-wrap gap-2 text-sm font-semibold">
          {["Month to month", "Cancel anytime", "Your data is yours"].map((p) => (
            <span key={p} className="rounded-full bg-green-tint px-3 py-1 text-green">{p}</span>
          ))}
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link href="/signup" className="btn-main sm:w-auto">Create your shop</Link>
          <Link href="/login" className="btn-ghost sm:w-auto">Enter your shop</Link>
        </div>
        <p className="mt-4"><Link className="link" href="/demo">Just looking? Try the demo →</Link></p>
        <p className="muted mt-8 max-w-xl">
          Every price, right here: Lite $45/mo with 2 users. Pro $150/mo with 10 users. Extra users $15/mo each. First 25
          founding shops pay $20 or $75, locked in. 14 days free, no card. Month to month.
        </p>
      </main>
    </>
  );
}
