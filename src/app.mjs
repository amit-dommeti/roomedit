import { advice } from "./advice.mjs";
import { frontToBack } from "./composition.mjs";
import { guide, paletteChips } from "./guide.mjs";
import {
  catalog,
  categories,
  choices,
  layouts,
  photo,
  styles,
  checkedPriceDate,
} from "./catalog.mjs?v=4";
import {
  plan,
  layout,
  initial,
  explain,
  priceText as money,
  total,
  csv,
  choose,
  omit,
  safeLink,
} from "./plan.mjs?v=3";
import {
  paint,
  suggest,
  clamp,
  preload,
  unload,
  loadScene,
  sceneKey,
} from "./scene.mjs?v=3";
import { readPhoto } from "./photos.mjs?v=3";
import { icon } from "./icons.mjs";

const $ = (id) => document.getElementById(id);
const canvas = $("canvas"),
  stage = $("stage"),
  dialog = $("dialog");
const esc = (value) =>
  String(value).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
const pressed = (node, on) => node.setAttribute("aria-pressed", String(!!on));
const inventory = catalog.slice(),
  rooms = [],
  saved = [];
let state = initial(),
  room,
  items = [],
  rects = [],
  before = false,
  split = false,
  pins = true,
  toastTimer,
  customId = 0,
  loading = false;
const product = (id) => inventory.find((p) => p.id === id);
const current = (k) => items.find((p) => p.category === k);
const currentPhoto = () => rooms.indexOf(room);
const roomName = (r) =>
  rooms.indexOf(r) ? "Angle " + rooms.indexOf(r) : "Sample room";
const dollars = (n) => money(n / 100);
const desc = (p) => esc(p.brand) + " · " + esc(p.retailer);
const priceNote = (p) => {
  const date = checkedPriceDate(p);
  return date ? "Price checked " + date : "";
};
const art = (p) =>
  p.frame
    ? '<a download="Roomedit-' +
      p.id +
      '.webp" href="' +
      photo(p) +
      '">' +
      icon("download") +
      " Download art sample</a>"
    : "";
const storeLink = (p, label = "View at " + p.retailer, cls = "") =>
  p.url
    ? '<a class="' +
      cls +
      '" href="' +
      esc(safeLink(p.url)) +
      '" rel="noopener noreferrer" target="_blank">' +
      esc(label) +
      icon("external") +
      "</a>"
    : "";
const thumb = (p, cls = "") =>
  '<img alt="" class="' + cls + '" src="' + photo(p) + '">';
const carousel = () => document.querySelectorAll(".vibe");
function notify(message) {
  $("toast").textContent = message;
  $("toast").classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $("toast").classList.remove("show"), 4300);
}
function modal(title, html) {
  $("dialogBody").innerHTML =
    '<div class="modal"><div class="row"><h2 id="modalTitle">' +
    esc(title) +
    '</h2><button aria-label="Close" class="close" data-action="close">' +
    icon("close") +
    "</button></div>" +
    html +
    "</div>";
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  $("dialogBody").querySelector(".close").focus({ preventScroll: true });
}
dialog.onclick = (e) => {
  if (e.target === dialog) dialog.close();
};
const status = (s = state, list = items) => {
  const { over, gap, excluded, widthConflict, zoneConflict } = explain(s, list);
  let a = [];
  if (over > 0)
    a.push(
      "Locked pieces are " +
        dollars(over) +
        " over budget. Unlock a piece or raise the limit.",
    );
  else if (gap > 0) a.push(dollars(gap) + " below your target range.");
  if (widthConflict)
    a.push(
      "Locked " +
        categories[s.anchor].toLowerCase() +
        " exceeds your width limit.",
    );
  if (zoneConflict)
    a.push(
      "Locked items exceed the space you entered. See the floor plan for dimensions.",
    );
  if (
    s.taskLight &&
    !s.off.includes("lamp") &&
    !list.some((p) => (p.visualId ?? p.id) === "lamp-2")
  )
    a.push(
      "No adjustable task light in this set. Check the budget, space or locked lamp.",
    );
  if (excluded.length && over <= 0)
    a.push(
      "Left out for budget or fit — " +
        excluded.map((k) => categories[k].toLowerCase()).join(", ") +
        ".",
    );
  return a.join(" ");
};
function render() {
  items = plan(state, inventory);
  $("layout").value = state.anchor;
  const notes = advice(state, items);
  $("tones").innerHTML = paletteChips(notes.palette);
  $("idea").textContent = items.length
    ? notes.steps[0].body
    : "Choose pieces or adjust your budget to start a plan.";
  const { spent, over, widthConflict, zoneConflict } = explain(state, items);
  $("cap").value = state.budget;
  let max = Math.max(1500, Math.ceil(state.budget / 500) * 500);
  $("budget").max = max;
  $("budget").value = state.budget;
  $("budget").style.setProperty("--progress", (state.budget / max) * 100 + "%");
  $("rangeEnd").textContent = money(max);
  $("minimum").textContent = state.min
    ? "Target from " + money(state.min)
    : "$0";
  $("warning").textContent = status();
  $("summary").textContent =
    items.length +
    " " +
    (items.length === 1 ? "piece" : "pieces") +
    " · " +
    (over > 0 ? dollars(over) + " over" : dollars(-over) + " left");
  $("summary").classList.toggle(
    "issue",
    over > 0 || widthConflict || zoneConflict,
  );
  $("total").textContent = dollars(spent);
  $("vibelabel").textContent = items.filter((p) => state.locked[p.category])
    .length
    ? items.filter((p) => state.locked[p.category]).length + " locked"
    : "";
  $("settings").classList.toggle(
    "on",
    !!(
      state.widthLimit ||
      state.zoneWidth ||
      state.zoneDepth ||
      state.taskLight ||
      (state.anchor === "desk" && state.rolling) ||
      state.min ||
      items.filter((p) => state.locked[p.category]).length ||
      state.off.length > 1
    ),
  );
  carousel().forEach((el, i) => pressed(el, state.style === i));
  $("cards").innerHTML =
    items
      .map(
        (p) => `<article class="card">
 <button class="thumb" data-action="detail" data-key="${p.category}" aria-label="Edit ${esc(p.name)}">${thumb(p)}<span>${icon(state.locked[p.category] ? "lock" : "swap")}</span></button>
 <button class="textlink" data-action="detail" data-key="${p.category}">${esc(p.name)}</button>
 <small>${esc(p.retailer)}</small><div class="price">${money(p.price)}${storeLink(p, "Shop")}</div></article>`,
      )
      .join("") ||
    '<p class="muted">No pieces yet. Raise the budget or add a piece.</p>';
  $("angles").innerHTML =
    rooms.length > 1
      ? rooms
          .map(
            (r, i) =>
              `<button data-action="angle" data-key="${i}" aria-label="${roomName(r)}" aria-pressed="${r === room}"><img src="${r.img.src}" alt=""></button>`,
          )
          .join("") +
        (currentPhoto()
          ? '<button class="delete" data-action="delete">Remove photo</button>'
          : "")
      : "";
  draw();
  savedStatus();
}
function draw() {
  const { naturalWidth: w, naturalHeight: h } = room.img;
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  if (!stage.classList.contains("zoom")) {
    stage.style.aspectRatio = w / h;
    stage.style.maxWidth =
      w / h < 1.1 ? "min(100%," + (w / h) * 72 + "vh)" : "100%";
    stage.style.margin = "0 auto";
  } else {
    stage.style.maxWidth = "none";
    stage.style.aspectRatio = "auto";
  }
  rects = paint(canvas, room, items, state.evening, before);
  canvas.setAttribute(
    "aria-label",
    roomName(room) +
      (before
        ? " before styling"
        : ", " +
          styles[state.style] +
          ". " +
          items.map((p) => p.name).join(", ")),
  );
  $("sceneName").textContent = roomName(room);
  pressed($("before"), before);
  pressed($("after"), !before && !split);
  pressed($("split"), split);
  $("comparison").hidden = !split;
  if (split && $("original").src !== room.img.src)
    $("original").src = room.img.src;
  if (!split) $("original").removeAttribute("src");
  pressed($("pins"), pins);
  pressed($("night"), state.evening);
  $("night").innerHTML = icon(state.evening ? "sun" : "moon");
  $("save").hidden = before || split;
  $("sceneName").hidden = split;
  syncPins();
}
function syncPins() {
  const box = canvas.getBoundingClientRect(),
    outer = stage.getBoundingClientRect();
  const ratio = Math.min(box.width / canvas.width, box.height / canvas.height);
  const ox = box.x - outer.x + (box.width - canvas.width * ratio) / 2,
    oy = box.y - outer.y + (box.height - canvas.height * ratio) / 2;
  const rLampPin = () => (current("lamp")?.id === "lamp-4" ? 0.55 : 0.86);
  if (split) {
    Object.assign($("comparison").style, {
      left: ox + "px",
      top: oy + "px",
      width: canvas.width * ratio + "px",
      height: canvas.height * ratio + "px",
    });
  }
  const targets = pins && !before && !split ? rects : [];
  const layer = $("markers");
  if (layer.dataset.order !== targets.map((r) => r.p.id).join(",")) {
    layer.dataset.order = targets.map((r) => r.p.id).join(",");
    layer.innerHTML = targets
      .map(
        (r) =>
          `<button data-pin="${r.k}" title="${esc(r.p.name)} · ${money(r.p.price)}" aria-label="${esc(r.p.name)} · ${money(r.p.price)}. Edit"></button>`,
      )
      .join("");
  }
  targets.forEach(({ x, y, w, h, k }, i) => {
    const b = layer.children[i];
    b.style.left = ox + ratio * (x + (k === "rug" ? -w * 0.12 : 0)) + "px";
    b.style.top =
      oy +
      ratio *
        (y -
          h *
            ({
              lamp: rLampPin(),
              plant: 0.54,
              desk: 0.85,
              table: 0.46,
              rug: 0.32,
            }[k] || 0.5)) +
      "px";
  });
}
function switchView(val, compare = false) {
  before = val;
  split = compare;
  draw();
}
function change() {
  before = false;
  split = false;
  render();
  refreshStyles();
}
function toggleFull() {
  stage.classList.toggle("zoom");
  const label = stage.classList.contains("zoom")
    ? "Exit enlarged room"
    : "Enlarge room";
  $("full").title = label;
  $("full").setAttribute("aria-label", label);
  $("full").innerHTML = icon(
    stage.classList.contains("zoom") ? "close" : "full",
  );
  draw();
}
function displayPrice(s) {
  return dollars(total(plan(s, inventory)));
}
function savedStatus() {
  $("count").textContent = saved.length || "";
  const on = saved.some(
    (s) => s.room === room && s.key === JSON.stringify([state, room.layout]),
  );
  pressed($("save"), on);
  $("save").innerHTML = on
    ? icon("check") + "Saved"
    : icon("heart") + "Save look";
}
function saveLook() {
  if ($("save").getAttribute("aria-pressed") === "true") return showSaved();
  if (saved.length >= 6) return showSaved();
  const small = document.createElement("canvas");
  small.width = Math.min(500, Math.round((920 * canvas.width) / canvas.height));
  small.height = Math.round((small.width * canvas.height) / canvas.width);
  paint(small, room, items, state.evening);
  saved.unshift({
    room,
    state: structuredClone(state),
    layout: structuredClone(room.layout),
    key: JSON.stringify([state, room.layout]),
    img: small.toDataURL("image/jpeg", 0.83),
  });
  savedStatus();
  notify("Look saved in this tab. Open Saved to compare.");
}
function showSaved() {
  modal(
    "Saved looks",
    `<p class="muted">${saved.length ? "Compare up to six designs in this tab. Restore one to shop it." : "Save a look with the heart, then try a different vibe."} Export favorites before closing or refreshing.</p>` +
      saved
        .map(
          (
            s,
            i,
          ) => `<div class="line"><div class="row"><h3>${styles[s.state.style]} · ${layouts[s.state.anchor]} · ${roomName(s.room)}</h3><b>${displayPrice(s.state)}</b></div>
 <img class="savedimage" alt="Saved room" src="${s.img}"><div class="row"><button data-action="restore" data-key="${i}">Restore look ${icon("arrow")}</button><button class="danger" data-action="forget" data-key="${i}">Remove</button></div></div>`,
        )
        .join(""),
  );
}
function alternatives(k, selected) {
  return inventory
    .filter((p) => p.category === k && p !== selected)
    .map((p) => {
      const s = structuredClone(state);
      choose(s, p.id, inventory);
      const result = plan(s, inventory);
      const diff = total(result) - total(items);
      const changes = items.filter(
        (a) => a.category !== k && !result.includes(a),
      ).length;
      return `<button class="item" data-action="choose" data-key="${p.id}">${thumb(p)}<span>${esc(p.name)}
 <small>${esc(p.retailer)} · ${money(p.price)} · ${esc(p.dimensions)}</small><small>${dollars(total(result))} total${diff < 0 ? " · save " + dollars(-diff) : ""}${changes ? " · adjusts " + changes + " more" : ""}</small>
 ${status(s, result) ? '<small class="warn">' + status(s, result) + "</small>" : ""}</span>${icon("arrow")}</button>`;
    })
    .join("");
}
function itemTip(p) {
  const tip = advice(state, items).tips[p.category] ?? p.why;
  if (p.frame)
    return (
      "Frame only. Art sample is 534 × 712 pixels. Printing and mat cost extra. " +
      tip
    );
  if (p.category === "lamp" && !p.custom && p.id !== "lamp-2")
    return (
      tip +
      " Budget separately for " +
      (p.id === "lamp-4" ? "three bulbs." : "a bulb.")
    );
  return tip;
}
function details(k) {
  const p = current(k);
  const locked = !!state.locked[k];
  const compare = p
    ? "https://www.amazon.com/s?k=" + encodeURIComponent(p.brand + " " + p.name)
    : "";
  modal(
    categories[k],
    (p
      ? `<div class="item">${thumb(p, "heroitem")}<div><h3>${esc(p.name)} · ${money(p.price)}</h3><small>${desc(p)}<br>${esc(p.dimensions)}</small><p class="muted">${esc(itemTip(p))}</p></div></div>
 <div class="linkgroup">${storeLink(p)}${art(p)}<button class="mini" data-action="price" data-key="${k}">Update price</button>${!p.custom ? '<a target="_blank" rel="noopener noreferrer" href="' + compare + '">Search Amazon ' + icon("external") + "</a>" : ""}</div>
 <div class="grid2"><button class="secondary" data-action="lock" data-key="${k}">${icon("lock")}${locked ? "Unlock" : "Lock piece"}</button><button class="secondary" data-action="omit" data-key="${k}">Remove</button></div>
 <div class="row"><button class="mini" data-action="resize" data-key="${k}">${icon("move")} Move & resize</button><button class="mini" data-action="match" data-key="${k}">Use a product photo</button></div>`
      : "") +
      `<div class="list"><h3>${p ? "Swap and lock" : "Choose a piece"}</h3>${alternatives(k, p) || "<small>Bring your own product photo to use another option.</small>"}</div>` +
      `<button class="secondary" data-action="custom" data-key="${k}">${icon("plus")}Add your own ${categories[k].toLowerCase()}</button>`,
  );
}
function shopping() {
  modal(
    "Shopping list",
    `<div class="row"><span>${items.length} pieces · ${styles[state.style]}</span><strong>${dollars(total(items))}</strong></div>
 ${status() ? '<p class="warn">' + status() + "</p>" : ""}
 <p class="muted">US price estimates. Dates appear on spot-checked prices. Check current offers and sizes. Tax, delivery, printing and any required bulbs are extra. Each illustration corresponds to the linked product. Finish and scale may differ.</p>
 <div class="grid2"><button class="secondary" data-action="csv">Download CSV</button><button class="secondary" data-action="copy">Copy list</button></div>
 ${
   [...items]
     .sort((a, b) => a.retailer.localeCompare(b.retailer))
     .map((p) => {
       const note = priceNote(p);
       return `<div class="line"><div class="item">${thumb(p)}<div><h3>${esc(p.name)}</h3><small>${desc(p)}<br>${esc(p.dimensions)}${note ? "<br>" + esc(note) : ""}</small></div><b class="end">${money(p.price)}</b></div><p class="muted">${esc(itemTip(p))}</p><div class="row">${storeLink(p, "View listing")}${art(p)}<button data-action="detail" data-key="${p.category}" class="mini">Edit</button></div></div>`;
     })
     .join("") || "<p>Try a higher budget or add a piece first.</p>"
 }`,
  );
}
function designGuide() {
  modal(
    "Your design plan",
    '<div class="row"><span>' +
      layouts[state.anchor] +
      " · " +
      styles[state.style] +
      "</span><strong>" +
      dollars(total(items)) +
      "</strong></div>" +
      '<button class="secondary" data-action="limits">' +
      icon("tune") +
      " Set space and lighting needs</button>" +
      (items.length
        ? guide(state, items)
        : "<p>Raise the budget or enable a category to get recommendations.</p>") +
      '<button class="primary" data-action="goShop">Shopping list ' +
      icon("arrow") +
      '</button><a class="mini" target="_blank" rel="noopener noreferrer" href="https://github.com/amit-dommeti/roomedit/blob/main/docs/design.md">How the guidelines work ' +
      icon("external") +
      "</a>",
  );
}
function settings() {
  modal(
    "Set your limits",
    `<form id="limits"><div class="grid2"><label>Target from ($)<input type="number" name="min" value="${state.min}" min="0" max="25000" required></label>
 <label>Maximum ($)<input type="number" name="max" value="${state.budget}" min="0" max="25000" required></label></div>
 <small>The upper limit is firm unless you lock more than it covers. The lower target is optional.</small>
 <label>Maximum ${categories[state.anchor].toLowerCase()} width (inches)<input type="number" name="width" value="${state.widthLimit || ""}" placeholder="No limit" min="1" max="500" step=".01"></label>
 <small>This width limit applies only to the main piece in this layout.</small>
 <h3>Usable floor space</h3>
 <small>Optional. Measure the open rectangle after leaving room for doors and walkways. For a desk, include space for the chair.</small>
 <div class="grid2"><label>Width (in)<input type="number" name="zoneWidth" value="${state.zoneWidth || ""}" min="1" max="1200" step=".01" placeholder="Open"></label><label>Depth (in)<input type="number" name="zoneDepth" value="${state.zoneDepth || ""}" min="1" max="1200" step=".01" placeholder="Open"></label></div>
 <label class="tick"><input style="width:18px" type="checkbox" name="taskLight" ${state.taskLight ? "checked" : ""}>Prioritize an adjustable reading or work light</label>
 ${state.anchor === "desk" ? '<label class="tick"><input style="width:18px" type="checkbox" name="rolling" ' + (state.rolling ? "checked" : "") + ">I use a rolling chair</label>" : ""}
 <h3>What should we add?</h3><div class="grid2">${choices(state)
   .map(
     ([k, label]) =>
       `<label class="tick"><input style="width:18px" type="checkbox" name="${k}" ${state.off.includes(k) ? "" : "checked"}> ${label}${state.locked[k] ? " (locked)" : ""}</label>`,
   )
   .join("")}</div>
 <small>Uncheck what you already have. Your original room photo stays intact.</small>
 <button class="primary" type="submit">Apply changes</button><button type="button" data-action="default">Reset all choices</button></form>`,
  );
  $("limits").onsubmit = (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    state.budget = +f.get("max");
    state.min = Math.min(state.budget, +f.get("min"));
    state.widthLimit = +f.get("width");
    state.zoneWidth = +f.get("zoneWidth");
    state.zoneDepth = +f.get("zoneDepth");
    state.taskLight = f.has("taskLight");
    if (state.anchor === "desk") state.rolling = f.has("rolling");
    choices(state).forEach(([k]) => {
      if (!f.has(k)) omit(state, k);
      else state.off = state.off.filter((v) => v !== k);
    });
    dialog.close();
    change();
  };
}
function add() {
  modal(
    "Add a piece",
    '<p class="muted">Choose one piece per category. Swap a selection or bring your own product photo.</p><div class="list">' +
      choices(state)
        .map(([k, name]) => {
          const sel = current(k);
          return `<button class="item" data-action="detail" data-key="${k}">${thumb(sel || catalog.find((p) => p.category === k))}<span>${name}<small>${sel ? "Swap " + esc(sel.name) : "Add to this room"}</small></span><span class="end">${icon(sel ? "swap" : "plus")}</span></button>`;
        })
        .join("") +
      '</div><button class="secondary" data-action="custom">Add your own product</button>',
  );
}
function editPrice(k) {
  const p = current(k);
  modal(
    "Update price",
    `<p>Found a different price for ${esc(p.name)}? This locks your choice and uses the new price in this tab.</p><form id="update"><label>Price in USD<input required type="number" step=".01" min="0" max="25000" name="cost" value="${p.price}"></label><button class="primary">Update and lock</button></form>`,
  );
  $("update").onsubmit = async (e) => {
    e.preventDefault();
    const amount = Number(new FormData(e.target).get("cost"));
    const alt = {
      ...p,
      visualId: p.visualId ?? p.id,
      price: amount,
      custom: true,
      src: photo(p),
      id: "own-" + ++customId,
      brand: p.brand.replace(" · Your price", "") + " · Your price",
    };
    await preload(alt);
    if (!dialog.open || e.target !== $("update")) return;
    inventory.push(alt);
    choose(state, alt.id, inventory);
    dialog.close();
    change();
  };
}
function custom(k = state.anchor, match = false) {
  modal(
    "Bring your own find",
    `<p class="muted">Use a photo of just the product, without people. Choose a transparent PNG or a photo on white. The preview and price stay in this tab.</p><form id="custom">
 <label>Product photo<input required type="file" name="file" accept="image/*,.heic,.heif"></label>
 <label>Replaces<select name="category">${choices(state)
   .map(
     ([key, n]) =>
       `<option value="${key}" ${key === k ? "selected" : ""}>${n}</option>`,
   )
   .join("")}</select></label>
 <label>Product name<input required name="name" maxlength="65" placeholder="Oak lounge chair"></label>
 <div class="grid2"><label>Store<input name="store" required maxlength="36" placeholder="Amazon"></label><label>Price ($)<input name="price" type="number" min="0" max="25000" step=".01" required></label></div>
 <label>Product link (optional)<input name="url" type="url" placeholder="https://" maxlength="2048"></label>
 <div class="grid2"><label>Width (in)<input name="width" type="number" min="1" max="500" step=".01" required></label><label id="dimLabel"><span>Height or rug length (in)</span><input name="height" type="number" min="1" max="500" step=".01" required></label></div>
 <label>Floor depth (inches, optional)<input type="number" name="depth" min="1" max="500" step=".01" placeholder="For the layout estimate"></label><small>Replaces and locks this category. A very light product may blend into a white background.</small>
 <p id="formerror" role="alert" class="warn"></p><button class="primary">Use this product</button>
 </form>`,
  );
  if (match) {
    const p = current(k),
      form = $("custom");
    for (const [name, value] of Object.entries({
      name: p.name,
      store: p.retailer,
      price: p.price,
      url: p.url,
      width: p.width,
      height: p.height,
      depth: frontToBack(p) || "",
    })) {
      form.elements.namedItem(name).value = value;
    }
  }
  $("custom").onsubmit = async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    if (f.url && !safeLink(f.url)) {
      $("formerror").textContent = "Use an https:// product link.";
      return;
    }
    if (!f.name.trim() || !f.store.trim()) {
      $("formerror").textContent = "Name and store are required.";
      return;
    }
    const form = e.target;
    form.querySelector("button").disabled = true;
    try {
      const { img: image } = await readPhoto(f.file, true);
      const p = {
        name: f.name,
        brand:
          match && current(k)?.name === f.name ? current(k).brand : "Your find",
        retailer: f.store,
        url: safeLink(f.url),
        price: Number(f.price),
        category: f.category,
        id: "own-" + ++customId,
        custom: true,
        width: +f.width,
        height: +f.height,
        depth: +f.depth || undefined,
        dimensions: f.width + "″ × " + f.height + "″",
        why: "Your own product photo and price. Confirm dimensions before ordering.",
        src: image.src,
      };
      if (!dialog.open || form !== $("custom")) return;
      await preload(p);
      if (!dialog.open || form !== $("custom")) {
        unload(p.id);
        return;
      }
      inventory.push(p);
      choose(state, p.id, inventory);
      dialog.close();
      change();
      notify("Photo added. Drag it to position.");
    } catch (err) {
      form.querySelector("[role=alert]").textContent = err.message;
      form.elements.namedItem("file").value = "";
    } finally {
      form.querySelector("button").disabled = false;
    }
  };
}
function editSize(k) {
  const r = rects.find((r) => r.k === k);
  if (!r) return;
  const adj = room.layout[k] || {};
  const slider = (title, id, value, min, max) =>
    `<label>${title}<input id="${id}" type="range" min="${min}" max="${max}" step="1" value="${value}"></label>`;
  modal(
    "Place " + categories[k].toLowerCase(),
    `<canvas id="placement" class="savedimage" aria-label="Placement preview"></canvas>
 ${slider("Size", "size", (adj.size || 1) * 100, 30, 210)}
 ${slider("Horizontal position", "xPos", (100 * r.x) / canvas.width, 0, 100)}
 ${slider("Floor or bottom edge", "yPos", (100 * r.y) / canvas.height, 0, 100)}
 <small>These sliders adjust the picture only. Actual dimensions stay the same.</small>
 <div class="grid2"><button data-action="resetone" data-key="${k}" class="secondary">Reset piece</button><button class="primary" id="applyPos">Apply</button></div>`,
  );
  const preview = $("placement");
  preview.width = canvas.width;
  preview.height = canvas.height;
  const layout = { ...room.layout };
  const update = () => {
    layout[k] = {
      size: +$("size").value / 100,
      x: +$("xPos").value / 100,
      y: +$("yPos").value / 100,
    };
    paint(preview, { ...room, layout }, items, state.evening);
  };
  for (const id of ["size", "xPos", "yPos"]) $(id).oninput = update;
  update();
  $("applyPos").onclick = () => {
    room.layout = layout;
    dialog.close();
    change();
  };
}
function download(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
function output() {
  modal(
    "Take your design",
    `<p class="muted">Save the current angle with every added piece. The image includes the room photo. The shopping file contains product details, prices, placement tips and links.</p><div class="stack">
 <button class="primary" data-action="image">${icon("download")}Save room image</button>
 <button class="secondary" data-action="compare">Before & after image</button>
 <button class="secondary" data-action="board">Room and shopping board</button>
 <button class="secondary" data-action="csv">Download shopping list (.csv)</button>
 <button class="secondary" data-action="copy">Copy list with links</button></div><small id="copyMsg" role="status"></small>`,
  );
}
function exportImage(type) {
  const out = document.createElement("canvas");
  const w = canvas.width,
    h = canvas.height;
  const view = document.createElement("canvas");
  view.width = w;
  view.height = h;
  paint(view, room, items, state.evening);
  const name =
    "Roomedit-" +
    styles[state.style].replaceAll(" ", "-") +
    "-" +
    type +
    ".jpg";
  if (type === "image") {
    view.toBlob((b) => b && download(b, name), "image/jpeg", 0.95);
    return;
  }
  const scale = Math.min(1400 / w, 1650 / h),
    picH = Math.round(h * scale),
    picW = Math.round(w * scale);
  const side = type === "compare" && h > w;
  out.width = 1500;
  out.height =
    type === "board"
      ? picH + 280 + items.length * 78
      : side
        ? picH + 200
        : picH * 2 + 250;
  const c = out.getContext("2d");
  c.fillStyle = "#faf8f2";
  c.fillRect(0, 0, out.width, out.height);
  c.fillStyle = "#263f34";
  c.font = "54px Georgia";
  c.fillText("Roomedit   /   " + styles[state.style], 50, 78);
  c.font = "28px DM, sans-serif";
  if (type === "board") {
    c.drawImage(view, (1500 - picW) / 2, 110, picW, picH);
    c.fillText("Shopping list", 50, picH + 172);
    c.fillText(dollars(total(items)), 1260, picH + 172);
    items.forEach((p, i) => {
      const y = picH + 208 + i * 78;
      c.fillStyle = "#25281f";
      c.font = "bold 25px DM, sans-serif";
      c.fillText(p.name, 50, y + 14, 700);
      c.fillText(money(p.price), 1260, y + 14);
      c.font = "22px DM, sans-serif";
      c.fillStyle = "#615d54";
      c.fillText(
        [p.brand, p.retailer, p.dimensions, priceNote(p)].filter(Boolean).join("  /  "),
        50,
        y + 44,
        1150,
      );
    });
    c.fillText(
      "Illustrated preview  ·  Before tax, shipping and printing",
      50,
      out.height - 25,
    );
  } else {
    const cw = side ? Math.min(picW, 685) : picW,
      ch = Math.round((cw * h) / w);
    c.fillText("Before", 50, 135);
    c.drawImage(room.img, side ? 50 : (1500 - cw) / 2, 155, cw, ch);
    c.fillText("After", side ? 765 : 50, side ? 135 : ch + 201);
    c.drawImage(
      view,
      side ? 765 : (1500 - cw) / 2,
      side ? 155 : ch + 221,
      cw,
      ch,
    );
  }
  out.toBlob((b) => b && download(b, name), "image/jpeg", 0.94);
}
async function copyList() {
  const lines = [
    "Roomedit · " + styles[state.style],
    ...items.map((p) =>
      [
        p.name + " · " + money(p.price),
        p.brand + " / " + p.retailer + " / " + p.dimensions,
        priceNote(p),
        p.url,
      ]
        .filter(Boolean)
        .join("\n"),
    ),
    ...advice(state, items).steps.map((s) => s.title + " — " + s.body),
    "Estimated subtotal " +
      dollars(total(items)) +
      " before tax, delivery and printing.",
  ].join("\n\n");
  try {
    await navigator.clipboard.writeText(lines);
    dialog.close();
    notify("Shopping list copied");
  } catch {
    modal(
      "Copy your list",
      '<textarea id="copyArea" rows="12" readonly>' +
        esc(lines) +
        "</textarea>",
    );
    $("copyArea").select();
  }
}
function about() {
  modal(
    "How Roomedit works",
    `<div class="stack">
 <h3>1. Find an open corner</h3><p>Try the sample or add up to four angles. Include a wall and the floor. Keep people out of view. A local check can catch visible faces and unsuitable angles, but it may miss some. Review each photo before adding it. Each photo gets its own arrangement and shares one shopping list.</p>
 <h3>2. Choose a look and budget</h3><p>Roomedit looks for a set that fits, favoring the main piece and matching accessories. Try Reading nook, Home office or Small lounge under the photo. Open ${icon("tune")} to set a price range, width limit or skip things you own.</p>
 <h3>3. Make it yours</h3><p>Drag a pin to move a piece. Tap to swap, lock or resize it. A lock keeps that product through changes, even over budget. Choose Split and drag the divider to compare. Choose After to edit again.</p>
 <h3>4. Check the floor plan</h3><p>Open Design plan to see the suggested footprint, colors and lighting. Set your usable width and depth to narrow the list. The plan assumes a wall at the back and a clear approach in front.</p>
 <h3>5. Check the details</h3><p>The sample scenes and product illustrations are AI-generated. When you move or swap a piece, Roomedit draws the updated set as separate layers. On your own photos it always uses local layers. Check scale, finish and pricing against the listing before buying.</p>
 <p class="pack">Your photos and saved looks stay in this tab until you refresh or close it. Export anything you want to keep. Shopping links open the retailer directly.</p>
 <small>Room photos up to 25 MB each. JPEG, PNG, WebP and browser-supported AVIF or HEIC. Use JPEG if your phone format doesn’t open.</small></div>`,
  );
}
const actions = {
  close: () => dialog.close(),
  limits: settings,
  goShop: shopping,
  detail: details,
  custom,
  price: editPrice,
  match: (k) => custom(k, true),
  resize: (k) => {
    switchView(false);
    editSize(k);
  },
  csv: () =>
    download(
      new Blob(["\uFEFF", csv(items)], { type: "text/csv;charset=utf-8" }),
      "Roomedit-shopping-list.csv",
    ),
  copy: copyList,
  image: () => exportImage("image"),
  board: () => exportImage("board"),
  compare: () => exportImage("compare"),
  lock: (k) => {
    if (state.locked[k]) delete state.locked[k];
    else choose(state, current(k).id, inventory);
    dialog.close();
    change();
  },
  choose: (id) => {
    choose(state, id, inventory);
    dialog.close();
    change();
    notify("Piece locked. Tap its pin to unlock.");
  },
  omit: (k) => {
    omit(state, k);
    dialog.close();
    change();
    notify("Removed. Use Add piece to bring it back.");
  },
  resetone: (k) => {
    delete room.layout[k];
    dialog.close();
    change();
  },
  default: () => {
    state = initial();
    room.layout = {};
    dialog.close();
    change();
  },
  angle: (i) => {
    room = rooms[+i];
    change();
  },
  delete: () => {
    if (saved.some((s) => s.room === room))
      return modal(
        "Remove this photo?",
        '<p>Removing this angle also clears its saved looks from this tab. Export anything you want to keep first.</p><button data-action="confirmDelete" class="secondary danger">Remove photo and its looks</button><button data-action="close">Keep photo</button>',
      );
    actions.confirmDelete();
  },
  confirmDelete: () => {
    dialog.close();
    const index = currentPhoto();
    if (index) {
      rooms.splice(index, 1);
      for (let i = saved.length - 1; i >= 0; i--)
        if (saved[i].room === room) saved.splice(i, 1);
      room = rooms.at(-1);
      change();
    }
  },
  forget: (i) => {
    saved.splice(i, 1);
    savedStatus();
    showSaved();
  },
  restore: (i) => {
    const s = saved[i];
    room = s.room;
    state = structuredClone(s.state);
    room.layout = structuredClone(s.layout);
    dialog.close();
    change();
  },
};
document.addEventListener("click", (event) => {
  const target = event.target.closest("[data-action]");
  if (target) actions[target.dataset.action]?.(target.dataset.key);
});
async function addPhotos(files) {
  if (loading || !files.length || dialog.open) return;
  const slots = 5 - rooms.length;
  if (!slots)
    return notify("Remove a photo first. Four angles fit in one room.");
  loading = true;
  const rows = [];
  modal(
    "Checking photos",
    '<p id="progress" role="status"></p><p class="pack">Photos are checked on this device. You can cancel at any time.</p><button class="secondary" data-action="close">Cancel</button>',
  );
  const progress = $("progress");
  const active = () => dialog.open && progress.isConnected;
  // Bound work for a bulk drop. Rejected files never take an angle slot.
  const count = Math.min(files.length, 8);
  try {
    for (let i = 0; i < count; i++) {
      if (!active()) return;
      progress.textContent = "Checking photo " + (i + 1) + " of " + count + "…";
      try {
        rows.push(await readPhoto(files[i]));
      } catch (e) {
        rows.push({ error: e.message });
      }
    }
  } finally {
    loading = false;
  }
  if (!active()) return;
  const any = rows.some((r) => r.img);
  let remaining = slots;
  const cards = rows
    .map(({ img, error, review }, i) => {
      const label = "Photo " + (i + 1);
      if (!img)
        return (
          '<div class="skipPhoto"><strong>' +
          label +
          " · Skipped</strong><span>" +
          esc(error) +
          "</span></div>"
        );
      const keep = !review && remaining > 0;
      if (keep) remaining--;
      return (
        '<label class="photoPick"><input type="checkbox" value="' +
        i +
        '" ' +
        (keep ? "checked" : "") +
        '><img alt=""><span><strong>' +
        label +
        "</strong><small>" +
        (review
          ? "Unclear angle. Select only if you can see a wall and floor without people."
          : "Include this room angle") +
        "</small></span></label>"
      );
    })
    .join("");
  modal(
    any ? "Check your angles" : "Try another photo",
    '<p class="muted">' +
      (any
        ? "Only select room views with a visible wall and floor. Check for people and private details, including in mirrors."
        : "Stand in a doorway and keep the camera level. Leave people and personal details out of the shot.") +
      "</p>" +
      '<div id="screened">' +
      cards +
      "</div>" +
      (files.length > count
        ? "<small>Only the first eight files were checked.</small>"
        : "") +
      '<small class="privateNote">' +
      icon("lock") +
      " Checked on this device · Nothing uploaded</small>" +
      (any
        ? '<span id="remaining" role="status"></span><button class="primary" id="acceptRooms"></button>'
        : "") +
      '<button class="' +
      (any ? "secondary" : "primary") +
      '" id="retry">Choose another photo</button>',
  );
  const section = $("screened");
  $("retry").onclick = () => {
    dialog.close();
    $("upload").click();
  };
  dialog.addEventListener(
    "close",
    () => {
      section.replaceChildren();
      rows.length = 0;
    },
    { once: true },
  );
  if (!any) return;
  const accept = $("acceptRooms");
  for (const box of section.querySelectorAll("input"))
    box.nextElementSibling.src = rows[+box.value].img.src;
  const chosen = () =>
    [...section.querySelectorAll("input:checked")].map(
      (box) => rows[+box.value].img,
    );
  section.onchange = () => {
    const n = chosen().length;
    accept.disabled = !n || n > slots;
    accept.textContent = n
      ? "Use " + n + " room photo" + (n === 1 ? "" : "s")
      : "Select a room photo";
    $("remaining").textContent =
      n > slots
        ? "Only " + slots + " more angle" + (slots === 1 ? " fits." : "s fit.")
        : "";
    $("remaining").hidden = n <= slots;
  };
  section.onchange();
  accept.onclick = () => {
    const selected = chosen();
    if (!dialog.open || !selected.length || selected.length > slots) return;
    const added = selected.map((img) => ({
      img,
      layout: {},
      base: suggest(img),
    }));
    rooms.push(...added);
    room = added[0];
    dialog.close();
    change();
    notify("Drag a pin to position a piece. Choose Split to compare.");
  };
}
function bind() {
  $("help").onclick = $("about").onclick = about;
  $("drop").onclick = () => $("upload").click();
  $("upload").onchange = (e) => {
    const files = Array.from(e.target.files);
    e.target.value = "";
    addPhotos(files);
  };
  window.addEventListener("dragover", (e) => {
    e.preventDefault();
    if (!dialog.open) document.body.classList.add("dragover");
  });
  window.addEventListener("dragleave", (e) => {
    if (!e.relatedTarget) document.body.classList.remove("dragover");
  });
  window.addEventListener("drop", (e) => {
    e.preventDefault();
    document.body.classList.remove("dragover");
    if (!dialog.open) addPhotos([...e.dataTransfer.files]);
  });
  window.addEventListener("paste", (e) => {
    if (!dialog.open && e.clipboardData.files.length)
      addPhotos([...e.clipboardData.files]);
  });
  $("before").onclick = () => switchView(true);
  $("split").onclick = () => {
    switchView(false, true);
    $("reveal").focus({ preventScroll: true });
  };
  $("reveal").oninput = () => {
    const value = $("reveal").value;
    $("comparison").style.setProperty("--split", value + "%");
    $("reveal").setAttribute(
      "aria-valuetext",
      value + "% before, " + (100 - value) + "% after",
    );
  };
  $("reveal").oninput();
  $("after").onclick = () => switchView(false);
  $("pins").onclick = () => {
    pins = split || before || !pins;
    switchView(false);
  };
  $("night").onclick = () => {
    state.evening = !state.evening;
    change();
  };
  $("full").onclick = toggleFull;
  $("layout").onchange = (e) => {
    layout(state, e.target.value);
    change();
  };
  $("settings").onclick = settings;
  $("design").onclick = designGuide;
  $("shop").onclick = shopping;
  $("export").onclick = output;
  $("add").onclick = add;
  $("reset").onclick = () => {
    room.layout = {};
    change();
  };
  $("saved").onclick = showSaved;
  $("save").onclick = saveLook;
  $("budget").oninput = (e) => setBudget(+e.target.value);
  $("cap").onchange = (e) => setBudget(+e.target.value);
  $("cap").onkeydown = (e) => {
    if (e.key === "Enter") e.target.blur();
  };
  function setBudget(n) {
    state.budget = clamp(Math.round(n), 0, 25000);
    state.min = Math.min(state.budget, state.min);
    change();
  }
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !dialog.open && stage.classList.contains("zoom"))
      toggleFull();
  });
  new ResizeObserver(syncPins).observe(canvas);
  let drag = null;
  const point = (e) => {
    const bounds = canvas.getBoundingClientRect(),
      scale = Math.min(
        bounds.width / canvas.width,
        bounds.height / canvas.height,
      );
    return {
      x:
        (e.clientX - bounds.left - bounds.width / 2) / scale + canvas.width / 2,
      y:
        (e.clientY - bounds.top - bounds.height / 2) / scale +
        canvas.height / 2,
    };
  };
  stage.addEventListener("pointerdown", (e) => {
    if (before || split || e.button !== 0 || drag) return;
    const pin = e.target.closest("[data-pin]"),
      p = point(e);
    if (!pin && e.target !== canvas) return;
    if (!pin && e.pointerType === "touch") return;
    const r = pin
      ? rects.find((a) => a.k === pin.dataset.pin)
      : rects.find(
          (a) => Math.abs(a.x - p.x) < a.w / 2 && p.y > a.y - a.h && p.y < a.y,
        );
    if (!r) return;
    drag = {
      r,
      p,
      startX: e.clientX,
      startY: e.clientY,
      id: e.pointerId,
      moved: false,
      pin,
    };
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener("pointermove", (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const { r, p } = drag,
      q = point(e);
    if (
      !drag.moved &&
      Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < 7
    )
      return;
    drag.moved = true;
    room.layout[r.k] = {
      ...room.layout[r.k],
      x: clamp((q.x - p.x + r.x) / canvas.width, 0, 1),
      y: clamp((q.y - p.y + r.y) / canvas.height, 0, 1),
    };
    draw();
  });
  stage.addEventListener("pointerup", (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const { moved, r } = drag;
    drag = null;
    savedStatus();
    if (moved) scheduleThumbnails();
    if (!moved) details(r.k);
  });
  stage.addEventListener("lostpointercapture", () => (drag = null));
  $("markers").onclick = (e) => {
    if (e.detail === 0 && e.target.dataset.pin) details(e.target.dataset.pin);
  };
}
let thumbnailFrame;
function scheduleThumbnails() {
  cancelAnimationFrame(thumbnailFrame);
  thumbnailFrame = requestAnimationFrame(thumbnails);
}
const loadedStyles = new Set();
function refreshStyles() {
  const anchor = state.anchor;
  scheduleThumbnails();
  if (!room.sample) return;
  if (loadedStyles.has(anchor)) return;
  loadedStyles.add(anchor);
  const keys = styles.map((_, i) => anchor + "-" + (i + 1));
  if (anchor === "chair") keys.push("chair-evening");
  if (anchor === "sofa") keys.push("sofa-budget");
  if (loadedStyles.size === 1) keys.push("evening");
  Promise.all(keys.map(loadScene)).then(() => {
    if (anchor === state.anchor) scheduleThumbnails();
    if (room.sample) draw();
  });
}
function thumbnails() {
  // Each tile is a preview of clicking it with this photo and these limits.
  const { naturalWidth: w, naturalHeight: h } = room.img;
  const scale = Math.min(444 / w, 540 / h);
  carousel().forEach((el, i) => {
    const tile = el.querySelector("canvas");
    const picks = plan({ ...state, style: i }, inventory);
    tile.width = Math.max(1, Math.round(w * scale));
    tile.height = Math.max(1, Math.round(h * scale));
    el.title = styles[i] + " · " + dollars(total(picks));
    paint(tile, room, picks, i === 1);
  });
}
async function boot() {
  document
    .querySelectorAll("[data-icon]")
    .forEach((el) => (el.outerHTML = icon(el.dataset.icon)));
  for (const id of ["help", "export"])
    $(id).setAttribute("aria-label", $(id).textContent);
  $("vibes").innerHTML = styles
    .map(
      (s) =>
        `<button class="vibe"><canvas width="444" height="296" aria-hidden="true"></canvas><b>${icon("check")}</b>${s}</button>`,
    )
    .join("");
  const query = new URLSearchParams(location.search);
  const start = query.get("layout");
  if (start && Object.hasOwn(layouts, start)) layout(state, start);
  const index = ["organic", "dark", "minimal", "retro"].indexOf(
    query.get("vibe"),
  );
  if (index >= 0) {
    state.style = index;
    state.evening = index === 1;
  }
  const dollars = query.get("budget");
  if (dollars && /^\d{1,5}$/.test(dollars))
    state.budget = Math.min(25000, +dollars);
  const img = await preload({ id: "sample", src: "assets/study.webp?v=2" });
  room = { img, sample: true, layout: {}, base: { x: 0.5, y: 0.78 } };
  rooms.push(room);
  await Promise.all([
    ...inventory.map(preload),
    loadScene(sceneKey(room, plan(state), state.evening)),
  ]);
  carousel().forEach((el, i) => {
    el.onclick = () => {
      state.style = i;
      state.evening = i === 1;
      change();
    };
  });
  refreshStyles();
  bind();
  render();
  $("loading").hidden = true;
}
boot().catch(() => {
  $("loading").textContent =
    "Room assets could not load. Refresh to try again.";
});
