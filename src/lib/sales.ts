export type SaleRow = { item_name: string; quantity: number; unit_price: number };

export function saleAmount(s: SaleRow) {
  return Number(s.quantity) * Number(s.unit_price);
}

/** Din ki bikri rate ke hisaab se: har naam + rate ki alag line, naam A→Z phir rate chhota pehle. */
export function summarizeByRate(rows: SaleRow[]) {
  const map = new Map<string, { item: string; price: number; quantity: number; amount: number }>();
  for (const r of rows) {
    const key = `${r.item_name.trim().toLowerCase()}|${Number(r.unit_price)}`;
    const cur = map.get(key) ?? { item: r.item_name.trim(), price: Number(r.unit_price), quantity: 0, amount: 0 };
    cur.quantity += Number(r.quantity);
    cur.amount += saleAmount(r);
    map.set(key, cur);
  }
  return [...map.values()].sort(
    (a, b) =>
      a.item.localeCompare(b.item, "en", { sensitivity: "base", numeric: true }) || a.price - b.price,
  );
}

export const rupees = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(n);

export type MenuItem = { id: string; name: string; price: number };

/** Each menu item's sold quantity × rate, plus the day's grand total. */
export function menuBill(menu: MenuItem[], qty: Record<string, string | number | undefined>) {
  const lines = menu.map((m) => {
    // Negative or non-numeric input counts as 0, so the bill shown always matches what gets saved.
    const q = Math.max(0, Number(qty[m.id] ?? 0) || 0);
    return { ...m, quantity: q, amount: q * Number(m.price) };
  });
  return { lines, total: lines.reduce((s, l) => s + l.amount, 0) };
}

/** Same name is allowed only with a different rate. */
export function isDuplicateMenuItem(menu: MenuItem[], name: string, price: number, exceptId?: string) {
  const n = name.trim().toLowerCase();
  return menu.some((m) => m.id !== exceptId && m.name.trim().toLowerCase() === n && Number(m.price) === price);
}

/** Menu ko naam ke alphabetical order mein (case-insensitive); same naam par rate chhota pehle. */
export function sortMenuByName<T extends { name: string; price: number }>(menu: T[]) {
  return [...menu].sort(
    (a, b) =>
      a.name.trim().localeCompare(b.name.trim(), "en", { sensitivity: "base", numeric: true }) ||
      Number(a.price) - Number(b.price),
  );
}

/** +/− stepper: never below 0, and 0 is shown blank. */
export function bumpQty(value: string | number | undefined, delta: number) {
  const next = Math.max(0, Math.round(((Number(value) || 0) + delta) * 100) / 100);
  return next > 0 ? String(next) : "";
}
