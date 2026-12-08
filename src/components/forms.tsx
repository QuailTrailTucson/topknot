import { ActionForm } from "@/components/action-form";
import { saveJob, saveCustomer } from "@/lib/actions/work";
import { LEAD_LABEL } from "@/lib/labels";

type Opt = { id: string; name: string };

export function JobForm({ customers, techs, jobTypes, defaultHours, defaultStartHour }: {
  customers: Opt[]; techs: Opt[]; jobTypes: Opt[]; defaultHours: number; defaultStartHour: number;
}) {
  const start = new Date();
  start.setDate(start.getDate() + 1);
  const pad = (n: number) => String(n).padStart(2, "0");
  const defaultStart = `${start.getFullYear()}-${pad(start.getMonth() + 1)}-${pad(start.getDate())}T${pad(defaultStartHour)}:00`;
  return (
    <ActionForm action={saveJob} submit="Book the job" resetOnOk>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="sm:col-span-2"><span className="label">What&apos;s the job?</span><input className="input" name="name" placeholder="AC tune-up" required /></label>
        <label><span className="label">Customer</span>
          <select className="input" name="customer_id" required defaultValue="">
            <option value="" disabled>Pick a customer</option>
            {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label><span className="label">Tech</span>
          <select className="input" name="technician_id" defaultValue="">
            <option value="">Not assigned yet</option>
            {techs.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </label>
        <label><span className="label">Day and start</span><input className="input" type="datetime-local" name="start_at" defaultValue={defaultStart} required /></label>
        {jobTypes.length > 0 && (
          <label><span className="label">Job type</span>
            <select className="input" name="job_type_id" defaultValue="">
              <option value="">None</option>
              {jobTypes.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </label>
        )}
        <label><span className="label">Hours</span><input className="input" type="number" name="duration_hours" step="0.25" min="0.25" defaultValue={defaultHours} /></label>
        <label><span className="label">Total ($)</span><input className="input" type="number" name="total" step="0.01" min="0" placeholder="0.00" inputMode="decimal" /></label>
      </div>
    </ActionForm>
  );
}

export function CustomerForm({ c }: { c?: Record<string, string | null> & { id: string } }) {
  return (
    <ActionForm action={saveCustomer} submit={c ? "Save customer" : "Add customer"} resetOnOk={!c}>
      {c && <input type="hidden" name="id" value={c.id} />}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="sm:col-span-2"><span className="label">Name</span><input className="input" name="name" defaultValue={c?.name ?? ""} required /></label>
        <label><span className="label">Phone</span><input className="input" name="phone" type="tel" inputMode="tel" defaultValue={c?.phone ?? ""} /></label>
        <label><span className="label">Email</span><input className="input" name="email" type="email" defaultValue={c?.email ?? ""} /></label>
        <label className="sm:col-span-2"><span className="label">Service address</span><input className="input" name="address" defaultValue={c?.address ?? ""} /></label>
        <label><span className="label">Gate code</span><input className="input" name="gate" defaultValue={c?.gate ?? ""} /></label>
        <label><span className="label">Pets</span><input className="input" name="pets" defaultValue={c?.pets ?? ""} /></label>
        <label><span className="label">Property notes</span><input className="input" name="property" defaultValue={c?.property ?? ""} /></label>
        <label><span className="label">Equipment</span><input className="input" name="equipment" defaultValue={c?.equipment ?? ""} /></label>
        <label><span className="label">How they found you</span>
          <select className="input" name="lead_source" defaultValue={c?.lead_source ?? ""}>
            <option value="">Not sure</option>
            {Object.entries(LEAD_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
      </div>
    </ActionForm>
  );
}
