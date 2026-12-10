import type { Database } from "@/lib/database.types";

type Table = keyof Database["public"]["Tables"];

// Every shop data type, for the free export (launch promise: all of it, any time)
export const EXPORTS: Record<string, { table: Table; label: string }> = {
  customers: { table: "customers", label: "Customers" },
  jobs: { table: "jobs", label: "Jobs" },
  subcontractors: { table: "subcontractors", label: "Subcontractors" },
  estimates: { table: "estimates", label: "Estimates" },
  invoices: { table: "invoices", label: "Invoices" },
  line_items: { table: "line_items", label: "Invoice lines" },
  pricebook: { table: "pricebook_items", label: "Pricebook" },
  recurring_plans: { table: "recurring_plans", label: "Recurring plans" },
  memberships: { table: "memberships", label: "Memberships" },
  membership_plans: { table: "membership_plans", label: "Membership plans" },
  service_records: { table: "service_records", label: "Service records" },
  seasons: { table: "seasons", label: "Seasons" },
  messages: { table: "messages", label: "Text messages" },
  technicians: { table: "technicians", label: "Technicians" },
  job_types: { table: "job_types", label: "Job types" },
};

export function toCsv(rows: Record<string, unknown>[]): string {
  if (rows.length === 0) return "";
  const cols = Object.keys(rows[0]);
  const cell = (v: unknown) => {
    if (v === null || v === undefined) return "";
    let s = typeof v === "object" ? JSON.stringify(v) : String(v);
    // Spreadsheet apps run cells that start with these as formulas; a leading ' keeps them as text
    if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [cols.join(","), ...rows.map((r) => cols.map((c) => cell(r[c])).join(","))].join("\r\n");
}
