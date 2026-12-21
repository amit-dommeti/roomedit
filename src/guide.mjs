import { advice } from "./advice.mjs";
import { footprint, groupItems, fits } from "./composition.mjs";
import { categories } from "./catalog.mjs";
const inch = (n) => Math.ceil(n * 100 - 1e-6) / 100 + "″";
export function paletteChips(palette, labels = false) {
  return palette
    .map(
      (c) =>
        '<span class="tone" title="' +
        c.name +
        '"><i style="background:' +
        c.hex +
        '"></i>' +
        (labels ? c.name : "") +
        "</span>",
    )
    .join("");
}

// Render the same plan used by the fit test. No room dimensions are inferred
// from a photograph. Wall art and small objects do not consume floor area.
export function floorPlan(state, items) {
  const g = groupItems(items),
    main = g[state.anchor],
    p = footprint(state, g);
  if (!p.across || !p.deep)
    return p.unknown
      ? '<p class="warn">Add the missing product depth to see a footprint.</p>'
      : "";
  const { min, center, rightX, md, ld, pd, td, across, deep, deskClearance } =
    p;
  const W = Math.max(across, state.zoneWidth || 0),
    H = Math.max(deep, state.zoneDepth || 0);
  const scale = Math.min(395 / W, 207 / H);
  const list = [],
    shapes = [];
  const draw = (name, x, y, w, h, fill, stroke, dash = false) => {
    if (!w || !h) return;
    const X = (x - w / 2) * scale,
      Y = y * scale;
    shapes.push(
      '<rect x="' +
        X +
        '" y="' +
        Y +
        '" width="' +
        w * scale +
        '" height="' +
        h * scale +
        '" rx="3" fill="' +
        fill +
        '" stroke="' +
        stroke +
        '" ' +
        (dash ? 'stroke-dasharray="5 4"' : "") +
        " />",
    );
    list.push(name + " " + inch(w) + " × " + inch(h));
    if (Math.min(w, h) * scale > 14)
      shapes.push(
        '<text x="' +
          x * scale +
          '" y="' +
          (y + h / 2) * scale +
          '" fill="#22392c" font-family="sans-serif" font-weight="600" text-anchor="middle" dy=".36em" font-size="12">' +
          list.length +
          "</text>",
      );
  };
  if (g.rug)
    draw(
      "Rug",
      center,
      p.rugY,
      g.rug.width,
      g.rug.height,
      "#f2e2c8",
      "#bf996b",
    );
  if (main)
    draw(
      categories[state.anchor],
      center,
      0,
      main.width,
      md,
      "#bfd1c2",
      "#66836a",
    );
  if (g.plant)
    draw(
      "Plant",
      g.plant.width / 2 - min,
      0,
      g.plant.width,
      pd,
      "#a9bf8f",
      "#667e58",
    );
  if (g.lamp) draw("Lamp", rightX, 0, g.lamp.width, ld, "#f5ce90", "#b88349");
  if (g.table)
    draw("Table", rightX, p.surfaceY, g.table.width, td, "#e1b29b", "#99664e");
  if (deskClearance)
    draw("Chair movement", center, md, 42, 42, "#fffdf49c", "#667b72", true);
  const miss = !fits(state, g);
  const summary = inch(across) + " × " + inch(deep);
  const bounds =
    state.zoneWidth || state.zoneDepth
      ? '<rect x="0" y="0" width="' +
        (state.zoneWidth || W) * scale +
        '" height="' +
        (state.zoneDepth || H) * scale +
        '" fill="none" stroke-width="2" stroke="' +
        (miss ? "#9f381a" : "#325744") +
        '" stroke-dasharray="7 3"/>'
      : "";
  const issues = [];
  if (state.zoneWidth && across > state.zoneWidth + 1e-6)
    issues.push(inch(across - state.zoneWidth) + " too wide");
  if (state.zoneDepth && deep > state.zoneDepth + 1e-6)
    issues.push(inch(deep - state.zoneDepth) + " too deep");
  return (
    '<section class="planView"><div class="row"><h3>' +
    (p.unknown ? "Partial layout" : "Suggested layout") +
    "</h3><strong>" +
    summary +
    "</strong></div>" +
    '<svg role="img" aria-label="Proposed floor layout with the wall at the top" viewBox="-4 -10 ' +
    (W * scale + 8) +
    " " +
    (H * scale + 16) +
    '"><path d="M0 -5H' +
    W * scale +
    '" stroke="#544635" stroke-width="3"/>' +
    shapes.join("") +
    bounds +
    "</svg>" +
    "<ol>" +
    list.map((t) => "<li>" + t + "</li>").join("") +
    "</ol>" +
    (miss
      ? '<p class="warn">Locked pieces make this arrangement ' +
        issues.join(" and ") +
        ".</p>"
      : "") +
    (p.unknown
      ? '<p class="warn">Missing custom depth. Measure the full footprint before buying.</p>'
      : "") +
    "<small>Wall at the top. Dimensions show the suggested arrangement in inches. Moving a pin changes only the photo. Leave room for doors, walking and moving parts.</small></section>"
  );
}
export function guide(state, items) {
  const { palette, steps } = advice(state, items);
  const body = steps.map(
    ({ title, body }) =>
      '<div class="designStep"><h3>' + title + "</h3><p>" + body + "</p></div>",
  );
  return (
    '<div class="toneRow">' +
    paletteChips(palette, true) +
    "</div>" +
    body.shift() +
    floorPlan(state, items) +
    body.join("")
  );
}
