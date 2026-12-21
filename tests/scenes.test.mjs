import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { initial, plan } from "../src/plan.mjs";
import { catalog, layouts, styles } from "../src/catalog.mjs";
import { sceneKey, loadScene, place, paint, preload } from "../src/scene.mjs";

const sample = { sample: true, img: {}, layout: {}, base: { x: 0.5, y: 0.78 } };
const picks = plan(initial());

test("each complete sample has a real local asset and matches the selected products in any order", () => {
  const keys = new Set();
  for (const anchor of Object.keys(layouts))
    for (const style of styles.keys()) {
      const products = plan({ ...initial(), anchor, style, budget: 5000 });
      const key = sceneKey(sample, products.reverse(), style === 1);
      assert.equal(key, anchor + "-" + (style + 1));
      keys.add(key);
      const entry = plan({ ...initial(), anchor, style });
      const defaultKey = sceneKey(sample, entry, style === 1);
      assert.equal(defaultKey, key === "sofa-1" ? "sofa-budget" : key);
      keys.add(defaultKey);
    }
  keys.add(sceneKey(sample, picks, true));
  assert.equal(keys.size, 14);
  for (const key of keys) {
    const bytes = readFileSync(
      new URL("../assets/looks/" + key + ".webp", import.meta.url),
    );
    assert.equal(bytes.toString("ascii", 8, 12), "WEBP");
    assert.ok(bytes.length < 350000);
  }
});

test("a different product, arrangement, photo or lighting invalidates the sample", () => {
  const [chair, ...others] = picks;
  assert.equal(sceneKey({ ...sample, sample: false }, picks), null);
  assert.equal(
    sceneKey({ ...sample, layout: { lamp: { x: 0.6 } } }, picks),
    null,
  );
  assert.equal(sceneKey(sample, others), null);
  assert.equal(sceneKey(sample, [{ ...chair, id: "own-1" }, ...others]), null);
  assert.equal(
    sceneKey(sample, [
      { ...chair, id: "own-1", visualId: chair.id },
      ...others,
    ]),
    "chair-1",
  );
  assert.equal(sceneKey(sample, plan({ ...initial(), style: 1 }), false), null);
  assert.equal(sceneKey(sample, plan({ ...initial(), budget: 300 })), null);
});

test("moving toward the viewer grows furniture, without compounding scale or resizing wall art", () => {
  const bitmap = { width: 420, height: 440 };
  function size(p, y) {
    return place(
      p,
      bitmap,
      1200,
      800,
      { ...sample, layout: { [p.category]: { y } } },
      false,
      [],
    ).h;
  }
  const chair = picks[0],
    art = picks.find((p) => p.category === "art");
  assert.ok(size(chair, 0.88) > size(chair, 0.65));
  assert.equal(size(art, 0.88), size(art, 0.65));
});

test("finished samples retain every editable pin and stop rendering on the first edit", async () => {
  globalThis.Image = class {
    complete = true;
    naturalWidth = 450;
    width = 450;
    height = 470;
    set src(path) {
      this.url = path;
      this.onload();
    }
  };
  await Promise.all(catalog.map(preload));
  await loadScene("chair-1");
  let draws = [];
  const fn = () => {};
  const ctx = new Proxy(
    {
      drawImage(img) {
        draws.push(img);
      },
      createRadialGradient: () => ({ addColorStop: fn }),
    },
    { get: (o, k) => o[k] ?? fn },
  );
  const canvas = { width: 1200, height: 800, getContext: () => ctx };
  const rects = paint(canvas, sample, picks);
  assert.deepEqual(
    rects.map((r) => r.p.id).sort(),
    picks.map((p) => p.id).sort(),
  );
  assert.deepEqual(
    draws.map((d) => d.url),
    ["assets/looks/chair-1.webp"],
  );
  draws = [];
  paint(canvas, sample, picks, false, true);
  assert.deepEqual(draws, [sample.img]);
  draws = [];
  const edited = paint(
    canvas,
    { ...sample, layout: { chair: { y: 0.92 } } },
    picks,
  );
  assert.equal(draws[0], sample.img);
  assert.ok(draws.some((d) => d.url === "assets/chair-1.webp"));
  assert.equal(edited[0].k, "chair");
});
