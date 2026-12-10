// Topknot Spanish. Hand wording from claude/covey-spanish.md (US/Mexican trade Spanish, informal tú).
// Data stays as typed: names, notes and stored values aren't translated.
export type Lang = "en" | "es";

export const NAV_ES: Record<string, string> = {
  Subs: "Subcontratistas",
  Dashboard: "Panel", Dispatch: "Despacho", Jobs: "Trabajos", Customers: "Clientes", Estimates: "Cotizaciones",
  Invoices: "Facturas", Pricebook: "Lista de precios", Routes: "Rutas", "Service records": "Registros de servicio",
  Memberships: "Membresías", Seasons: "Temporadas", Reports: "Reportes", "Tech view": "App del técnico",
  Settings: "Configuración", Account: "Cuenta", Admin: "Admin", Messages: "Mensajes",
};

export const JOB_STATUS_ES: Record<string, string> = {
  scheduled: "Programado", dispatched: "Asignado", en_route: "En camino", working: "Trabajando", completed: "Completado",
};
export const NEXT_STEP_ES: Record<string, string> = {
  scheduled: "Despachar", dispatched: "Voy en camino", en_route: "Empezar trabajo", working: "Completar trabajo",
};
export const EST_STATUS_ES: Record<string, string> = { open: "Abierta", sold: "Vendida", lost: "Perdida" };
export const OPTION_ES: Record<string, string> = { good: "Básico", better: "Mejor", best: "Premium" };
export const ACCESS_ES: Record<string, string> = {
  trial: "Prueba gratis", active: "Activa", past_due: "Pago vencido", canceled: "Cancelada", ended: "Terminada", suspended: "Suspendida",
};
export const ROLE_ES: Record<string, string> = { owner: "Dueño", office: "Oficina", tech: "Técnico" };
export const PAY_METHOD_ES: Record<string, string> = {
  cash: "Efectivo", check: "Cheque", card_reader: "Tarjeta (lector propio)", app: "Venmo / Zelle / app",
  bank_transfer: "Transferencia", online: "En línea (link de Topknot)", other: "Otro",
};
export const ITEM_TYPE_ES: Record<string, string> = { fee: "Cargo", task: "Servicio", material: "Material" };
export const LEAD_ES: Record<string, string> = {
  repeat: "Cliente repetido", facebook: "Facebook", referral: "Recomendación", yard_sign: "Letrero en el jardín",
  google_ads: "Google Ads", google_lsa: "Google LSA", online_booking: "Citas en línea",
};
export const PACK_ES: Record<string, string> = {
  pest_control: "Control de plagas", pool_service: "Servicio de albercas", house_cleaning: "Limpieza de casas",
  lawn_care: "Jardinería y pasto", pressure_washing: "Lavado a presión y ventanas",
  hvac_plumbing_electrical: "Clima / Plomería / Electricidad", holiday_lighting: "Luces navideñas y permanentes",
  handyman: "Mantenimiento general", garage_doors: "Puertas de garaje", pet_waste_removal: "Limpieza de desechos de mascotas",
  junk_removal: "Retiro de basura y cachivaches", chimney_dryer_vent: "Chimeneas y ductos de secadora",
  roofing: "Techos",
};
export const CANCEL_REASON_ES: Record<string, string> = {
  too_expensive: "Muy caro", too_hard: "Muy difícil de usar", missing_feature: "Le falta algo que necesito",
  switching_crm: "Me cambio a otro CRM", slow_season: "Temporada baja, puede que regrese",
  closing: "Cierro o vendo el negocio", other: "Otro",
};
export const FEATURE_ES: Record<string, [string, string]> = {
  subs: ["Subcontratistas", "Quién está en cada trabajo y cuánto les debes."],
  dispatch: ["Tablero de despacho", "Mueve trabajos entre técnicos y horarios."],
  estimates: ["Cotizaciones", "Opciones Básico / Mejor / Premium para tus clientes."],
  pricebook: ["Lista de precios", "Tus precios guardados para facturar rápido."],
  memberships: ["Membresías", "Planes que tus clientes pagan cada mes o año. Pro."],
  reports: ["Reportes", "Ingresos, trabajos y de dónde llegan tus clientes. Pro."],
  tech_app: ["App del técnico", "Una pantalla simple para técnicos, solo sus trabajos."],
  routes: ["Rutas", "Visitas repetidas que se agendan solas."],
  records: ["Registros de servicio", "Qué se hizo en cada visita."],
  booking: ["Citas en línea", "Una página donde tus clientes agendan."],
  seasons: ["Temporadas", "Fechas de instalación y retiro de luces."],
};
export const VISIT_FIELD_ES: Record<string, string> = {
  roof_type: "Tipo de techo (teja, lámina, espuma, asfalto)", squares: "Cuadros trabajados",
  chlorine: "Cloro", ph: "pH", alkalinity: "Alcalinidad", cyanuric_acid: "Ácido cianúrico", salt: "Sal",
  filter_pressure: "Presión del filtro", chemicals: "Químicos agregados", product: "Producto", rate: "Dosis",
  amount: "Monto", area: "Área tratada", target: "Plaga objetivo", method: "Método", weather: "Clima",
  rooms: "Cuartos limpiados", tasks: "Tareas hechas", hours: "Horas en el sitio", materials: "Materiales usados",
  door: "Puerta (tamaño, tipo, marca)", springs: "Resortes", opener: "Motor", safety_check: "Revisión de seguridad",
  dogs: "Perros", yard_size: "Tamaño del patio", treatments: "Tratamientos", load_size: "Tamaño de la carga (¼, ½, ¾, llena)",
  items_hauled: "Artículos retirados", dump_fee: "Cuota del basurero ($)", inspection_level: "Nivel de inspección (1-3)",
  flues: "Ductos limpiados", findings: "Hallazgos", panels: "Paneles solares limpiados (vacío si no hay)",
};
export const SKIP_REASON_ES: Record<string, string> = {
  roof_unsafe: "Techo mojado o inseguro",
  no_water_access: "Sin acceso al agua", dog_loose: "Perro suelto en el patio", unpaid_hold: "Pausa por saldo pendiente",
  customer_asked: "El cliente pidió saltarla", gate_locked: "Reja cerrada / sin acceso", ran_out_of_time: "No alcanzó el tiempo en la ruta",
  vacation_hold: "Cliente de vacaciones", grass_dormant: "Pasto dormido, no hay que podar", pool_drained: "Alberca vacía o en reparación",
  vehicle_problem: "Problema de vehículo o equipo", weather: "Clima (lluvia, viento o calor)", recently_treated: "Tratado hace poco, no toca",
  late_cancellation: "Cancelación tardía (aplica cargo)", yard_flooded: "Patio inundado o lodoso", other: "Otro",
};

// App chrome + shared strings
const CHROME = {
  sections: ["Sections", "Secciones"],
  logOut: ["Log out", "Cerrar sesión"],
  logIn: ["Log in", "Iniciar sesión"],
  search: ["Search", "Buscar"],
  save: ["Save", "Guardar"],
  saved: ["Saved.", "Guardado."],
  working: ["Working…", "Guardando…"],
  copy: ["Copy", "Copiar"],
  call: ["Call", "Llamar"],
  text: ["Text", "Mensaje"],
  email: ["Email", "Correo"],
  map: ["Map", "Mapa"],
  today: ["Today", "Hoy"],
  none: ["None", "Ninguno"],
  pickCustomer: ["Pick a customer", "Elige un cliente"],
  pickTech: ["Pick a tech", "Elige un técnico"],
  unassigned: ["Unassigned", "Sin asignar"],
  notAssigned: ["Not assigned yet", "Sin asignar todavía"],
  customer: ["Customer", "Cliente"],
  tech: ["Tech", "Técnico"],
  nothingYet: ["Nothing here yet.", "Aquí no hay nada todavía."],
  demoBanner: [
    "DEMO SHOP. Click anything. Texts and emails don't go out, and this shop deletes itself in 24 hours.",
    "NEGOCIO DE DEMO. Toca lo que quieras. No se mandan mensajes ni correos, y este negocio se borra solo en 24 horas.",
  ],
  textForCustomer: ["Text for the customer", "Mensaje para el cliente"],
  textFromPhone: ["Text it from my phone", "Mandarlo desde mi teléfono"],
} as const;

export type Chrome = { [K in keyof typeof CHROME]: string };
export function chrome(lang: Lang): Chrome {
  const i = lang === "es" ? 1 : 0;
  return Object.fromEntries(Object.entries(CHROME).map(([k, v]) => [k, v[i]])) as Chrome;
}

// Per-page dictionaries: pages declare { en: {...}, es: {...} } and call pick()
export function pick<T>(lang: Lang, d: { en: T; es: T }): T {
  return lang === "es" ? d.es : d.en;
}

export function navLabel(lang: Lang, en: string) {
  return lang === "es" ? (NAV_ES[en] ?? en) : en;
}

// Enum label helpers (English falls back to labels.ts maps passed in)
export function enumLabel(lang: Lang, esMap: Record<string, string>, enMap: Record<string, string>, key: string | null | undefined) {
  if (!key) return "";
  return lang === "es" ? (esMap[key] ?? enMap[key] ?? key) : (enMap[key] ?? key);
}

// Spanish dates for on-screen times
export function whenLang(lang: Lang, iso: string | null | undefined, tz = "America/Phoenix") {
  if (!iso) return lang === "es" ? "Sin hora" : "No time set";
  return new Date(iso).toLocaleString(lang === "es" ? "es-MX" : "en-US", {
    timeZone: tz, weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit",
  });
}
export function dayLang(lang: Lang, iso: string | null | undefined, tz = "America/Phoenix") {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString(lang === "es" ? "es-MX" : "en-US", { timeZone: tz, month: "short", day: "numeric", year: "numeric" });
}
