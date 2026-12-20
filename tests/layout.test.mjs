import test from "node:test";
import assert from "node:assert/strict";
import {
  initial,
  layout,
  choose,
  explain,
  plan,
  total,
  omit,
} from "../src/plan.mjs";
import { layouts, catalog, styles } from "../src/catalog.mjs";
import { paint, preload } from "../src/scene.mjs";
test("each of 12 combinations has a matching full set within a generous budget", () => {
  for (const anchor of Object.keys(layouts))
    for (const style of styles.keys()) {
      const s = { ...initial(), anchor, budget: 5000, style };
      const a = plan(s);
      assert.equal(a.length, 6);
      assert.equal(a[0].category, anchor);
      assert.ok(a.every((p) => p.style === style));
    }
});
test("only explicit locks may exceed the budget across all layouts", () => {
  for (const anchor of Object.keys(layouts))
    for (const style of styles.keys())
      for (const budget of [0, 10, 75, 105, 210, 309, 416, 714, 900]) {
        const s = { ...initial(), anchor, budget, style };
        const a = plan(s);
        assert.ok(total(a) <= budget * 100);
        assert.ok(
          a.filter((p) => Object.hasOwn(layouts, p.category)).length <= 1,
        );
        if (catalog.some((p) => p.category === anchor && p.price <= budget))
          assert.equal(a[0].category, anchor);
      }
});
test("changing layouts keeps separate width limits and restores locks", () => {
  const s = initial();
  choose(s, "chair-1");
  layout(s, "sofa");
  s.widthLimit = 44;
  assert.ok(
    !plan(s).some(
      (p) => p.category === "chair" || (p.category === "sofa" && p.width > 44),
    ),
  );
  choose(s, "sofa-1");
  s.widthLimit = 1;
  assert.ok(explain(s, plan(s)).widthConflict);
  layout(s, "chair");
  assert.equal(s.widthLimit, 0);
  assert.equal(plan(s)[0].id, "chair-1");
  layout(s, "sofa");
  assert.equal(s.widthLimit, 1);
  assert.equal(plan(s)[0].id, "sofa-1");
  omit(s, "sofa");
  assert.ok(!plan(s).some((p) => p.category === "sofa"));
});
test("the rendered layer IDs match the priced IDs for every layout and vibe", async () => {
  globalThis.Image = class {
    naturalWidth = 400;
    width = 400;
    height = 430;
    set src(path) {
      this.onload();
    }
  };
  await Promise.all(catalog.map(preload));
  const fn = () => {};
  const ctx = new Proxy(
    { createRadialGradient: () => ({ addColorStop: fn }) },
    { get: (o, k) => o[k] ?? fn },
  );
  const room = { img: {}, layout: {}, base: { x: 0.5, y: 0.78 } };
  for (const [width, height] of [
    [1536, 1024],
    [720, 1280],
  ]) {
    const canvas = { width, height, getContext: () => ctx };
    for (const anchor of Object.keys(layouts))
      for (const style of styles.keys()) {
        const s = { ...initial(), anchor, style, budget: 5000, off: [] },
          items = plan(s);
        const layers = paint(canvas, room, items, true);
        assert.deepEqual(
          layers.map((r) => r.p.id).sort(),
          items.map((p) => p.id).sort(),
        );
        for (const r of layers)
          assert.ok(r.x >= 0 && r.x <= width && r.y >= 0 && r.y <= height);
        assert.deepEqual(paint(canvas, room, items, true, true), []);
      }
  }
});
