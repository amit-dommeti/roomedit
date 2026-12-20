import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { byId, catalog, categories, photo, styles } from "../src/catalog.mjs";
import {
  cents,
  choose,
  csv,
  explain,
  initial,
  omit,
  plan,
  priceText,
  safeLink,
  total,
} from "../src/plan.mjs";

const ids = (items) => items.map((p) => p.id);
const only = (...keys) => ({
  ...initial(),
  off: Object.keys(categories).filter((k) => !keys.includes(k)),
});

test("each catalog entry maps to one local WebP and an HTTPS listing", () => {
  assert.equal(new Set(ids(catalog)).size, catalog.length);
  for (const p of catalog) {
    assert.equal(byId[p.id], p);
    assert.ok(Object.hasOwn(categories, p.category));
    assert.equal(p.id, p.category + "-" + (p.style === -1 ? 1 : p.style + 1));
    assert.ok(p.width > 0 && p.height > 0 && p.price > 0, p.id);
    assert.ok(p.url && safeLink(p.url), p.id);
    assert.equal(photo(p), "assets/" + p.id + ".webp");
    const file = readFileSync(new URL("../" + photo(p), import.meta.url));
    assert.equal(file.toString("ascii", 0, 4), "RIFF", p.id);
    assert.equal(file.toString("ascii", 8, 12), "WEBP", p.id);
  }
});

test("every preset fills the six default slots in category order", () => {
  for (const style of styles.keys()) {
    const state = { ...initial(), style };
    const items = plan(state);
    assert.deepEqual(
      items.map((p) => p.category),
      ["chair", "lamp", "table", "rug", "plant", "art"],
    );
    assert.ok(items.every((p) => p.style === style));
    assert.ok(total(items) <= cents(state.budget));
    assert.deepEqual(explain(state, items).excluded, []);
  }
});

test("totals and remaining money use integer cents", () => {
  assert.equal(total([]), 0);
  assert.equal(total([{ price: 0.1 }, { price: 0.2 }]), 30);
  assert.equal(priceText(12), "$12");
  assert.equal(priceText(12.1), "$12.10");
  const state = initial();
  const { spent, over } = explain(state, plan(state));
  assert.equal(spent, 78027);
  assert.equal(over, -11973);
});

test("a cheaper chair can free enough for a lamp at the exact cap", () => {
  const state = { ...only("chair", "lamp"), budget: 100 };
  const inventory = [
    { id: "premium", category: "chair", style: 0, price: 100 },
    { id: "compact", category: "chair", style: 1, price: 70.01 },
    { id: "light", category: "lamp", style: 0, price: 29.99 },
  ];
  assert.deepEqual(ids(plan(state, inventory)), ["compact", "light"]);
  state.budget = 99.99;
  assert.deepEqual(ids(plan(state, inventory)), ["compact"]);
  state.budget = 0;
  assert.deepEqual(plan(state, inventory), []);
});

test("the lower target influences ties without overriding the maximum", () => {
  const state = { ...only("lamp"), budget: 100 };
  const lamps = [byId["lamp-2"], byId["lamp-3"]];
  assert.deepEqual(ids(plan(state, lamps)), ["lamp-3"]);
  state.min = 60;
  assert.deepEqual(ids(plan(state, lamps)), ["lamp-2"]);
  state.budget = 60;
  const items = plan(state, lamps);
  assert.deepEqual(ids(items), ["lamp-3"]);
  assert.equal(explain(state, items).gap, 4001);
});

test("width is inclusive, only applies to the main piece and reports missing seats", () => {
  const state = { ...only("chair", "rug"), widthLimit: 24.5 };
  assert.deepEqual(ids(plan(state)), ["chair-3", "rug-1"]);
  state.widthLimit = 24.49;
  const items = plan(state);
  assert.deepEqual(ids(items), ["rug-1"]);
  assert.deepEqual(explain(state, items).excluded, ["chair"]);
});

test("a locked chair survives a style change and exposes both conflicts", () => {
  const state = initial();
  choose(state, "chair-1");
  Object.assign(state, { style: 2, budget: 150, widthLimit: 30 });
  const items = plan(state);
  assert.deepEqual(ids(items), ["chair-1"]);
  const status = explain(state, items);
  assert.equal(status.over, 4800);
  assert.equal(status.widthConflict, true);
  assert.ok(!status.excluded.includes("sound"));
});

test("a swap reserves its cost before flexible categories are filled", () => {
  const state = { ...only("chair", "lamp"), budget: 218 };
  choose(state, "chair-1");
  assert.deepEqual(ids(plan(state)), ["chair-1", "lamp-3"]);
  choose(state, "chair-2");
  assert.deepEqual(ids(plan(state)), ["chair-2"]);
  assert.deepEqual(state.locked, { chair: "chair-2" });
});

test("choosing enables a disabled slot and removing it clears its lock", () => {
  const state = initial();
  choose(state, "sound-1");
  assert.ok(ids(plan(state)).includes("sound-1"));
  omit(state, "sound");
  omit(state, "sound");
  choose(state, "unknown");
  assert.deepEqual(state, initial());
});

test("uploaded products only appear after explicit selection", () => {
  const state = only("chair");
  const upload = {
    ...byId["chair-1"],
    id: "own-1",
    custom: true,
    price: 0,
    src: "blob:local",
  };
  const inventory = [upload, ...catalog];
  assert.deepEqual(ids(plan(state, inventory)), ["chair-1"]);
  choose(state, upload.id, inventory);
  assert.deepEqual(plan(state, inventory), [upload]);
  assert.equal(photo(upload), upload.src);
  assert.deepEqual(ids(plan(state)), ["chair-1"]);
});

test("product links require absolute HTTPS without embedded credentials", () => {
  const product = "https://shop.example/p/1?color=cream&size=small#specs";
  assert.equal(safeLink(product), product);
  for (const link of [
    "",
    "bad url",
    "//shop.example",
    "http://shop.example",
    "https://user:pass@shop.example",
    "javascript:alert(1)",
    "data:text/plain,test",
    "file:///tmp/example",
  ]) {
    assert.equal(safeLink(link), "", link);
  }
});

test("CSV preserves quotes, punctuation and product links with an exact subtotal", () => {
  const chair = { ...byId["chair-1"], name: 'Chair, "Cream"', price: 19.99 };
  const lamp = { ...byId["lamp-1"], price: 0.01 };
  const rows = csv([chair, lamp]).split("\r\n");
  assert.equal(rows.length, 4);
  assert.ok(rows[1].startsWith('"Chair, ""Cream""",'));
  assert.ok(rows[1].endsWith('"' + chair.url + '"'));
  assert.ok(rows[2].includes(',"0.01",'));
  assert.ok(rows[3].startsWith('"Subtotal","","","20.00",'));
});

test("CSV treats formula prefixes as text and drops unsafe links and private image URLs", () => {
  const upload = {
    ...byId["chair-1"],
    name: "=1+1",
    brand: " +1",
    retailer: "\t@shop",
    why: "-2",
    url: "javascript:alert(1)",
    src: "blob:private",
  };
  const row = csv([upload]).split("\r\n")[1];
  for (const value of [
    upload.name,
    upload.brand,
    upload.retailer,
    upload.why,
  ]) {
    assert.ok(row.includes("\"'" + value + '"'));
  }
  assert.ok(row.endsWith(',""'));
  assert.doesNotMatch(row, /javascript:|blob:/);
});
