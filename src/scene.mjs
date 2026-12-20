import { photo } from "./catalog.mjs";

const images = new Map();
export function preload(p) {
  if (images.has(p.id)) return images.get(p.id).promise;
  const img = new Image();
  const promise = new Promise((resolve, reject) => {
    img.onload = () => resolve(img);
    img.onerror = reject;
  });
  images.set(p.id, { img, promise });
  img.src = photo(p);
  return promise;
}
export function unload(id) {
  images.delete(id);
}
export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

// Score a small luminance map for a clear wall/floor region. It only seeds
// placement; no semantic detection or inference of real-world dimensions.
export function suggest(img) {
  const canvas = document.createElement("canvas");
  canvas.width = 80;
  canvas.height = 60;
  const c = canvas.getContext("2d");
  c.drawImage(img, 0, 0, 80, 60);
  const a = c.getImageData(0, 0, 80, 60).data;
  const lum = (i) =>
    0.299 * a[i * 4] + 0.587 * a[i * 4 + 1] + 0.114 * a[i * 4 + 2];
  let best = Infinity,
    x = 0.5,
    y = 0.78;
  for (let i = 28; i <= 52; i += 3) {
    for (let j = 36; j <= 51; j += 3) {
      let edges = 0,
        boundary = 0;
      for (let u = i - 22; u < i + 22; u++) {
        boundary += Math.min(
          50,
          Math.abs(lum(80 * j + u) - lum(80 * (j - 1) + u)),
        );
        for (let v = j - 25; v < j; v++) {
          const k = 80 * v + u;
          edges += Math.min(
            80,
            Math.abs(lum(k) - lum(k - 1)) + Math.abs(lum(k) - lum(k - 80)),
          );
        }
      }
      const score =
        edges / 1100 -
        boundary / 125 +
        Math.abs(i - 40) * 0.15 +
        Math.abs(j - 46) * 0.16;
      if (score < best) {
        best = score;
        x = i / 80;
        y = j / 60;
      }
    }
  }
  return { x, y };
}
function shadow(c, x, y, w, h, intensity) {
  c.save();
  c.translate(x, y);
  c.scale(w, h);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, "rgba(39,22,8," + intensity + ")");
  g.addColorStop(1, "rgba(46,30,9,0)");
  c.fillStyle = g;
  c.fillRect(-1, -1, 2, 2);
  c.restore();
}
function floorRug(c, img, x, y, w, h) {
  // Scan lines foreshorten the back edge and widen the front edge.
  const rows = Math.ceil(h);
  c.save();
  c.globalAlpha = 0.96;
  c.globalCompositeOperation = "multiply";
  for (let i = 0; i < rows; i++) {
    const t = i / rows,
      k = (0.78 + 0.22 * t) * w;
    c.drawImage(
      img,
      0,
      t * img.height,
      img.width,
      img.height / rows,
      x - k / 2,
      Math.round(y - h) + i,
      k,
      1,
    );
  }
  c.restore();
}
function glow(c, x, y, r) {
  let grad = c.createRadialGradient(x, y, 0, x, y, r);
  grad.addColorStop(0, "rgba(255,224,146,.91)");
  grad.addColorStop(0.27, "rgba(255,163,49,.42)");
  grad.addColorStop(1, "rgba(255,158,29,0)");
  c.save();
  c.globalCompositeOperation = "screen";
  c.fillStyle = grad;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
  c.restore();
}
const positions = {
  desk: [-0.044, 0.088],
  sofa: [-0.037, 0.121],
  chair: [-0.055, 0.122],
  plant: [-0.259, 0.05],
  table: [0.157, 0.132],
  lamp: [0.244, 0.044],
  rug: [0, 0.225],
  art: [-0.018, -0.306],
  sound: [0.17, 0.07],
};
export function paint(canvas, room, items, evening = false, before = false) {
  const { img, layout, base } = room;
  const W = canvas.width,
    H = canvas.height,
    c = canvas.getContext("2d");
  c.drawImage(img, 0, 0, W, H);
  if (before) return [];
  const unit = Math.min(W / 133, H / 95);
  const rects = [];
  const order = [
    "rug",
    "art",
    "plant",
    "lamp",
    "chair",
    "desk",
    "sofa",
    "table",
    "sound",
  ];
  const large = items.some((p) => ["desk", "sofa"].includes(p.category));
  for (const k of order) {
    const p = items.find((o) => o.category === k);
    if (!p) continue;
    const bitmap = images.get(p.id)?.img;
    if (!bitmap?.naturalWidth) continue;
    const adj = layout[k] || {};
    const size = unit * (adj.size || 1);
    let h = Math.min(
      p.height * size * (k === "art" ? 1.1 : k === "chair" ? 1.1 : 1),
      H * 0.94,
    );
    let w = (h * bitmap.width) / bitmap.height;
    if (k === "sofa" || k === "desk") {
      w = Math.min(p.width * size, W * 0.78);
    }
    if (k === "rug") {
      w = size * p.width * 1.34;
      h = size * p.height * 0.31;
    } else if (k === "plant") w = Math.min(size * p.width * 1.26, w);
    if (w > W * 0.96) {
      h *= (W * 0.96) / w;
      w = W * 0.96;
    }
    const offsets =
      (large &&
        {
          plant: [-0.332, 0.046],
          lamp: [0.286, 0.042],
          table: [0.24, 0.16],
          art: [-0.024, -0.315],
        }[k]) ||
      positions[k];
    let x = base.x * W + offsets[0] * unit * 133,
      y = base.y * H + offsets[1] * unit * 95;
    const table = rects.find((r) => r.k === "table");
    if (k === "sound") {
      const surface = rects.find((r) => r.k === "desk") || table;
      if (surface) {
        x = surface.x + (surface.k === "desk" ? surface.w * 0.27 : 0);
        y = surface.y - surface.h * 0.94;
      } else y = (base.y + 0.07) * H;
    }
    x = clamp((adj.x ?? x / W) * W, w / 2, W - w / 2);
    y = clamp((adj.y ?? y / H) * H, h, H);
    const rect = { x, y, w, h, k, p };
    rects.push(rect);
    if (k === "rug") {
      floorRug(c, bitmap, x, y, w, h);
      continue;
    }
    c.save();
    if (k === "art" && p.frame) {
      const margin = w * 0.065;
      c.shadowColor = "rgba(34,20,10,.46)";
      c.shadowBlur = w * 0.055;
      c.shadowOffsetX = w * 0.032;
      c.shadowOffsetY = w * 0.04;
      c.fillStyle = p.frame;
      c.fillRect(
        x - w / 2 - margin,
        y - h - margin,
        w + 2 * margin,
        h + 2 * margin,
      );
      c.shadowColor = "transparent";
      c.fillStyle = "#fff9e9";
      c.fillRect(
        x - w / 2 - margin * 0.6,
        y - h - margin * 0.6,
        w + margin * 1.2,
        h + margin * 1.2,
      );
    } else {
      const width =
        k === "plant" ? w * 0.27 : k === "chair" ? w * 0.59 : w * 0.52;
      shadow(c, x + width * 0.47, y - h * 0.044, width * 1.65, h * 0.087, 0.36);
      shadow(c, x, y - h * 0.036, width * 1.03, h * 0.078, 0.67);
      c.shadowColor = "rgba(44,28,14,.18)";
      c.shadowBlur = unit;
      c.shadowOffsetX = unit * 0.72;
      c.shadowOffsetY = unit * 0.5;
    }
    c.drawImage(bitmap, x - w / 2, y - h, w, h);
    c.restore();
  }
  if (evening) {
    c.fillStyle = "rgba(24,21,39,.54)";
    c.fillRect(0, 0, W, H);
    const lamp = rects.find((r) => r.k === "lamp");
    if (lamp) {
      const { x, y, w, h } = lamp;
      const cx = lamp.p.style === 1 ? x - w * 0.32 : x;
      const cy = y - h * (lamp.p.style === 1 ? 0.96 : 0.86);
      glow(c, cx, cy, h * 0.78);
      glow(c, cx, cy, h * 0.16);
    }
  }
  // Putting the first hit on the topmost piece also works at overlapping edges.
  return rects.reverse();
}
