import { balance, fits, groupItems, pieceValue } from "./composition.mjs";
import { catalog, choices, layouts } from "./catalog.mjs";

export const cents = (n) => Math.round(n * 100);
export const total = (items) => items.reduce((n, p) => n + cents(p.price), 0);
export const initial = () => ({
  anchor: "chair",
  style: 0,
  budget: 900,
  min: 0,
  widthLimit: 0,
  zoneWidth: 0,
  zoneDepth: 0,
  taskLight: false,
  rolling: false,
  locked: {},
  off: ["sound"],
  evening: false,
});
export function explain(state, items) {
  const spent = total(items),
    over = spent - cents(state.budget),
    gap = cents(state.min) - spent;
  const excluded = choices(state)
    .map(([k]) => k)
    .filter(
      (k) => !state.off.includes(k) && !items.some((p) => p.category === k),
    );
  const chair = items.find((p) => p.category === (state.anchor || "chair"));
  const widthConflict = !!(
    state.widthLimit &&
    chair &&
    chair.width > state.widthLimit
  );
  return {
    over,
    gap,
    excluded,
    widthConflict,
    spent,
    zoneConflict: !fits(state, groupItems(items)),
  };
}
// Treat deliberate swaps as fixed choices. Search the small catalog exactly so the
// most expensive early category cannot crowd out a stronger overall combination.
export function plan(state, inventory = catalog) {
  const { budget, min, widthLimit, locked, off } = state;
  const active = choices(state)
    .map(([k]) => k)
    .filter((k) => !off.includes(k));
  const fixed = active
    .filter((k) => locked[k])
    .map((k) => inventory.find((p) => p.id === locked[k] && p.category === k))
    .filter(Boolean);
  const room = cents(budget) - total(fixed);
  const flex = active.filter((k) => !fixed.some((p) => p.category === k));
  const pools = flex.map((k) =>
    inventory
      .filter(
        (p) =>
          p.category === k &&
          !p.custom &&
          (!(k in layouts) || !widthLimit || p.width <= widthLimit),
      )
      .map((p) => ({
        p,
        cost: cents(p.price),
        score: pieceValue(state, p),
      })),
  );
  let winner = [],
    best = -Infinity,
    low = Infinity;
  const chosen = [];
  const group = groupItems(fixed);
  const lockedConflict = !fits(state, group);
  function walk(i, cost, score) {
    if (i === pools.length) {
      if (lockedConflict ? chosen.length > 0 : !fits(state, group)) return;
      const value =
        score +
        balance(state, group) +
        (cents(min) <= cents(budget) - room + cost ? 60 : 0);
      if (value > best || (value === best && cost < low)) {
        best = value;
        low = cost;
        winner = chosen.slice();
      }
      return;
    }
    for (const opt of pools[i]) {
      if (cost + opt.cost > room) continue;
      chosen.push(opt.p);
      group[opt.p.category] = opt.p;
      walk(i + 1, cost + opt.cost, score + opt.score);
      chosen.pop();
      group[opt.p.category] = undefined;
    }
    walk(i + 1, cost, score);
  }
  walk(0, 0, 0);
  const result = [...fixed, ...winner];
  return active
    .map((k) => result.find((p) => p.category === k))
    .filter(Boolean);
}
export function layout(s, key) {
  if (!Object.hasOwn(layouts, key)) return;
  if (key !== s.anchor) {
    s.widths ??= {};
    s.widths[s.anchor] = s.widthLimit;
    s.widthLimit = s.widths[key] || 0;
    s.anchor = key;
    s.off = s.off.filter((k) => k !== key);
  }
}
export function choose(s, id, inventory = catalog) {
  const product = inventory.find((p) => p.id === id);
  if (!product) return;
  if (Object.hasOwn(layouts, product.category)) layout(s, product.category);
  s.locked[product.category] = product.id;
  s.off = s.off.filter((k) => k !== product.category);
}
export function omit(s, k) {
  delete s.locked[k];
  if (!s.off.includes(k)) s.off.push(k);
}
export function priceText(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: value % 1 ? 2 : 0,
  }).format(value);
}
export function safeLink(raw) {
  try {
    const u = new URL(raw);
    return u.protocol === "https:" && !u.username && !u.password ? u.href : "";
  } catch {
    return "";
  }
}
export function csv(items) {
  const quote = (x) => {
    let s = String(x);
    if (/^[\s\u0000-\u001f]*[=+@-]/.test(s)) s = "'" + s;
    return '"' + s.replaceAll('"', '""') + '"';
  };
  return [
    ["Item", "Brand", "Store", "USD", "Size", "Placement", "Link"],
    ...items.map((p) => [
      p.name,
      p.brand,
      p.retailer,
      p.price.toFixed(2),
      p.dimensions,
      p.why,
      safeLink(p.url),
    ]),
    [
      "Subtotal",
      "",
      "",
      (total(items) / 100).toFixed(2),
      "Before tax, delivery and art printing",
      "",
      "",
    ],
  ]
    .map((r) => r.map(quote).join(","))
    .join("\r\n");
}
