import type { Pack } from "@/lib/context";

// Per-trade visit fields (Data Model → Service Record). Stored in service_records.details (JSON).
export type VisitField = { key: string; label: string; kind: "text" | "number" };

export const VISIT_FIELDS: Partial<Record<Pack, VisitField[]>> = {
  roofing: [
    { key: "roof_type", label: "Roof type (shingle, tile, foam, metal)", kind: "text" },
    { key: "squares", label: "Squares worked", kind: "number" },
    { key: "materials", label: "Materials used", kind: "text" },
    { key: "findings", label: "Findings / damage", kind: "text" },
  ],
  pool_service: [
    { key: "chlorine", label: "Chlorine", kind: "number" },
    { key: "ph", label: "pH", kind: "number" },
    { key: "alkalinity", label: "Alkalinity", kind: "number" },
    { key: "cyanuric_acid", label: "Cyanuric acid", kind: "number" },
    { key: "salt", label: "Salt", kind: "number" },
    { key: "filter_pressure", label: "Filter pressure", kind: "number" },
    { key: "chemicals", label: "Chemicals added", kind: "text" },
  ],
  pest_control: [
    { key: "product", label: "Product", kind: "text" },
    { key: "rate", label: "Rate", kind: "text" },
    { key: "amount", label: "Amount", kind: "text" },
    { key: "area", label: "Area treated", kind: "text" },
    { key: "target", label: "Target pest", kind: "text" },
    { key: "method", label: "Method", kind: "text" },
    { key: "weather", label: "Weather", kind: "text" },
  ],
  lawn_care: [
    { key: "product", label: "Product", kind: "text" },
    { key: "rate", label: "Rate", kind: "text" },
    { key: "amount", label: "Amount", kind: "text" },
    { key: "area", label: "Area", kind: "text" },
    { key: "target", label: "Target", kind: "text" },
    { key: "method", label: "Method", kind: "text" },
    { key: "weather", label: "Weather", kind: "text" },
  ],
  house_cleaning: [{ key: "rooms", label: "Rooms cleaned", kind: "text" }],
  handyman: [
    { key: "tasks", label: "Tasks done", kind: "text" },
    { key: "hours", label: "Hours on site", kind: "number" },
    { key: "materials", label: "Materials used", kind: "text" },
  ],
  garage_doors: [
    { key: "door", label: "Door (size, type, brand)", kind: "text" },
    { key: "springs", label: "Springs", kind: "text" },
    { key: "opener", label: "Opener", kind: "text" },
    { key: "safety_check", label: "Safety check", kind: "text" },
  ],
  pet_waste_removal: [
    { key: "dogs", label: "Dogs", kind: "number" },
    { key: "yard_size", label: "Yard size", kind: "text" },
    { key: "treatments", label: "Treatments", kind: "text" },
  ],
  junk_removal: [
    { key: "load_size", label: "Load size (¼, ½, ¾, full)", kind: "text" },
    { key: "items_hauled", label: "Items hauled", kind: "text" },
    { key: "dump_fee", label: "Dump fee ($)", kind: "number" },
  ],
  chimney_dryer_vent: [
    { key: "inspection_level", label: "Inspection level (1-3)", kind: "text" },
    { key: "flues", label: "Flues / vents cleaned", kind: "number" },
    { key: "findings", label: "Findings", kind: "text" },
  ],
  pressure_washing: [{ key: "panels", label: "Solar panels cleaned (blank if none)", kind: "number" }],
};

export const SKIP_REASON_LABEL: Record<string, string> = {
  roof_unsafe: "Roof wet or unsafe to walk",
  no_water_access: "No water access",
  dog_loose: "Dog loose in yard",
  unpaid_hold: "Unpaid balance hold",
  customer_asked: "Customer asked to skip",
  gate_locked: "Gate locked / no access",
  ran_out_of_time: "Ran out of time on route",
  vacation_hold: "Customer on vacation hold",
  grass_dormant: "Grass dormant, no mow needed",
  pool_drained: "Pool drained or under repair",
  vehicle_problem: "Vehicle or equipment problem",
  weather: "Weather (rain, wind or heat)",
  recently_treated: "Recently treated, not due yet",
  late_cancellation: "Late cancellation (fee applies)",
  yard_flooded: "Yard flooded or muddy",
  other: "Other",
};
