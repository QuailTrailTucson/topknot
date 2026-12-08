import { BrandBand, Narrow } from "@/components/brand-band";
import { ActionForm } from "@/components/action-form";
import { openDemo } from "@/lib/actions/public";
import { PACK_LABEL } from "@/lib/labels";

export const metadata = { title: "Try the demo" };

export default function Demo() {
  return (
    <>
      <BrandBand />
      <Narrow>
        <div className="eyebrow mb-1">No sign-up, no card</div>
        <h1 className="mb-2">Poke around a demo shop</h1>
        <p className="mb-4">
          Pick your trade and we&apos;ll open a sample shop full of customers, jobs and invoices. Click anything — texts and
          emails don&apos;t go out, and the whole thing deletes itself in 24 hours.
        </p>
        <div className="card">
          <ActionForm action={openDemo} submit="Open the demo shop →">
            <label>
              <span className="label">Your trade</span>
              <select className="input" name="pack" required defaultValue="">
                <option value="" disabled>Pick your trade</option>
                {Object.entries(PACK_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
          </ActionForm>
        </div>
        <p className="muted mt-4">Ready for the real thing? <a className="link" href="/signup">Create your shop</a> — 14 days free, no card.</p>
      </Narrow>
    </>
  );
}
