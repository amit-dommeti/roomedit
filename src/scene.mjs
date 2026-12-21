import { photo, layouts, styles } from "./catalog.mjs";
import { footprint, groupItems } from "./composition.mjs";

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

// A finished illustration is valid for exactly one inventory and light setting.
// Selection order, price edits and locks don't change a product's appearance.
const scenes = new Map();
const signature = (ids, evening) =>
  (evening ? "dusk/" : "day/") + [...ids].sort().join(",");
for (const anchor of Object.keys(layouts)) {
  for (const i of styles.keys()) {
    const ids = [anchor, "art", "plant", "lamp", "table", "rug"].map(
      (k) => k + "-" + (i + 1),
    );
    scenes.set(signature(ids, i === 1), ids[0]);
    if (ids[0] === "chair-1") scenes.set(signature(ids, true), "chair-evening");
  }
}
// At the starting budget the planner substitutes a less expensive rug and plant.
scenes.set(
  signature(
    ["sofa-1", "art-1", "plant-3", "lamp-1", "table-1", "rug-3"],
    false,
  ),
  "sofa-budget",
);
export function sceneKey(room, items, evening = false) {
  if (!room.sample || Object.keys(room.layout).length) return null;
  return (
    scenes.get(
      signature(
        items.map((p) => p.visualId ?? p.id),
        evening,
      ),
    ) ?? null
  );
}
export function loadScene(key) {
  if (!key) return Promise.resolve();
  const src =
    key === "evening" ? "assets/evening.webp" : "assets/looks/" + key + ".webp";
  return preload({ id: "scene-" + key, src }).catch(() => null);
}
const finished = (key) => {
  const img = key && images.get("scene-" + key)?.img;
  return img?.complete && img.naturalWidth ? img : null;
};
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
// Scene measurements are normalized to the empty sample, including the wall
// return at x=.28 and the start of the passage at x=.746. Uploaded photos
// use a separate, movable origin determined from their own pixels.
const study = {
  chair: [0.443, 0.794, 0.219],
  desk: [0.481, 0.742, 0.187],
  sofa: [0.461, 0.787, 0.212],
  plant: [0.291, 0.699, 0.32],
  lamp: [0.655, 0.732, 0.352],
  table: [0.589, 0.827, 0.147],
  art: [0.485, 0.498, 0.175],
  rug: [0.468, 0.911, 0.224],
  sound: [0.57, 0.766, 0.024],
};
const normalHeight = {
  chair: 30,
  sofa: 32,
  desk: 30,
  plant: 61,
  lamp: 60,
  table: 20,
  art: 24,
  rug: 60,
  sound: 3,
};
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
function floorRug(c, img, r, angled) {
  const { x, y, w, h } = r;
  const rows = Math.max(1, Math.round(h));
  c.save();
  c.translate(x, y);
  // Parallel lines on the floor run toward a vanishing point off camera.
  if (angled) c.transform(1, 0.115, 0, 1, 0, 0);
  for (let pass = 0; pass < 2; pass++) {
    c.globalCompositeOperation = pass ? "multiply" : "source-over";
    c.globalAlpha = pass ? 0.4 : 0.68;
    for (let i = 0; i < rows; i++) {
      const t = i / rows,
        k = angled ? 0.69 + 0.31 * t : 0.78 + 0.22 * t,
        spread = k * w;
      const shift = angled ? w * (0.11 - 0.19 * t) : 0;
      const v = t / k,
        end = (i + 1) / rows / (k + (angled ? 0.31 : 0.22) / rows);
      c.drawImage(
        img,
        0,
        v * img.height,
        img.width,
        (end - v) * img.height,
        shift - spread / 2,
        i - rows,
        spread,
        1,
      );
    }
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
// Project the suggested plan around the clear region of an uploaded photo.
// Preserve breathing room at the sides and keep the table out of the chair lane.
export function composition(items, room, W, H) {
  const g = groupItems(items);
  const anchor = Object.keys(layouts).find((k) => g[k]);
  if (room.sample || !anchor) return null;
  const f = footprint({ anchor }, g);
  const unit = Math.min(W / 121, H / 92, (W * 0.91) / Math.max(1, f.across));
  const x = clamp(
    room.base.x * W,
    (f.center + 3) * unit,
    W - (f.across - f.center + 3) * unit,
  );
  const y = clamp(room.base.y * H, 0.67 * H, 0.84 * H);
  const offset = (value) => x + (value - f.center) * unit;
  const points = {
    [anchor]: [x, y],
    rug: [x, y + unit * 10],
    table: [offset(f.rightX), y + unit * 2],
    lamp: [offset(f.rightX), y - unit * 6],
    plant: [offset((g.plant?.width || 0) / 2 - f.min), y - unit * 6],
    art: [
      x -
        (anchor === "sofa" && g.art?.width < g[anchor].width / 2
          ? g[anchor].width * unit * 0.19
          : 0),
      y - unit * (g[anchor].height + (anchor === "desk" ? 16 : 9)),
    ],
  };
  return { points, unit };
}
export function place(p, bitmap, W, H, room, large, rects, proposed = null) {
  const k = p.category,
    adj = room.layout[k] || {},
    angled = room.sample;
  const unit = proposed?.unit ?? Math.min(W / 133, H / 95),
    { base } = room;
  const [u, v, extent] = study[k];
  const offsets =
    (large &&
      {
        plant: [-0.332, 0.046],
        lamp: [0.286, 0.042],
        table: [0.24, 0.16],
        art: [-0.024, -0.315],
      }[k]) ||
    positions[k];
  const fallbackX = base.x * W + offsets[0] * unit * 133,
    fallbackY = base.y * H + offsets[1] * unit * 95;
  let x = angled ? u * W : fallbackX,
    y = angled ? v * H : fallbackY;
  if (proposed?.points[k]) [x, y] = proposed.points[k];
  if (angled && large) {
    if (k === "plant") x = 0.253 * W;
    if (k === "lamp") x = 0.677 * W;
    if (k === "table") x = 0.655 * W;
    if (k === "art") y = 0.458 * H;
  }
  if (k === "sound") {
    const surface =
      rects.find((r) => r.k === "desk") || rects.find((r) => r.k === "table");
    if (surface) {
      x = surface.x + (surface.k === "desk" ? surface.w * 0.27 : 0);
      y = surface.y - surface.h * 0.94;
    }
  }
  const referenceY = y / H;
  x = (adj.x ?? x / W) * W;
  y = (adj.y ?? referenceY) * H;
  // Keep the size anchored to the starting depth rather than compounding
  // changes across a sequence of drags. Art stays on its wall.
  const depth =
    k === "art" || k === "rug" || k === "sound"
      ? 1
      : clamp(1 + (y / H - referenceY) * 1.12, 0.68, 1.32);
  const size =
    (angled ? (extent * H) / normalHeight[k] : unit) * depth * (adj.size || 1);
  let h = Math.min(
    p.height *
      size *
      (!angled && !proposed && ["art", "chair"].includes(k) ? 1.1 : 1),
    0.94 * H,
  );
  let w = (h * bitmap.width) / bitmap.height;
  if (k === "desk" || k === "sofa") w = p.width * size;
  if (k === "plant") w = Math.min(p.width * size * 1.4, w);
  if (k === "rug") {
    w =
      (angled
        ? (W * 0.594 * p.width) / 84
        : unit * p.width * (proposed ? 1.11 : 1.34)) * (adj.size || 1);
    h =
      (angled ? (H * 0.212 * p.height) / 60 : unit * p.height * 0.31) *
      (adj.size || 1);
  }
  const shrink = Math.min(1, (0.96 * W) / w, (0.94 * H) / h);
  w *= shrink;
  h *= shrink;
  x = clamp(x, w / 2, W - w / 2);
  y = clamp(y, h, H);
  return { x, y, w, h, k, p };
}
export function paint(canvas, room, items, evening = false, before = false) {
  const { img } = room,
    W = canvas.width,
    H = canvas.height,
    c = canvas.getContext("2d");
  const dusk = !before && room.sample && evening && finished("evening");
  const scene = !before && finished(sceneKey(room, items, evening));
  c.drawImage(scene || dusk || img, 0, 0, W, H);
  if (before) return [];
  const rects = [],
    unit = Math.min(W / 133, H / 95);
  const large = items.some((p) => ["desk", "sofa"].includes(p.category));
  const proposed = composition(items, room, W, H);
  for (const k of [
    "rug",
    "art",
    "plant",
    "lamp",
    "chair",
    "desk",
    "sofa",
    "table",
    "sound",
  ]) {
    const p = items.find((o) => o.category === k);
    if (!p) continue;
    const bitmap = images.get(p.id)?.img;
    if (bitmap?.naturalWidth)
      rects.push(place(p, bitmap, W, H, room, large, rects, proposed));
  }
  const order = (r) => ({ rug: -2, art: -1, sound: 2 })[r.k] ?? r.y / H;
  rects.sort((a, b) => order(a) - order(b));
  if (scene) return rects.reverse();
  const rug = rects.find((r) => r.k === "rug");
  if (rug) floorRug(c, images.get(rug.p.id).img, rug, room.sample);
  // Only the demo has a known window direction. Project each silhouette
  // onto the floor first, so its shadow never falls over a nearer product.
  if (room.sample && !evening && "filter" in c) {
    for (const { x, y, w, h, k, p } of rects) {
      if (["art", "rug", "sound"].includes(k)) continue;
      c.save();
      c.translate(x, y);
      c.transform(1, 0.09, -0.72, -0.12, 0, 0);
      c.globalAlpha = 0.23;
      c.filter = "brightness(0) blur(" + Math.max(1, unit * 0.38) + "px)";
      c.drawImage(images.get(p.id).img, -w / 2, -h, w, h);
      c.restore();
    }
  }
  for (const rect of rects) {
    const { x, y, w, h, k, p } = rect,
      bitmap = images.get(p.id).img;
    if (k === "rug") continue;
    c.save();
    if (room.sample && ["art", "desk", "sofa"].includes(k)) {
      // Keep the verticals plumb and project the top toward the wall corner.
      c.translate(x, y);
      c.transform(1, k === "art" ? -0.04 : 0.054, 0, 1, 0, 0);
      c.translate(-x, -y);
    }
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
        k === "plant"
          ? w * 0.195
          : k === "lamp"
            ? w * 0.41
            : k === "chair"
              ? w * 0.54
              : w * 0.51;
      // Soft cast shadow toward the hall plus a narrow contact patch. The
      // shadow's shape follows the width of the base, not the canopy or shade.
      const lift = k === "plant" || k === "lamp" ? 0.013 : 0.035;
      c.save();
      c.translate(x, y - h * lift);
      c.rotate(0.085);
      shadow(
        c,
        width * 0.65,
        0,
        width * 1.75,
        Math.min(h * 0.12, w * 0.22),
        0.39,
      );
      shadow(c, 0, 0, width * 1.18, Math.min(h * 0.085, w * 0.115), 0.56);
      shadow(c, 0, 0, width, Math.min(h * 0.032, w * 0.06), 0.63);
      c.restore();
      c.shadowColor = "rgba(44,28,14,.21)";
      c.shadowBlur = unit * 0.5;
      c.shadowOffsetX = unit * 0.32;
      c.shadowOffsetY = unit * 0.18;
    }
    if (room.sample && !p.custom)
      c.filter = dusk
        ? "brightness(.74) saturate(.88) sepia(.23)"
        : "brightness(.95) saturate(.92) sepia(.09)";
    c.drawImage(bitmap, x - w / 2, y - h, w, h);
    c.restore();
  }
  if (evening) {
    if (!dusk) {
      c.fillStyle = "rgba(24,21,39,.46)";
      c.fillRect(0, 0, W, H);
    }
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
