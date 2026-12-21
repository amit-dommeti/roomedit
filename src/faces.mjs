// Frontal face detection using the pico v6 cascade. MIT, Copyright (c) 2013
// Nenad Markus. Source version and license in assets/facefinder-LICENSE.txt.
// No identity descriptors, persistent state, image storage or network access.
import encoded from "./facefinder.mjs";

const bytes = Int8Array.from(atob(encoded), (ch) => ch.charCodeAt(0));
const model = new DataView(bytes.buffer);
const header = 24,
  stride = 448;
const count = model.getInt32(12, true);
const factor = model.getInt32(16, true);
if (
  bytes.byteLength !== 209688 ||
  model.getInt32(0, true) !== 6 ||
  model.getInt32(8, true) !== 6 ||
  count !== 468 ||
  factor !== 4096 ||
  model.getInt32(20, true) !== 16
)
  throw new Error("Invalid face detector data");

// Each tree has 63 pixel-pair tests, 64 signed comparison cutoffs, 64
// signed leaf weights and a cumulative rejection threshold. Most windows
// fail in the first few trees.
function classify(gray, center, width, window) {
  let sum = 0,
    threshold = 0;
  for (let tree = header; tree < bytes.length; tree += stride) {
    let node = 1;
    for (let depth = 0; depth < 6; depth++) {
      const i = tree + 4 * (node - 1);
      const a =
        center +
        ((bytes[i] * window) >> 8) * width +
        ((bytes[i + 1] * window) >> 8);
      const b =
        center +
        ((bytes[i + 2] * window) >> 8) * width +
        ((bytes[i + 3] * window) >> 8);
      node = 2 * node + Number(gray[a] - gray[b] <= bytes[tree + 252 + node]);
    }
    sum += model.getInt16(tree + 316 + 2 * (node - 64), true);
    threshold = model.getInt32(tree + 444, true);
    if (sum <= threshold) return 0;
  }
  return (sum - threshold) / factor;
}

// Average adjacent samples to reduce texture noise at larger face scales.
function half({ gray, width, height }) {
  const w = width >> 1,
    h = height >> 1,
    small = new Uint8Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = 2 * y * width + 2 * x;
      small[y * w + x] =
        (gray[i] + gray[i + 1] + gray[i + width] + gray[i + width + 1] + 2) >>
        2;
    }
  return { gray: small, width: w, height: h };
}

function scan(level, scale, step, pad, output) {
  const { gray, width, height } = level;
  // Permit faces near the frame edges without admitting windows whose
  // centers lie in the repeated border.
  const radius = Math.ceil(Math.max(scale / 2, pad / step + 0.27 * scale));
  const jump = Math.max(2, Math.round(scale * 0.073));
  for (let y = radius; y <= height - radius; y += jump) {
    for (let x = radius; x <= width - radius; x += jump) {
      const score = classify(gray, y * width + x, width, scale);
      if (score)
        output.push({
          x: x * step - pad,
          y: y * step - pad,
          size: scale * step,
          score,
        });
    }
  }
}

function related(a, b) {
  const reach = (a.size + b.size) / 2,
    small = Math.min(a.size, b.size);
  const width = Math.min(small, reach - Math.abs(a.x - b.x));
  const height = Math.min(small, reach - Math.abs(a.y - b.y));
  if (width <= 0 || height <= 0) return false;
  const area = width * height;
  return area > 0.3 * (a.size * a.size + b.size * b.size - area);
}

// One result per cluster. Demand agreement between multiple adjacent windows
// to suppress isolated matches on household objects. Scores are sums of
// classifier margins, not probabilities.
function group(windows, width, height) {
  const detections = [];
  windows.sort((a, b) => b.score - a.score);
  for (const peak of windows) {
    if (peak.used) continue;
    let x = 0,
      y = 0,
      size = 0,
      score = 0,
      n = 0;
    for (const w of windows) {
      if (w.used || !related(peak, w)) continue;
      w.used = true;
      x += w.x * w.score;
      y += w.y * w.score;
      size += w.size * w.score;
      score += w.score;
      n++;
    }
    if (n >= 4 && score >= 20) {
      detections.push({
        x: x / score / width,
        y: y / score / height,
        size: size / score / Math.min(width, height),
        score,
      });
    }
  }
  return detections.sort((a, b) => b.score - a.score);
}

// Input is decoded, orientation-correct RGBA. Return normalized centers and
// square sizes relative to the shorter edge. Designed for large, visible faces.
export function detectFaces({ width, height, data }) {
  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width < 1 ||
    height < 1 ||
    Math.max(width, height) > 512 ||
    data.length !== width * height * 4
  )
    throw new RangeError("Expected RGBA thumbnail up to 512 pixels per side");
  const short = Math.min(width, height),
    windows = [];
  const pad = 4 * Math.ceil((0.16 * short) / 4);
  const w = width + pad * 2,
    h = height + pad * 2,
    gray = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const row = Math.min(height - 1, Math.max(0, y - pad)) * width;
    for (let x = 0; x < w; x++) {
      const i = 4 * (row + Math.min(width - 1, Math.max(0, x - pad)));
      gray[y * w + x] =
        (77 * data[i] + 150 * data[i + 1] + 29 * data[i + 2] + 128) >> 8;
    }
  }
  let level = { width: w, height: h, gray },
    step = 1;
  for (let s = Math.max(24, 0.13 * short); s <= 1.18 * short; s *= 1.1) {
    if (s >= step * 96 && step < 4) {
      level = half(level);
      step *= 2;
    }
    scan(level, Math.round(s / step), step, pad, windows);
  }
  return group(windows, width, height);
}
