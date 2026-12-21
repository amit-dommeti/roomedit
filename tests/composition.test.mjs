import test from "node:test";
import assert from "node:assert/strict";
import { initial, plan, choose, explain, total } from "../src/plan.mjs";
import { footprint, fits, groupItems } from "../src/composition.mjs";
import { composition } from "../src/scene.mjs";
import { guide } from "../src/guide.mjs";

test("studio preserves the desk and task light in the $300 product walkthrough", () => {
  const s = { ...initial(), anchor: "desk", style: 1, budget: 300 };
  choose(s, "desk-2");
  const list = plan(s);
  assert.deepEqual(
    list.map((p) => p.id),
    ["desk-2", "lamp-2", "table-2", "rug-3", "art-4"],
  );
  assert.equal(total(list), 29486);
});
test("task-light and caster preferences influence the actual office purchase list", () => {
  const s = { ...initial(), anchor: "desk", rolling: true, taskLight: true };
  const g = groupItems(plan(s));
  assert.equal(g.lamp.id, "lamp-2");
  assert.notEqual(g.rug?.id, "rug-1");
  choose(s, "lamp-1");
  assert.equal(groupItems(plan(s)).lamp.id, "lamp-1");
});
test("usable space covers accessories, rug, desk and the chair movement allowance", () => {
  for (const anchor of ["chair", "sofa", "desk"])
    for (let style = 0; style < 4; style++) {
      const s = { ...initial(), anchor, style, zoneWidth: 72, zoneDepth: 72 };
      const selected = plan(s),
        g = groupItems(selected),
        f = footprint(s, g);
      assert.ok(g[anchor]);
      assert.ok(fits(s, g));
      assert.ok(!g.rug);
      assert.ok(f.across <= 72 && f.deep <= 72);
      if (anchor === "desk") assert.ok(f.deep >= 42 + f.md);
      const html = guide(s, selected);
      assert.ok(html.includes("Suggested layout"));
      assert.doesNotMatch(html, /NaN|undefined|Infinity/);
    }
});
test("impossible locks remain visible with a warning and no added decor", () => {
  const s = { ...initial(), zoneWidth: 52, zoneDepth: 60 };
  choose(s, "rug-1");
  const items = plan(s);
  assert.equal(items.length, 1);
  assert.ok(explain(s, items).zoneConflict);
  assert.match(guide(s, items), /too wide/);
});
test("the suggested placement keeps the side table out of the office chair lane", () => {
  const items = plan({ ...initial(), anchor: "desk" });
  const { points, unit } = composition(
    items,
    { base: { x: 0.5, y: 0.75 } },
    1200,
    800,
  );
  const gap =
    (points.table[0] - points.desk[0]) / unit -
    groupItems(items).table.width / 2;
  assert.ok(gap >= 21);
  assert.ok(points.lamp[1] < points.table[1]);
  assert.ok(points.plant[0] < points.desk[0]);
});

test("an office rug covers chair travel and a small custom one triggers a warning", () => {
  const state = { ...initial(), anchor: "desk", rolling: true };
  const desk = { id: "desk-2", category: "desk", width: 42.13 };
  const rug = { id: "rug-3", category: "rug", width: 84, height: 60 };
  const layout = footprint(state, { desk, rug });
  assert.equal(layout.rugY, 2);
  assert.ok(layout.rugY + rug.height >= layout.md + layout.deskClearance);
  assert.match(
    guide(state, [desk, { ...rug, id: "own-2", custom: true, height: 30 }]),
    /larger rug/,
  );
});

test("a custom piece with no depth never shows a complete floor plan", () => {
  const chair = {
    id: "own-3",
    category: "chair",
    width: 30,
    height: 35,
    custom: true,
  };
  const state = initial();
  assert.match(guide(state, [chair]), /missing product depth/);
  assert.match(
    guide(state, [chair, { id: "lamp-2", category: "lamp", width: 10 }]),
    /Partial layout/,
  );
  assert.match(guide(state, [{ ...chair, depth: 29 }]), /Suggested layout/);
});

test("the measured office walkthrough uses the same five items and dimensions as the guide", () => {
  const state = {
    ...initial(),
    anchor: "desk",
    style: 1,
    taskLight: true,
    rolling: true,
    zoneWidth: 72,
    zoneDepth: 80,
  };
  const items = plan(state);
  assert.deepEqual(
    items.map((p) => p.id),
    ["desk-2", "lamp-2", "table-2", "plant-3", "art-2"],
  );
  assert.equal(total(items), 30893);
  const { across, deep } = footprint(state, groupItems(items));
  assert.equal(across, 71.63);
  assert.equal(deep, 62);
});
