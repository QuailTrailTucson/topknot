import { BrandBand, Narrow } from "@/components/brand-band";
import { ActionForm } from "@/components/action-form";
import { createClient } from "@/lib/supabase/server";
import { submitBooking } from "@/lib/actions/public";

export const metadata = { title: "Book a visit", robots: { index: false } };

// Public booking page: /booking?shop=<shop id>. House cleaning and Pressure washing only.
export default async function Booking({ searchParams }: PageProps<"/booking">) {
  const sp = await searchParams;
  const shopId = typeof sp.shop === "string" ? sp.shop : "";
  const supabase = await createClient();
  const { data } = shopId ? await supabase.rpc("get_booking_shop", { p_shop: shopId }) : { data: null };
  const shop = data as { name: string; pack: string; logo: string | null; available: boolean } | null;

  return (
    <>
      <BrandBand logo={shop?.logo} href={`/booking?shop=${shopId}`} />
      <Narrow>
        {!shop ? (
          <>
            <h1 className="mb-2">We couldn&apos;t find that booking page</h1>
            <p>Check the link, or reach out to the shop directly.</p>
          </>
        ) : !shop.available ? (
          <>
            <div className="eyebrow mb-1">{shop.name}</div>
            <h1 className="mb-2">Online booking isn&apos;t available</h1>
            <p>Reach out to {shop.name} directly to book a visit.</p>
          </>
        ) : (
          <>
            <div className="eyebrow mb-1">{shop.name}</div>
            <h1 className="mb-1">Book a visit</h1>
            <p className="muted mb-4">Tell us where and when, and we&apos;ll confirm it with you.</p>
            <div className="card">
              <ActionForm action={submitBooking} submit="Book it" resetOnOk>
                <input type="hidden" name="shop" value={shopId} />
                <label><span className="label">Your name</span><input className="input" name="name" autoComplete="name" required /></label>
                <label><span className="label">Phone</span><input className="input" name="phone" type="tel" autoComplete="tel" required /></label>
                <label><span className="label">Email (optional)</span><input className="input" name="email" type="email" autoComplete="email" /></label>
                <label><span className="label">Service address</span><input className="input" name="address" autoComplete="street-address" required /></label>
                <label><span className="label">What do you need done?</span><textarea className="input" name="details" required /></label>
                <label><span className="label">When works for you?</span><input className="input" type="datetime-local" name="start_at" required /></label>
              </ActionForm>
            </div>
          </>
        )}
        <p className="muted mt-8 text-center text-xs">Powered by Topknot</p>
      </Narrow>
    </>
  );
}
