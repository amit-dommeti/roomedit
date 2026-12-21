import { test } from "node:test";
import assert from "node:assert/strict";
import { detectFaces } from "../src/faces.mjs";
import { photoDecision } from "../src/photo-check.mjs";
function bitmap(value) {
  const width = 200,
    height = 160,
    data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      data.set([...value(x, y), 255], (y * width + x) * 4);
  return { width, height, data };
}
const grey = (x) => [x, x, x];
const wall = bitmap((x, y) =>
  grey(
    y > 110
      ? 0.5 * y + 60
      : x > 140
        ? 92 + x / 2
        : x > 54
          ? 68 + y / 3
          : 152 - y / 5,
  ),
);
const blank = bitmap(() => grey(235));
test("a face blocks both room and product imports before any room or furniture decision", () => {
  for (const product of [true, false]) {
    assert.match(photoDecision(wall, [{ size: 0.35 }], product).block, /face/);
  }
});
test("the bundled cascade accepts pixels locally and checks the thumbnail bound", () => {
  assert.deepEqual(detectFaces(wall), []);
  assert.throws(() => detectFaces({ ...wall, width: 900 }), RangeError);
  assert.equal(photoDecision(wall, []).block, undefined);
});
test("blank, extreme aspect, sky and graphic inputs are kept out of the room", () => {
  const sky = bitmap((x, y) =>
    y < 70 ? [90, 147, 205] : grey((x * 13 + y * 9) % 155),
  );
  const doc = bitmap((x, y) =>
    grey(y % 9 === 0 && x > 10 && x < 160 ? 0 : 255),
  );
  for (const bad of [blank, sky, doc, { ...wall, height: 30 }])
    assert.ok(photoDecision(bad, []).block);
  assert.deepEqual(photoDecision(doc, [], true), {});
});
test("ambiguous structure requires active selection", () => {
  const p = bitmap((x, y) => grey(x < 100 ? 80 + y / 3 : 180 - y / 3));
  assert.equal(photoDecision(p, []).review, true);
});
