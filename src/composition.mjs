import { depth, armHeight, pile } from "./advice.mjs";
const id = (p) => p?.visualId ?? p?.id;
const extensions = {
  "lamp-1": 17.5,
  "lamp-2": 10,
  "lamp-3": 8,
  "lamp-4": 39,
  "plant-1": 20,
  "plant-2": 30,
  "plant-3": 8,
  "plant-4": 26,
};
export const frontToBack = (p) =>
  p
    ? (depth[id(p)] ??
      extensions[id(p)] ??
      (p.category === "table" && (!p.custom || p.visualId)
        ? p.width
        : p.depth) ??
      0)
    : 0;
const span = (p) => p?.width ?? 0;

// One simple layout in inches. A plant occupies the left strip. On the right
// the lamp sits behind the end table. A rug can extend below the entire group.
// These bounds are for the proposed arrangement, independent of photo pixels.
export function footprint(state, group) {
  const { plant, lamp, table, rug } = group,
    main = group[state.anchor];
  const office = !!main && main.category === "desk";
  const left = span(plant),
    middle = Math.max(span(main), office ? 42 : 0),
    right = Math.max(span(lamp), span(table));
  const leftGap = left && middle ? 2 : 0,
    rightGap = right && (middle || left) ? 2 : 0;
  const center = left + leftGap + middle / 2;
  const line = left + leftGap + middle + rightGap + right;
  const min = Math.min(0, center - span(rug) / 2),
    max = Math.max(line, center + span(rug) / 2);
  const md = frontToBack(main),
    ld = frontToBack(lamp),
    pd = frontToBack(plant),
    td = frontToBack(table);
  const deskClearance = office ? 42 : 0;
  const surfaceY = table ? Math.max(lamp ? ld + 2 : 0, md - td) : 0;
  // Slide the rug forward just enough to cover the chair's full travel.
  // A rug shorter than the movement zone starts at the desk's front edge.
  const rugY = !rug
    ? 0
    : office
      ? Math.min(md, Math.max(0, md + deskClearance - rug.height))
      : md * 0.22;
  const across = max - min,
    deep = Math.max(
      md + deskClearance,
      pd,
      ld,
      surfaceY + td,
      rugY + (rug?.height || 0),
    );
  return {
    across,
    deep,
    center: center - min,
    min,
    md,
    ld,
    pd,
    td,
    surfaceY,
    rugY,
    rightX: line - right / 2 - min,
    deskClearance,
    unknown: !!(
      (main && !md) ||
      (table && !td) ||
      (lamp && !ld) ||
      (plant && !pd)
    ),
  };
}
export const groupItems = (items) =>
  Object.fromEntries(items.map((p) => [p.category, p]));
export function fits(state, group) {
  if (!state.zoneWidth && !state.zoneDepth) return true;
  const { across, deep } = footprint(state, group);
  return (
    (!state.zoneWidth || across <= state.zoneWidth + 1e-6) &&
    (!state.zoneDepth || deep <= state.zoneDepth + 1e-6)
  );
}

// Give function precedence over filler when a constrained plan cannot buy
// everything. Scores are internal ordering weights, never quality percentages.
const priorities = {
  chair: { lamp: 140, table: 108, rug: 69, plant: 35, art: 29 },
  desk: { lamp: 150, table: 48, rug: 69, plant: 39, art: 35 },
  sofa: { lamp: 100, table: 110, rug: 120, plant: 35, art: 29 },
};
export function pieceValue(state, p) {
  const k = p.category,
    primary = k === state.anchor;
  const match = p.style === state.style || p.style === -1;
  let value = primary ? 1000 : (priorities[state.anchor]?.[k] ?? 60);
  if (match) value += primary ? 70 : 18;
  if (k === "lamp" && id(p) === "lamp-2") {
    if (state.taskLight) value += 120;
    else if (!state.off.includes(state.anchor) && state.anchor === "desk")
      value += state.style === 1 ? 43 : 13;
    else if (!state.off.includes(state.anchor) && state.anchor === "chair")
      value += 7;
  }
  if (state.anchor === "desk" && state.rolling && k === "rug") {
    // Avoid a thick weave under wheels, even if it matches the selected style.
    const height = pile[id(p)];
    if (height > 0.35) value -= 100;
    else if (height <= 0.2) value += 12;
  }
  return value;
}
const wood = new Set(["desk-1", "desk-2", "desk-4", "chair-2", "chair-4"]);
export function balance(state, g) {
  const { lamp, art, rug, table } = g,
    main = g[state.anchor];
  let bonus = 0;
  const base = id(main),
    light = id(lamp),
    floor = id(rug),
    print = id(art),
    side = id(table);
  if (main && rug && state.anchor === "sofa" && rug.width < main.width + 12)
    bonus -= 45;
  if (table && armHeight[base] && Math.abs(armHeight[base] - table.height) > 3)
    bonus -= 5;
  if (main && lamp && lamp.style === main.style && lamp.style === state.style)
    bonus += 8;
  if (light === "lamp-2" && side === "table-2") bonus += 3;
  if (wood.has(base) && (side === "table-1" || light === "lamp-1")) bonus += 4;
  if (floor === "rug-2" && print === "art-2") bonus += 4;
  if (floor === "rug-4" && print === "art-4") bonus += 4;
  if (floor === "rug-3" && light === "lamp-3") bonus += 3;
  // A third unrelated punch of saturated pattern can overwhelm a small room.
  if (side === "table-4" && floor === "rug-2" && print === "art-4") bonus -= 8;
  return bonus;
}
