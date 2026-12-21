// Conservative geometry screen, independent of EXIF, file names and skin color.
// Use the orientation of long, continuous edges, not a count of tiny details.
function structure(luma, w, h, vertical) {
  const across = vertical ? w : h,
    along = vertical ? h : w;
  const index = (a, b) => (vertical ? b * w + a : a * w + b);
  const best = new Float32Array(across);
  for (let x = 3; x < across - 3; x++) {
    for (const slope of [
      -0.18, -0.12, -0.06, -0.03, 0, 0.03, 0.06, 0.12, 0.18,
    ]) {
      let sum = 0,
        peak = 0,
        last = 0;
      for (let y = 2; y < along - 2; y++) {
        const z = x + Math.round(slope * (y - along / 2));
        if (z < 2 || z >= across - 2) continue;
        const diff = luma[index(z + 2, y)] - luma[index(z - 2, y)];
        const direction = Math.sign(diff);
        if (Math.abs(diff) >= 14 && direction === last) sum++;
        else {
          sum = Math.max(0, sum - 2);
          if (Math.abs(diff) >= 14) last = direction;
        }
        if (sum > peak) peak = sum;
      }
      best[x] = Math.max(best[x], peak / along);
    }
  }
  let first = 0,
    second = 0;
  for (let i = 0; i < across; i++) if (best[i] > best[first]) first = i;
  for (let i = 0; i < across; i++)
    if (Math.abs(i - first) > across * 0.13) second = Math.max(second, best[i]);
  return [best[first], second];
}
export function roomSignals({ width, height, data }) {
  const k = Math.min(1, 180 / Math.max(width, height));
  const w = Math.max(1, Math.round(width * k)),
    h = Math.max(1, Math.round(height * k));
  const luma = new Uint8Array(w * h);
  let white = 0,
    black = 0,
    sky = 0,
    flat = 0,
    total = 0,
    sq = 0,
    jump = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      const offset = (Math.floor(y / k) * width + Math.floor(x / k)) * 4;
      const r = data[offset],
        g = data[offset + 1],
        b = data[offset + 2];
      const l = (r * 77 + g * 150 + b * 29) >> 8;
      luma[p] = l;
      total += l;
      sq += l * l;
      if (l > 247) white++;
      if (l < 10) black++;
      if (y < h * 0.28 && b > 130 && b > r + 34 && b > g + 12) sky++;
      if (x > 0 && y > 0) {
        const diff = Math.max(
          Math.abs(l - luma[p - 1]),
          Math.abs(l - luma[p - w]),
        );
        if (diff < 3) flat++;
        if (diff > 45) jump++;
      }
    }
  const n = w * h;
  const [v, v2] = structure(luma, w, h, true),
    [a, a2] = structure(luma, w, h, false);
  return {
    v,
    v2,
    a,
    a2,
    sky: sky / n / 0.28,
    white: white / n,
    black: black / n,
    flat: flat / n,
    jump: jump / n,
    spread: Math.sqrt(Math.max(0, sq / n - (total / n) ** 2)),
    mean: total / n,
  };
}

// Reject clear failure modes. A few straight edges alone cannot establish
// that a photo is indoors, so every room goes through a human preview too.
export function photoDecision(pixels, faces, product = false) {
  if (faces.length)
    return {
      block: product
        ? "A face may be visible. Choose a photo of just the product."
        : "A face may be visible. Retake the room without people or reflections.",
    };
  if (product) return {};
  const { width, height } = pixels;
  if (
    Math.min(width, height) < 96 ||
    Math.max(width, height) > Math.min(width, height) * 3.5
  )
    return {
      block:
        "Show more of the room. Choose a larger photo with both a wall and the floor.",
    };
  const { v, v2, a, sky, white, black, flat, jump, spread, mean } =
    roomSignals(pixels);
  if (spread < 9 || mean < 13 || mean > 244)
    return {
      block:
        "There’s too little detail. Try a brighter, in-focus photo of the whole room.",
    };
  if (
    white > 0.46 ||
    black > 0.65 ||
    (white > 0.3 && jump > 0.075 && flat > 0.3)
  )
    return {
      block:
        "This looks like a document, screenshot or cutout. Choose a room photo instead.",
    };
  if (
    (sky > 0.57 && v < 0.55) ||
    (v < 0.25 && a < 0.65) ||
    (v < 0.41 && flat < 0.09 && a < 0.6)
  )
    return {
      block:
        "We couldn’t make out a room. Step back until you can see a wall, a corner and the floor.",
    };
  const review =
    v < 0.43 ||
    v2 < 0.2 ||
    a < 0.21 ||
    sky > 0.34 ||
    flat < 0.12 ||
    flat > 0.95 ||
    spread < 18;
  return { review };
}
export async function checkPhoto(canvas, product) {
  if (!product && Math.min(canvas.width, canvas.height) < 210)
    throw new Error("Choose a room photo at least 210 pixels on each side.");
  const preview = document.createElement("canvas");
  const scale = Math.min(1, 448 / Math.max(canvas.width, canvas.height));
  preview.width = Math.max(1, Math.round(canvas.width * scale));
  preview.height = Math.max(1, Math.round(canvas.height * scale));
  let decision;
  try {
    const { detectFaces } = await import("./faces.mjs");
    const c = preview.getContext("2d", { willReadFrequently: true });
    c.fillStyle = "white";
    c.fillRect(0, 0, preview.width, preview.height);
    c.drawImage(canvas, 0, 0, preview.width, preview.height);
    const pixels = c.getImageData(0, 0, preview.width, preview.height);
    decision = photoDecision(pixels, detectFaces(pixels), product);
  } catch {
    throw new Error(
      "Photo checks couldn’t run. Refresh the page and try again.",
    );
  } finally {
    preview.width = preview.height = 0;
  }
  if (decision.block) throw new Error(decision.block);
  return decision;
}
