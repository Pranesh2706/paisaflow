// Formatting, date and export helpers shared by every page.

export const CURRENCIES = [
  { code: "INR", label: "Indian Rupee (₹)", symbol: "₹" },
  { code: "USD", label: "US Dollar ($)", symbol: "$" },
  { code: "EUR", label: "Euro (€)", symbol: "€" },
  { code: "GBP", label: "British Pound (£)", symbol: "£" },
  { code: "AED", label: "UAE Dirham (AED)", symbol: "AED " },
  { code: "SGD", label: "Singapore Dollar (S$)", symbol: "S$" },
];

export const currencySymbol = (code) => CURRENCIES.find((c) => c.code === code)?.symbol || `${code} `;

export function makeMoney(currency = "INR") {
  let fmt;
  try {
    fmt = new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 0 });
  } catch {
    fmt = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
  }
  return (value) => fmt.format(Number(value) || 0);
}

export function compact(value) {
  const v = Math.abs(Number(value) || 0);
  const sign = value < 0 ? "-" : "";
  if (v >= 1e7) return `${sign}${+(v / 1e7).toFixed(1)}Cr`;
  if (v >= 1e5) return `${sign}${+(v / 1e5).toFixed(1)}L`;
  if (v >= 1e3) return `${sign}${+(v / 1e3).toFixed(1)}k`;
  return `${sign}${Math.round(v)}`;
}

export const DATE_FORMATS = ["DD MMM YYYY", "DD/MM/YYYY", "YYYY-MM-DD"];

// Dates are stored as "YYYY-MM-DD". Parse at noon to avoid timezone shifts.
const parse = (iso) => new Date(`${String(iso).slice(0, 10)}T12:00:00`);

export function makeDate(style = "DD MMM YYYY") {
  return (iso) => {
    if (!iso) return "";
    const d = parse(iso);
    if (Number.isNaN(d.getTime())) return iso;
    const dd = String(d.getDate()).padStart(2, "0");
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const yyyy = d.getFullYear();
    if (style === "DD/MM/YYYY") return `${dd}/${mm}/${yyyy}`;
    if (style === "YYYY-MM-DD") return `${yyyy}-${mm}-${dd}`;
    return `${dd} ${d.toLocaleString("en-IN", { month: "short" })} ${yyyy}`;
  };
}

const pad = (n) => String(n).padStart(2, "0");
const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const todayISO = () => toISO(new Date());
export const currentMonth = () => todayISO().slice(0, 7);

export function shiftMonth(key, delta) {
  const d = parse(`${key}-01`);
  d.setMonth(d.getMonth() + delta);
  return toISO(d).slice(0, 7);
}

export function monthName(key, short = false) {
  return parse(`${key}-01`).toLocaleString("en-IN", short ? { month: "short" } : { month: "long", year: "numeric" });
}

// Last `count` months ending at `endKey`, oldest first.
export const lastMonths = (count, endKey = currentMonth()) =>
  Array.from({ length: count }, (_, i) => shiftMonth(endKey, i - (count - 1)));

export const FREQUENCIES = [
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "quarterly", label: "Every 3 months" },
  { value: "yearly", label: "Yearly" },
];

export function advanceDate(iso, frequency) {
  const d = parse(iso || todayISO());
  const day = d.getDate();
  if (frequency === "weekly") d.setDate(d.getDate() + 7);
  else {
    const months = frequency === "yearly" ? 12 : frequency === "quarterly" ? 3 : 1;
    d.setDate(1);
    d.setMonth(d.getMonth() + months);
    // Keep the same day, or the last day of shorter months (e.g. 31st -> 30th).
    const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    d.setDate(Math.min(day, last));
  }
  return toISO(d);
}

export function daysUntil(iso) {
  const ms = parse(iso) - parse(todayISO());
  return Math.round(ms / 86400000);
}

export const uid = () =>
  globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;

export function toCSV(rows) {
  if (!rows.length) return "";
  const headers = Object.keys(rows[0]);
  const esc = (v) => {
    const s = v == null ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [headers.join(","), ...rows.map((r) => headers.map((h) => esc(r[h])).join(","))].join("\n");
}

export function downloadFile(filename, content, type = "text/csv;charset=utf-8") {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
