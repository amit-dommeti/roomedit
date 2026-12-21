import test from "node:test";
import assert from "node:assert/strict";
import { advice, armHeight, depth, pile } from "../src/advice.mjs";
import { byId, layouts, styles } from "../src/catalog.mjs";

const get = (anchor, ids, options = {}) =>
  advice(
    { anchor, ...options },
    ids.map((key) => byId[key]),
  );
const setup = (anchor, num) =>
  [anchor, "rug", "lamp", "table", "plant", "art"].map((k) => k + "-" + num);

test("each furnished scene explains the items shown and offers a compact palette", () => {
  for (const anchor of Object.keys(layouts))
    for (const i of styles.keys()) {
      const ids = setup(anchor, i + 1);
      const { palette, steps, tips } = get(anchor, ids);
      assert.equal(new Set(palette.map((p) => p.hex)).size, 3);
      for (const { name, hex } of palette) {
        assert.ok(name);
        assert.match(hex, /^#[0-9a-f]{6}$/i);
      }
      assert.ok(steps.length >= 3 && steps.length <= 5);
      for (const step of steps) {
        assert.ok(step.title && step.body);
        assert.doesNotMatch(step.body, /undefined|NaN|[<>]/);
      }
      assert.deepEqual(
        Object.keys(tips).sort(),
        ids.map((k) => byId[k].category).sort(),
      );
      if (anchor !== "sofa")
        assert.doesNotMatch(JSON.stringify(tips), /sofa|loveseat/i);
      assert.ok(depth[ids[0]] > 0 && pile[ids[1]] > 0);
    }
});

test("price edits preserve styling while swaps change the advice and colors", () => {
  const group = setup("chair", 1).map((k) => byId[k]);
  const first = advice({ anchor: "chair" }, group);
  assert.match(first.steps[0].body, /bouclé.*jute.*walnut/i);
  const changed = {
    ...group[0],
    id: "own-1",
    visualId: "chair-1",
    custom: true,
    price: 100,
  };
  assert.deepEqual(
    advice({ anchor: "chair" }, [...group.slice(1), changed]),
    first,
  );
  const swapped = advice({ anchor: "chair" }, [
    byId["chair-4"],
    ...group.slice(1),
  ]);
  assert.doesNotMatch(JSON.stringify(swapped), /swivel|bouclé/i);
  assert.equal(swapped.palette[0].name, "Burnt orange");
});

test("a desk accounts for room depth, screen position, chair and caster travel", () => {
  const { tips, steps } = get("desk", setup("desk", 2), {
    rolling: true,
    zoneDepth: 65,
    zoneWidth: 100,
  });
  assert.match(tips.desk, /45″.*42″.*chair not included/);
  assert.match(tips.rug, /0.3″.*caster/);
  assert.match(tips.lamp, /work surface/);
  assert.match(steps.at(-1).body, /20–40″/);
  const tight = get("desk", setup("desk", 1), { zoneDepth: 16 });
  assert.match(tight.tips.desk, /exceeds.*3.69″/);
  assert.match(tight.tips.rug, /exceeds/);
});

test("chair and sofa advice uses selected dimensions and verified arm heights only", () => {
  const lounge = get("sofa", setup("sofa", 1));
  assert.equal(armHeight["sofa-1"], 24.75);
  assert.match(lounge.tips.table, /4.75″ below.*reach/);
  assert.match(lounge.tips.rug, /13.25″ beyond/);
  assert.match(lounge.tips.art, /38″ across/);
  assert.match(
    get("sofa", ["sofa-2"], { zoneDepth: 60 }).tips.sofa,
    /64.2″.*4.2″/,
  );
  assert.match(get("chair", setup("chair", 3)).tips.table, /2.3″ below/);
  assert.match(get("chair", setup("chair", 2)).tips.table, /Check.*armrest/);
  assert.match(get("sofa", setup("sofa", 3)).tips.table, /armless/);
});

test("a diffuse lamp does not masquerade as a task lamp", () => {
  const lamp = get("sofa", ["lamp-3"]);
  assert.match(lamp.tips.lamp, /diffuse/);
  assert.doesNotMatch(lamp.tips.lamp, /separate/);
  assert.match(
    get("sofa", ["lamp-3"], { taskLight: true }).tips.lamp,
    /separate/,
  );
  assert.match(get("chair", ["lamp-2"]).tips.lamp, /shoulder/);
  assert.match(get("chair", ["lamp-4"]).tips.lamp, /39″/);
});

test("removed, custom and empty sets do not get invented product attributes", () => {
  const empty = get("chair", []);
  assert.deepEqual(empty.palette, []);
  assert.deepEqual(empty.tips, {});
  const own = advice({ anchor: "sofa", style: 3 }, [
    { id: "own-1", category: "sofa", width: 64, height: 30, custom: true },
    { id: "own-2", category: "rug", width: 65, height: 40, custom: true },
  ]);
  assert.deepEqual(own.palette, []);
  assert.match(own.tips.rug, /76″/);
  assert.doesNotMatch(
    JSON.stringify(own),
    /terracotta|velvet|brass|lamp|green|walnut|jute|paper/i,
  );
});
