import { ActionForm } from "@/components/action-form";
import { saveJob, saveCustomer } from "@/lib/actions/work";
import { LEAD_LABEL } from "@/lib/labels";
import { LEAD_ES, pick, type Lang } from "@/lib/i18n";

type Opt = { id: string; name: string };

export function JobForm({ lang = "en", customers, techs, jobTypes, defaultHours, defaultStartHour, subs }: {
  lang?: Lang; customers: Opt[]; techs: Opt[]; jobTypes: Opt[]; defaultHours: number; defaultStartHour: number; subs?: Opt[];
}) {
  const T = pick(lang, {
    en: { what: "What's the job?", ph: "AC tune-up", customer: "Customer", pickC: "Pick a customer", tech: "Tech",
      notAssigned: "Not assigned yet", when: "Day and start", type: "Job type", none: "None", hours: "Hours",
      total: "Total ($)", submit: "Book the job", working: "Working…",
      sub: "Subcontractor", noSub: "No sub on this job", subCost: "Sub cost ($)" },
    es: { what: "¿Qué trabajo es?", ph: "Mantenimiento de clima", customer: "Cliente", pickC: "Elige un cliente", tech: "Técnico",
      notAssigned: "Sin asignar todavía", when: "Día y hora", type: "Tipo de trabajo", none: "Ninguno", hours: "Horas",
      total: "Total ($)", submit: "Agendar trabajo", working: "Guardando…",
      sub: "Subcontratista", noSub: "Sin subcontratista", subCost: "Costo del sub ($)" },
  });
  const start = new Date();
  start.setDate(start.getDate() + 1);
  const pad = (n: number) => String(n).padStart(2, "0");
  const defaultStart = `${start.getFullYear()}-${pad(start.getMonth() + 1)}-${pad(start.getDate())}T${pad(defaultStartHour)}:00`;
  return (
    <ActionForm action={saveJob} submit={T.submit} workingLabel={T.working} resetOnOk>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="sm:col-span-2"><span className="label">{T.what}</span><input className="input" name="name" placeholder={T.ph} required /></label>
        <label><span className="label">{T.customer}</span>
          <select className="input" name="customer_id" required defaultValue="">
            <option value="" disabled>{T.pickC}</option>
            {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label><span className="label">{T.tech}</span>
          <select className="input" name="technician_id" defaultValue="">
            <option value="">{T.notAssigned}</option>
            {techs.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </label>
        <label><span className="label">{T.when}</span><input className="input" type="datetime-local" name="start_at" defaultValue={defaultStart} required /></label>
        {jobTypes.length > 0 && (
          <label><span className="label">{T.type}</span>
            <select className="input" name="job_type_id" defaultValue="">
              <option value="">{T.none}</option>
              {jobTypes.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </label>
        )}
        <label><span className="label">{T.hours}</span><input className="input" type="number" name="duration_hours" step="0.25" min="0.25" defaultValue={defaultHours} /></label>
        <label><span className="label">{T.total}</span><input className="input" type="number" name="total" step="0.01" min="0" placeholder="0.00" inputMode="decimal" /></label>
        {subs && subs.length > 0 && (
          <>
            <label><span className="label">{T.sub}</span>
              <select className="input" name="subcontractor_id" defaultValue="">
                <option value="">{T.noSub}</option>
                {subs.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </label>
            <label><span className="label">{T.subCost}</span><input className="input" type="number" name="sub_cost" step="0.01" min="0" placeholder="0.00" inputMode="decimal" /></label>
          </>
        )}
      </div>
    </ActionForm>
  );
}

export function CustomerForm({ lang = "en", c }: { lang?: Lang; c?: Record<string, string | null> & { id: string } }) {
  const T = pick(lang, {
    en: { name: "Name", phone: "Phone", email: "Email", address: "Service address", gate: "Gate code", pets: "Pets",
      property: "Property notes", equipment: "Equipment", lead: "How they found you", notSure: "Not sure",
      save: "Save customer", add: "Add customer", working: "Working…" },
    es: { name: "Nombre", phone: "Teléfono", email: "Correo", address: "Dirección del servicio", gate: "Clave de la reja", pets: "Mascotas",
      property: "Notas de la propiedad", equipment: "Equipo", lead: "¿Cómo te encontró?", notSure: "No sé",
      save: "Guardar cliente", add: "Agregar cliente", working: "Guardando…" },
  });
  const leadLabel = (k: string) => (lang === "es" ? LEAD_ES[k] : LEAD_LABEL[k]) ?? k;
  return (
    <ActionForm action={saveCustomer} submit={c ? T.save : T.add} workingLabel={T.working} resetOnOk={!c}>
      {c && <input type="hidden" name="id" value={c.id} />}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="sm:col-span-2"><span className="label">{T.name}</span><input className="input" name="name" defaultValue={c?.name ?? ""} required /></label>
        <label><span className="label">{T.phone}</span><input className="input" name="phone" type="tel" inputMode="tel" defaultValue={c?.phone ?? ""} /></label>
        <label><span className="label">{T.email}</span><input className="input" name="email" type="email" defaultValue={c?.email ?? ""} /></label>
        <label className="sm:col-span-2"><span className="label">{T.address}</span><input className="input" name="address" defaultValue={c?.address ?? ""} /></label>
        <label><span className="label">{T.gate}</span><input className="input" name="gate" defaultValue={c?.gate ?? ""} /></label>
        <label><span className="label">{T.pets}</span><input className="input" name="pets" defaultValue={c?.pets ?? ""} /></label>
        <label><span className="label">{T.property}</span><input className="input" name="property" defaultValue={c?.property ?? ""} /></label>
        <label><span className="label">{T.equipment}</span><input className="input" name="equipment" defaultValue={c?.equipment ?? ""} /></label>
        <label><span className="label">{T.lead}</span>
          <select className="input" name="lead_source" defaultValue={c?.lead_source ?? ""}>
            <option value="">{T.notSure}</option>
            {Object.keys(LEAD_LABEL).map((k) => <option key={k} value={k}>{leadLabel(k)}</option>)}
          </select>
        </label>
      </div>
    </ActionForm>
  );
}
