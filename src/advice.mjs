// Swatches describe the illustrated products, never a guess about an upload.
// The visual ID survives price-only edits. A replacement photo starts fresh.
const tones = {
  "chair-1": ["Cream", "#e9ddca"],
  "chair-2": ["Cognac", "#955133"],
  "chair-3": ["Sand", "#d6c1a6"],
  "chair-4": ["Burnt orange", "#b35223"],
  "sofa-1": ["Linen", "#d2bd9f"],
  "sofa-2": ["Black", "#262526"],
  "sofa-3": ["Cream", "#e9ddca"],
  "sofa-4": ["Forest", "#294636"],
  "desk-1": ["Oak", "#c79f74"],
  "desk-2": ["Walnut", "#654835"],
  "desk-3": ["White", "#f6f4ef"],
  "desk-4": ["Walnut", "#654835"],
  "lamp-1": ["Oak", "#c79f74"],
  "lamp-2": ["Black", "#262526"],
  "lamp-3": ["White", "#f6f4ef"],
  "lamp-4": ["Brass", "#c59b55"],
  "rug-1": ["Jute", "#bc9467"],
  "rug-2": ["Navy", "#394353"],
  "rug-3": ["Silver", "#bdb9ae"],
  "rug-4": ["Terracotta", "#b15336"],
  "table-1": ["Walnut", "#654835"],
  "table-2": ["Black", "#262526"],
  "table-3": ["Sand", "#d6c1a6"],
  "table-4": ["Red", "#bc3425"],
  "art-1": ["Ochre", "#b78947"],
  "art-2": ["Rust", "#b74926"],
  "art-3": ["Clay", "#b88c6e"],
  "art-4": ["Marigold", "#e0a938"],
  "plant-1": ["Olive", "#777b54"],
  "plant-2": ["Leaf", "#45603d"],
  "plant-3": ["Sage", "#7a8655"],
  "plant-4": ["Leaf", "#45603d"],
  "sound-1": ["Cream", "#e9ddca"],
};
export const depth = {
  "chair-1": 33.5,
  "chair-2": 30,
  "chair-3": 27.5,
  "chair-4": 35.4,
  "sofa-1": 29,
  "sofa-2": 33.1,
  "sofa-3": 21.75,
  "sofa-4": 31.9,
  "desk-1": 19.69,
  "desk-2": 20,
  "desk-3": 17.75,
  "desk-4": 19,
};
export const armHeight = { "chair-3": 22, "sofa-1": 24.75, "sofa-2": 22 };
export const pile = { "rug-1": 0.5, "rug-2": 0.3, "rug-3": 0.3, "rug-4": 0.19 };
const id = (p) => p?.visualId ?? p?.id;
const inch = (value) => Number(value.toFixed(3)) + "″";

function compose(main, group) {
  const { rug, table, plant, lamp, art } = group;
  const base = id(main),
    pattern = id(rug);
  if (base === "chair-1" && pattern === "rug-1" && id(table) === "table-1")
    return "Cream bouclé and woven jute soften the nook, while the slim walnut pedestal balances the rounded chair.";
  if (base === "sofa-4" && pattern === "rug-4")
    return "Let the terracotta curves frame the green velvet and keep the surrounding wall quiet.";
  if (base === "chair-4" && pattern === "rug-4")
    return "Repeat the velvet chair’s burnt orange in the rug and give the bold curves room to stand out.";
  if (pattern === "rug-1" && (base === "desk-1" || base === "desk-4"))
    return "The warm wood grain echoes the jute, while the smooth desktop contrasts with the coarse weave.";
  if (pattern === "rug-2" && id(art) === "art-2")
    return "The print repeats the rug’s rust and navy, so leave a little blank wall around it.";
  if (pattern === "rug-3" && id(lamp) === "lamp-3")
    return "The soft paper shade echoes the rug’s ivory lines without adding another pattern.";
  if (pattern === "rug-4" && id(art) === "art-4")
    return "Repeat the rug’s terracotta curves in the sunset print and keep the space between them simple.";
  if (pattern === "rug-1" && plant && tones[id(plant)])
    return "Set the greenery against the warm jute to break up the earth tones with a cooler accent.";
  if (base === "sofa-1" && id(table) === "table-1")
    return "The dark walnut pedestal brings contrast to the pale loveseat while leaving the floor visible.";
  if (id(lamp) === "lamp-2" && id(table) === "table-2")
    return "Repeating black in the lamp and tray table ties the two slim silhouettes together.";
  if (pattern === "rug-1")
    return "Use the jute weave to add texture and leave its edges visible so the area feels open.";
  if (pile[pattern])
    return "Let the patterned rug lead and keep the closest surfaces clear so the design has room to breathe.";
  if (plant && lamp)
    return "Try the plant opposite the lamp to balance their heights and leave the middle open.";
  if (main && table)
    return "Keep the side table off the main approach so the furniture feels less crowded.";
  if (art)
    return "Give the artwork a clear patch of wall so its outline stands out.";
  if (main)
    return "Keep the area around the main piece open and repeat one of its finishes in the room.";
  return "Start with the furniture you already own and repeat one of its colors in the accents.";
}

function placement(state, main) {
  const key = id(main),
    d = depth[key] ?? main?.depth,
    z = state.zoneDepth;
  if (!main)
    return "Mark your existing furniture first. Aim for a 30–36″ main path outside the usable area.";
  if (main.category === "desk") {
    const clearance =
      d && z > 0
        ? z >= d
          ? "A flush desk leaves " + inch(z - d) + " in front."
          : "This desk exceeds the available depth by " + inch(d - z) + "."
        : "";
    return [
      clearance,
      "Aim for a clear 42″ square to pull back. Office chair not included.",
    ]
      .filter(Boolean)
      .join(" ");
  }
  if (key === "sofa-2")
    return (
      "Tape out the sleeper at 64.2″ deep when open. " +
      (z > 0 && z < 64.2
        ? "That exceeds your zone by " + inch(64.2 - z) + "."
        : "Keep the pullout path clear.")
    );
  if (key === "sofa-3")
    return "This shallow, armless seat suits short stays. Check the 21.75″ depth before choosing it for long evenings.";
  if (key === "chair-1")
    return "Test a full swivel around the 32″ × 33.5″ chair. Leave a 30–36″ path outside the seating area.";
  if (d)
    return (
      "Tape out the " +
      inch(main.width) +
      " × " +
      inch(d) +
      " footprint and check the door swing before buying."
    );
  return (
    "Mark the " +
    inch(main.width) +
    " width, then check depth and legroom against the listing."
  );
}

function rugTip(state, rug, main) {
  const weave = pile[id(rug)],
    width = rug.width;
  const size = inch(width) + " × " + inch(rug.height);
  if (
    (state.zoneWidth > 0 && width > state.zoneWidth) ||
    (state.zoneDepth > 0 && rug.height > state.zoneDepth)
  )
    return (
      "The " +
      size +
      " rug exceeds the zone in this orientation. Test a quarter turn or size down."
    );
  if (state.anchor === "desk") {
    if (main && (width < 42 || rug.height < 42))
      return "This rug cannot cover the 42″ square for chair travel. Try a larger rug or leave the rolling area bare.";
    if (state.rolling && weave)
      return (
        "The " +
        inch(weave) +
        " pile needs a caster test. Roll back fully without crossing the rug edge."
      );
    return (
      "Tape out the " +
      size +
      " rug so the chair stays on one surface through its full travel."
    );
  }
  if (main?.category === "sofa") {
    const extra = (width - main.width) / 2;
    if (extra < 6)
      return (
        "Try a rug at least " +
        inch(main.width + 12) +
        " wide for 6″ beyond each sofa end."
      );
    return (
      "Center the " +
      inch(width) +
      " edge along the sofa for " +
      inch(extra) +
      " beyond each end. Rest the front legs on the rug."
    );
  }
  const contact =
    id(main) === "chair-1"
      ? "Keep the entire swivel base on one level surface."
      : "Rest the front legs of your seating on the rug.";
  return "Tape out " + size + ". " + contact;
}

function tableTip(state, main, table) {
  if (state.anchor === "desk")
    return (
      "Keep the " +
      inch(table.height) +
      " top beside the desk and outside the chair’s path."
    );
  const arm = armHeight[id(main)];
  if (!arm)
    return id(main) === "sofa-3"
      ? "Test the " +
          inch(table.height) +
          " top against this armless seat’s 19″ cushion height."
      : "Check the " +
          inch(table.height) +
          " top against your armrest. Aim for a difference of 3″ or less.";
  const gap = table.height - arm;
  if (gap === 0)
    return (
      "The tabletop and armrest line up at " +
      inch(arm) +
      ". Check your reach while seated."
    );
  return (
    "The top sits " +
    inch(Math.abs(gap)) +
    (gap < 0 ? " below" : " above") +
    " the " +
    inch(arm) +
    " arm. " +
    (Math.abs(gap) > 3
      ? "Test your reach or look for a top nearer arm height."
      : "Keep it alongside the arm for easy reach.")
  );
}

function lightTip(state, lamp) {
  const focus = state.anchor === "desk",
    lounge = state.anchor === "sofa";
  if (id(lamp) === "lamp-2")
    return focus
      ? "Aim the swing arm at your work surface and check the screen for reflections."
      : "Swing the adjustable head over your shoulder so the light reaches the page without hitting your eyes.";
  const base =
    {
      "lamp-1":
        "Leave 17.5″ of depth for the tripod and check that the shade hides the bulb when seated.",
      "lamp-3": "The paper shade gives a soft, diffuse glow.",
      "lamp-4":
        "Allow 39″ of depth for the arc and keep the globes clear of the walking path.",
    }[id(lamp)] ??
    (lamp ? "Check the lamp for glare from a seated position." : "");
  const task = focus
    ? "Aim a task light at the work surface."
    : "For reading, direct a separate light onto the page.";
  if (lounge && !state.taskLight && !lamp)
    return "Check your existing lights from the seat and keep bare bulbs out of view.";
  return [base, !lounge || state.taskLight ? task : ""]
    .filter(Boolean)
    .join(" ");
}

function artTip(main, art) {
  if (main?.category === "sofa" && art.width < main.width / 2) {
    return (
      "Try this as an off-center accent. For a centered group, aim for about " +
      Math.round((2 * main.width) / 3) +
      "″ across with art you own. Allow 2–3″ between frames."
    );
  }
  if (!main)
    return "On an empty wall, try a center about 57″ above the floor. Measure the outer frame first.";
  if (main.category === "desk")
    return "Mark the frame outline above your monitor and check the view from your work chair.";
  return "Tape the outer frame above the seat. For a group, start 7–10″ above the back and check headroom.";
}

export function advice(state, items) {
  const group = Object.fromEntries(items.map((p) => [p.category, p]));
  const { art, rug, table, lamp, plant, sound } = group;
  const main = group[state.anchor],
    palette = [],
    tips = {},
    steps = [];
  for (const p of [main, rug, table, lamp, plant, art, sound]) {
    const tone = tones[id(p)];
    if (tone && !palette.some((c) => c.hex === tone[1]))
      palette.push({ name: tone[0], hex: tone[1] });
    if (palette.length === 3) break;
  }
  const add = (title, body) => steps.push({ title, body });
  add("Balance the room", compose(main, group));
  const place = placement(state, main);
  add(
    state.anchor === "desk" ? "Chair clearance" : "Start with the footprint",
    place,
  );
  if (main) tips[state.anchor] = place;
  if (table) tips.table = tableTip(state, main, table);
  if (art) tips.art = artTip(main, art);
  if (plant)
    tips.plant =
      "Allow " +
      inch(plant.width) +
      " across for the foliage. Keep the widest leaves clear of the walkway.";
  if (sound)
    tips.sound =
      "Reserve " +
      inch(sound.width) +
      " on a level surface and leave the speaker grille clear.";
  if (rug) tips.rug = rugTip(state, rug, main);
  const light = lightTip(state, lamp);
  if (lamp) tips.lamp = light;
  add("Lighting", light);
  if (rug) add("Position the rug", tips.rug);
  if (
    table &&
    armHeight[id(main)] &&
    Math.abs(table.height - armHeight[id(main)]) > 3
  )
    add("Check your reach", tips.table);
  else if (state.anchor === "desk")
    add(
      "Screen position",
      "Keep a screen at right angles to the window, 20–40″ from your eyes, with its top at or below eye level.",
    );
  else if (art) add("Place the art", tips.art);
  else if (table) add("Check your reach", tips.table);
  return { palette, steps, tips };
}
