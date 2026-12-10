// English labels for stored keys. Spanish goes in a matching file later (glossary: claude/covey-spanish.md).
export const PACK_LABEL: Record<string, string> = {
  pest_control: "Pest control",
  pool_service: "Pool service",
  house_cleaning: "House cleaning",
  lawn_care: "Lawn care & landscaping",
  pressure_washing: "Pressure washing & windows",
  hvac_plumbing_electrical: "HVAC / Plumbing / Electrical",
  holiday_lighting: "Holiday & permanent lighting",
  handyman: "Handyman",
  garage_doors: "Garage doors",
  pet_waste_removal: "Pet waste removal",
  junk_removal: "Junk removal",
  chimney_dryer_vent: "Chimney & dryer vent",
  roofing: "Roofing",
};

export const JOB_STATUS_LABEL: Record<string, string> = {
  scheduled: "Scheduled",
  dispatched: "Dispatched",
  en_route: "En route",
  working: "Working",
  completed: "Completed",
};

// The button that moves a job to its next status
export const NEXT_STEP_LABEL: Record<string, string> = {
  scheduled: "Dispatch",
  dispatched: "On my way",
  en_route: "Start job",
  working: "Complete job",
};

export const ACCESS_LABEL: Record<string, string> = {
  trial: "Free trial",
  active: "Active",
  past_due: "Past due",
  canceled: "Cancelled",
  ended: "Ended",
  suspended: "Paused",
};

export const PAYMENT_METHOD_LABEL: Record<string, string> = {
  cash: "Cash",
  check: "Check",
  card_reader: "Card (own reader)",
  app: "Venmo / Zelle / app",
  bank_transfer: "Bank transfer",
  online: "Online (Topknot card link)",
  other: "Other",
};

export const CANCEL_REASON_LABEL: Record<string, string> = {
  too_expensive: "Too expensive",
  too_hard: "Too hard to use",
  missing_feature: "Missing a feature I need",
  switching_crm: "Switching to another CRM",
  slow_season: "Slow season, may come back",
  closing: "Closing or selling the business",
  other: "Other",
};

export const LEAD_LABEL: Record<string, string> = {
  repeat: "Repeat",
  facebook: "Facebook",
  referral: "Referral",
  yard_sign: "Yard sign",
  google_ads: "Google Ads",
  google_lsa: "Google LSA",
  online_booking: "Online booking",
};

export const FEATURE_LABEL: Record<string, [string, string]> = {
  dispatch: ["Dispatch board", "Drag jobs between techs and times."],
  estimates: ["Estimates", "Good / Better / Best options customers can pick from."],
  pricebook: ["Pricebook", "Your saved prices for quick invoices."],
  memberships: ["Memberships", "Plans customers pay for every month or year. Pro."],
  reports: ["Reports", "Revenue, jobs and where customers come from. Pro."],
  tech_app: ["Tech app", "A simple screen for techs with just their jobs."],
  routes: ["Routes", "Repeat visits that schedule themselves."],
  records: ["Service records", "What was done on each visit."],
  booking: ["Online booking", "A page customers can book from."],
  seasons: ["Seasons", "Install and takedown dates for lights."],
  subs: ["Subs", "Your subcontractors: who's on which job and what you owe them."],
};

export function money(n: number | string | null | undefined) {
  const v = Number(n ?? 0);
  return v.toLocaleString("en-US", { style: "currency", currency: "USD" });
}

export function when(iso: string | null | undefined, tz = "America/Phoenix") {
  if (!iso) return "No time set";
  return new Date(iso).toLocaleString("en-US", { timeZone: tz, weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

export function day(iso: string | null | undefined, tz = "America/Phoenix") {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-US", { timeZone: tz, month: "short", day: "numeric", year: "numeric" });
}

// sms: link that works on iPhone and Android
export function smsLink(phone: string | null | undefined, body: string) {
  const digits = (phone ?? "").replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
  return `sms:${digits ? "+1" + digits : ""}?&body=${encodeURIComponent(body)}`;
}
