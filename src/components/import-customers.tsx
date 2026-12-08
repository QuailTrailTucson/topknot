"use client";

import { useState, useTransition } from "react";
import { importCustomers, type ImportRow } from "@/lib/actions/import";
import type { Lang } from "@/lib/i18n";

// --- tiny CSV parser (quotes, commas inside quotes, CRLF, BOM) ---
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;
  const s = text.replace(/^﻿/, "");
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (inQuotes) {
      if (c === '"') {
        if (s[i + 1] === '"') { cell += '"'; i++; } else inQuotes = false;
      } else cell += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && s[i + 1] === "\n") i++;
      row.push(cell); cell = "";
      if (row.some((v) => v.trim() !== "")) rows.push(row);
      row = [];
    } else cell += c;
  }
  row.push(cell);
  if (row.some((v) => v.trim() !== "")) rows.push(row);
  return rows;
}

const norm = (h: string) => h.toLowerCase().replace(/[^a-z0-9]/g, "");
function findCol(headers: string[], names: string[]) {
  const normed = headers.map(norm);
  for (const n of names) {
    const i = normed.indexOf(n);
    if (i !== -1) return i;
  }
  return -1;
}

// Header aliases cover Jobber, Housecall Pro, QuickBooks and plain spreadsheets.
function mapRows(rows: string[][]): ImportRow[] {
  if (rows.length < 2) return [];
  const h = rows[0];
  const name = findCol(h, ["name", "customername", "displayname", "fullname", "customer", "contactname", "clientname"]);
  const first = findCol(h, ["firstname"]);
  const last = findCol(h, ["lastname"]);
  const company = findCol(h, ["company", "companyname", "businessname", "business"]);
  const phone = findCol(h, ["phone", "phonenumber", "phonenumbers", "mobile", "mobilephone", "mobilenumber", "mainphone", "homephone", "cell", "cellphone"]);
  const email = findCol(h, ["email", "emailaddress", "mainemail"]);
  const address = findCol(h, ["address", "fulladdress", "serviceaddress", "billingaddress", "streetaddress", "address1", "addressline1"]);
  const street = findCol(h, ["street", "street1", "billingstreet"]);
  const city = findCol(h, ["city", "billingcity"]);
  const state = findCol(h, ["state", "province", "stateprovince", "billingstate"]);
  const zip = findCol(h, ["zip", "zipcode", "postalcode", "postcode", "billingzip"]);

  const get = (r: string[], i: number) => (i >= 0 && r[i] ? r[i].trim() : "");
  return rows.slice(1).map((r) => {
    let n = get(r, name);
    if (!n) n = [get(r, first), get(r, last)].filter(Boolean).join(" ");
    if (!n) n = get(r, company);
    let addr = get(r, address);
    if (!addr) {
      const tail = [get(r, city), [get(r, state), get(r, zip)].filter(Boolean).join(" ")].filter(Boolean).join(", ");
      addr = [get(r, street), tail].filter(Boolean).join(", ");
    }
    return { name: n, phone: get(r, phone) || null, email: get(r, email) || null, address: addr || null };
  }).filter((r) => r.name);
}

const T = {
  en: {
    pick: "Pick your CSV file", help: "Exports from Jobber, Housecall Pro, QuickBooks or any spreadsheet work. We read it right here in your browser and match up name, phone, email and address.",
    found: (n: number) => `Found ${n} customer${n === 1 ? "" : "s"}. First few:`,
    none: "Couldn't find customers in that file. It needs a header row with a name column (or first + last name).",
    import: (n: number) => `Import ${n} customer${n === 1 ? "" : "s"}`,
    working: "Importing…", mail: "Rather send us the file? Email it over and we'll move it for you.",
    name: "Name", phone: "Phone", email: "Email", address: "Address",
  },
  es: {
    pick: "Elige tu archivo CSV", help: "Sirven los exports de Jobber, Housecall Pro, QuickBooks o cualquier hoja de cálculo. Lo leemos aquí mismo en tu navegador y emparejamos nombre, teléfono, correo y dirección.",
    found: (n: number) => `Encontramos ${n} cliente${n === 1 ? "" : "s"}. Los primeros:`,
    none: "No encontramos clientes en ese archivo. Necesita una fila de encabezados con una columna de nombre (o nombre + apellido).",
    import: (n: number) => `Importar ${n} cliente${n === 1 ? "" : "s"}`,
    working: "Importando…", mail: "¿Prefieres mandarnos el archivo? Envíalo por correo y lo movemos por ti.",
    name: "Nombre", phone: "Teléfono", email: "Correo", address: "Dirección",
  },
};

export function ImportCustomers({ lang, shopName }: { lang: Lang; shopName: string }) {
  const t = T[lang];
  const [rows, setRows] = useState<ImportRow[]>([]);
  const [parsed, setParsed] = useState(false);
  const [result, setResult] = useState<{ ok?: string; error?: string } | null>(null);
  const [pending, startTransition] = useTransition();

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    setResult(null);
    const f = e.target.files?.[0];
    if (!f) { setRows([]); setParsed(false); return; }
    const text = await f.text();
    setRows(mapRows(parseCsv(text)));
    setParsed(true);
  }

  function run() {
    startTransition(async () => {
      const r = await importCustomers(rows);
      setResult(r);
      if (r.ok) { setRows([]); setParsed(false); }
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <label>
        <span className="label">{t.pick}</span>
        <input className="block text-sm" type="file" accept=".csv,text/csv" onChange={onFile} />
      </label>
      <p className="muted">{t.help}</p>
      {parsed && rows.length === 0 && <p className="font-semibold text-adobe">{t.none}</p>}
      {rows.length > 0 && (
        <>
          <p className="font-semibold">{t.found(rows.length)}</p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-xs font-bold tracking-wide text-green">
                <th className="pr-3">{t.name}</th><th className="pr-3">{t.phone}</th><th className="pr-3">{t.email}</th><th>{t.address}</th>
              </tr></thead>
              <tbody>
                {rows.slice(0, 5).map((r, i) => (
                  <tr key={i} className="border-t border-sand-dark">
                    <td className="pr-3 py-1">{r.name}</td><td className="pr-3">{r.phone}</td><td className="pr-3">{r.email}</td><td>{r.address}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button className="btn-main self-start" onClick={run} disabled={pending}>
            {pending ? t.working : t.import(rows.length)}
          </button>
        </>
      )}
      {result?.ok && <p className="font-semibold text-green">{result.ok}</p>}
      {result?.error && <p className="font-semibold text-adobe">{result.error}</p>}
      <p className="muted">
        <a className="link" href={`mailto:quailtrailtucson@gmail.com?subject=${encodeURIComponent("Move my customers into Topknot: " + shopName)}`}>{t.mail}</a>
      </p>
    </div>
  );
}
