import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../style.css", import.meta.url), "utf8");

// Check the layout contract without bringing a browser dependency into the build.
function declarations(selector) {
  const start = css.indexOf(selector + " {");
  assert.ok(start >= 0, selector);
  const block = css.slice(css.indexOf("{", start) + 1, css.indexOf("}", start));
  return Object.fromEntries(
    [...block.matchAll(/([\w-]+):\s*([^;]+);/g)].map(([, key, value]) => [
      key,
      value.trim(),
    ]),
  );
}

test("loading a photo does not determine the shopping tile’s dimensions", () => {
  const tile = declarations(".thumb");
  const img = declarations(".thumb img");
  assert.equal(tile.position, "relative");
  assert.equal(tile.overflow, "hidden");
  assert.equal(img.position, "absolute");
  assert.equal(img["object-fit"], "contain");
  for (const axis of ["width", "height"]) {
    assert.match(img[axis], /^\d+(\.\d+)?%$/);
    assert.ok(parseFloat(img[axis]) > 0 && parseFloat(img[axis]) <= 100);
  }
});

test("product and saved-look previews stay within their dialog columns", () => {
  for (const selector of [".item img", ".modal .savedimage"]) {
    const img = declarations(selector);
    assert.equal(img["object-fit"], "contain");
    assert.equal(img["max-width"], "100%");
    assert.equal(img["min-width"], "0");
  }
});
