import { redirect } from "next/navigation";
import { BrandBand, Narrow } from "@/components/brand-band";
import { getContext } from "@/lib/context";
import { logOut } from "@/lib/actions/auth";

export const metadata = { title: "Shop on hold" };

export default async function Paused() {
  const ctx = await getContext();
  if (!ctx) redirect("/login");
  const s = ctx.shop;
  if (s.access_status !== "ended" && s.access_status !== "suspended") redirect("/dashboard");
  const unpaid = s.suspended_reason === "Unpaid Topknot invoice";

  return (
    <>
      <BrandBand />
      <Narrow>
        <h1 className="mb-3">{s.access_status === "ended" ? "Your shop has closed" : "Your shop is paused"}</h1>
        <p className="mb-4">
          {unpaid
            ? "Your shop is paused because your first Topknot invoice hasn't been paid yet. Nothing has been deleted. Pay the invoice from the QuickBooks email we sent, or reach out, and we'll turn your shop back on the same day."
            : s.access_status === "ended"
              ? "Your Topknot access has ended. We keep your records for 90 days after your end date. Email us any time in that window for a copy."
              : "Your shop is on hold. Nothing has been deleted. Reach out and we'll sort it out."}
        </p>
        <div className="flex flex-col gap-3">
          <a className="btn-main" href={`mailto:quailtrailtucson@gmail.com?subject=${encodeURIComponent("Topknot: " + s.name)}`}>Email Topknot</a>
          <a className="btn-ghost" href={`mailto:quailtrailtucson@gmail.com?subject=${encodeURIComponent("Copy of my records: " + s.name)}`}>Ask for a copy of my records</a>
          <form action={logOut}><button className="btn-danger w-full">Log out</button></form>
        </div>
      </Narrow>
    </>
  );
}
