import desks from "./desks.mjs";
import sofas from "./sofas.mjs";
import chairs from "./chairs.mjs";
import lamps from "./lamps.mjs";
import tables from "./tables.mjs";
import plants from "./plants.mjs";
import rugs from "./rugs.mjs";

const priceChecks = {
  "lamp-1": { price: 125, date: "Dec 27, 2026" },
  "lamp-3": { price: 19.99, date: "Dec 27, 2026" },
  "table-2": { price: 19.99, date: "Dec 27, 2026" },
};

export function checkedPriceDate(product) {
  const check = priceChecks[product.id];
  return !product.custom && check && check.price === product.price ? check.date : "";
}
export const styles = [
  "Warm organic",
  "After dark",
  "Soft minimal",
  "Retro modern",
];
export const layouts = {
  chair: "Reading nook",
  desk: "Home office",
  sofa: "Small lounge",
};
export const choices = (s) =>
  Object.entries(categories).filter(
    ([k]) => !(k in layouts) || k === (s.anchor || "chair"),
  );
export const categories = {
  chair: "Chair",
  sofa: "Sofa",
  desk: "Desk",
  lamp: "Floor lamp",
  table: "Side table",
  rug: "Rug",
  plant: "Plant",
  art: "Wall art",
  sound: "Speaker",
};
const frames = [
  [
    "Echo Point · Hillside",
    "Master & Co.",
    "Target",
    20.99,
    "https://www.target.com/p/-/A-91755728",
    "#997049",
  ],
  [
    "Gallery Black · Side A",
    "Wrought Studio",
    "Wayfair",
    38.99,
    "https://www.wayfair.com/Wrought-Studio%E2%84%A2--Wide-Smooth-Picture-Frame-X116152723-L646-K~W005041612.html?PiID%5B%5D=1113853645",
    "#26221f",
  ],
  [
    "Driftwood · Form",
    "Americanflat",
    "Target",
    20.99,
    "https://www.target.com/p/-/A-1007496414",
    "#af9878",
  ],
  [
    "Poster frame · Sunset",
    "Mainstays",
    "Walmart",
    9.92,
    "https://www.walmart.com/ip/Mainstays-18x24-Basic-Black-Poster-Frame/2015271145",
    "#1d1b18",
  ],
].map(([name, brand, retailer, price, url, frame], style) => ({
  id: "art-" + (style + 1),
  style,
  category: "art",
  name,
  brand,
  retailer,
  price,
  url,
  frame,
  width: 18,
  height: 24,
  dimensions: "Fits an 18″ × 24″ print",
  why: "Frame only. Download the included digital art and print it small with a mat for a sharper result. Printing and mat cost extra.",
}));
const sound = [
  {
    id: "sound-1",
    category: "sound",
    name: "Emberton III in cream",
    brand: "Marshall",
    retailer: "Best Buy",
    price: 119.99,
    url: "https://www.bestbuy.com/product/marshall-emberton-iii-portable-bluetooth-speaker-cream/CFCR4HZWHX",
    height: 2.68,
    width: 6.3,
    dimensions: "6.3″ W × 3.03″ D × 2.68″ H",
    style: -1,
    why: "Use a dry, level surface and keep both sides of the speaker clear.",
  },
];
export const catalog = [
  ...chairs,
  ...sofas,
  ...desks,
  ...lamps,
  ...tables,
  ...rugs,
  ...plants,
  ...frames,
  ...sound,
];
export const byId = Object.fromEntries(catalog.map((p) => [p.id, p]));
export const photo = (p) => p.src || "assets/" + p.id + ".webp";
