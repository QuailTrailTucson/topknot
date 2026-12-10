export type ActionState = {
  error?: string;
  ok?: string;
  text?: string; // message body to show (customer text)
  sms?: string; // sms: link to send it from the phone
  openUrl?: string; // navigate after success
};

// Turn a Supabase/Postgres error into a short message a shop owner can read.
export function friendly(err: { message?: string } | null | undefined): string {
  const m = err?.message ?? "Something went wrong. Try again.";
  if (/row-level security|permission denied/i.test(m)) return "You don't have access to do that.";
  if (/violates check constraint/i.test(m)) return "One of the numbers isn't allowed (check for negatives).";
  if (/invalid input syntax/i.test(m)) return "One of the fields has the wrong kind of value.";
  return m;
}

export function str(fd: FormData, key: string): string | null {
  const v = fd.get(key);
  if (typeof v !== "string") return null;
  const t = v.trim();
  return t === "" ? null : t;
}

export function num(fd: FormData, key: string): number | null {
  const v = str(fd, key);
  if (v === null) return null;
  const n = Number(v.replace(/[$,]/g, ""));
  return Number.isFinite(n) ? n : null;
}

// Today's date (YYYY-MM-DD) in the shop's time zone, optionally N days out
export function todayIn(timeZone: string, addDays = 0): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone }).format(new Date(Date.now() + addDays * 86400000));
}

// Money to the cent
export function cents(n: number): number {
  return Math.round(n * 100) / 100;
}

// datetime-local input (shop's local time) → ISO string, using the shop's time zone offset
export function localToIso(value: string | null, timeZone: string): string | null {
  if (!value) return null;
  const [d, t = "00:00"] = value.split("T");
  const [y, mo, da] = d.split("-").map(Number);
  const [h, mi] = t.split(":").map(Number);
  const guess = Date.UTC(y, mo - 1, da, h, mi);
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone, hour12: false, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
  }).formatToParts(new Date(guess));
  const get = (k: string) => Number(parts.find((p) => p.type === k)?.value);
  const asLocal = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour") % 24, get("minute"));
  return new Date(guess - (asLocal - guess)).toISOString();
}
