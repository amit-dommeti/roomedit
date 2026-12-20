import { cpSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { catalog } from "./src/catalog.mjs";
const out = new URL("dist/", import.meta.url);
rmSync(out, { recursive: true, force: true });
mkdirSync(out);
for (const path of ["index.html", "style.css", "assets", "src"])
  cpSync(new URL(path, import.meta.url), new URL(path, out), {
    recursive: true,
  });
writeFileSync(new URL(".nojekyll", out), "");
console.log("Roomedit · " + catalog.length + " listings built.");
