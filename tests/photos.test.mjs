import test from "node:test";
import assert from "node:assert/strict";
import { photoType, trimProduct } from "../src/photos.mjs";

const file = (...parts) => new Blob(parts, { type: "image/jpeg" });
const bytes = (...values) => Uint8Array.from(values);
const box = (brand, compatible = "") =>
  file(
    bytes(0, 0, 0, 16 + compatible.length),
    "ftyp",
    brand,
    bytes(0, 0, 0, 0),
    compatible,
  );

test("signature wins over browser MIME for JPEG, PNG and all WebP encodings", async () => {
  assert.equal(await photoType(file(bytes(255, 216, 255, 224))), "image/jpeg");
  assert.equal(
    await photoType(file(bytes(137, 80, 78, 71, 13, 10, 26, 10))),
    "image/png",
  );
  for (const tag of ["VP8 ", "VP8L", "VP8X"]) {
    assert.equal(
      await photoType(file("RIFF", bytes(32, 0, 0, 0), "WEBP", tag)),
      "image/webp",
    );
  }
});

test("recognizes HEIC, HEIF and AVIF including compatible brands", async () => {
  assert.equal(await photoType(box("heic")), "image/heic");
  assert.equal(await photoType(box("mif1")), "image/heif");
  assert.equal(await photoType(box("mif1", "heix")), "image/heic");
  assert.equal(await photoType(box("avif")), "image/avif");
  assert.equal(await photoType(box("mif1", "avif")), "image/avif");
});

test("rejects SVG, incomplete signatures, video and brands outside ftyp", async () => {
  for (const bad of [
    file('<svg xmlns="http://www.w3.org/2000/svg"/>'),
    file(bytes(137, 80, 78, 71)),
    file("RIFF0000WAVE"),
    box("mp42"),
    file(box("mp42"), "avif"),
  ])
    await assert.rejects(photoType(bad), /JPEG/);
});

test("rejects empty and oversized files before reading, accepts the 25 MB boundary", async () => {
  await assert.rejects(photoType(file()), /empty/);
  const limit = 25 * 1024 * 1024;
  const stub = {
    size: limit + 1,
    slice() {
      throw Error("should not read");
    },
  };
  await assert.rejects(photoType(stub), /25 MB/);
  stub.size = limit;
  stub.slice = () => box("heic");
  assert.equal(await photoType(stub), "image/heic");
});

const palette = {
  w: [255, 255, 255, 255],
  n: [245, 247, 248, 255],
  c: [255, 244, 244, 255],
  b: [40, 20, 10, 255],
  a: [255, 255, 255, 96],
  ".": [0, 0, 0, 0],
};
function fixture(...rows) {
  const data = new Uint8ClampedArray(
    [...rows.join("")].flatMap((key) => palette[key]),
  );
  return { width: rows[0].length, height: rows.length, data };
}
const alpha = (image) => [...image.data].filter((_, i) => i % 4 === 3);

test("trims edge-connected whites and keeps an enclosed white panel", () => {
  const pixels = fixture("nnnnn", "nbbbn", "nbwbn", "nbbbn", "nnnnn");
  assert.deepEqual(trimProduct(pixels), {
    left: 1,
    top: 1,
    width: 3,
    height: 3,
  });
  assert.deepEqual(
    alpha(pixels),
    [
      0, 0, 0, 0, 0, 0, 255, 255, 255, 0, 0, 255, 255, 255, 0, 0, 255, 255, 255,
      0, 0, 0, 0, 0, 0,
    ],
  );
});

test("diagonal adjacency cannot leak into a white subject", () => {
  const pixels = fixture("wbw", "bwb", "wbw");
  trimProduct(pixels);
  assert.deepEqual(alpha(pixels), [0, 255, 0, 255, 255, 255, 0, 255, 0]);
});

test("existing transparent margins protect a white cutout and its soft edge", () => {
  const pixels = fixture(".....", "..aw.", ".....");
  assert.deepEqual(trimProduct(pixels), {
    left: 2,
    top: 1,
    width: 2,
    height: 1,
  });
  assert.deepEqual(alpha(pixels).slice(7, 9), [96, 255]);
});

test("keeps translucent details even at the frame edge", () => {
  const pixels = fixture("abbw");
  trimProduct(pixels);
  assert.deepEqual(alpha(pixels), [96, 255, 255, 0]);
});

test("retains pale colors and handles a one-pixel-high subject", () => {
  const pixels = fixture("wncnw");
  assert.deepEqual(trimProduct(pixels), {
    left: 2,
    top: 0,
    width: 1,
    height: 1,
  });
  assert.deepEqual(alpha(pixels), [0, 0, 255, 0, 0]);
});

test("blank or transparent images offer a recovery step without recursion", () => {
  const data = new Uint8ClampedArray(960 * 960 * 4).fill(255);
  assert.throws(
    () => trimProduct({ data, width: 960, height: 960 }),
    /contrast/,
  );
  assert.throws(() => trimProduct(fixture(".")), /contrast/);
});
