// Regenerates src/lib/website-locations.json from ../website/locations/<state>/<city>/ folders.
import { readdirSync, writeFileSync, statSync } from "node:fs";
const root = new URL("../../website/locations/", import.meta.url);
const title = (s) => s.split("-").map((w) => (w[0] || "").toUpperCase() + w.slice(1)).join(" ");
const dirs = (u) => readdirSync(u).filter((n) => statSync(new URL(n + "/", u)).isDirectory()).sort();
const out = dirs(root).map((s) => ({
  slug: s, name: title(s),
  cities: dirs(new URL(s + "/", root)).map((c) => ({ slug: c, name: title(c) })),
})).filter((s) => s.cities.length);
writeFileSync(new URL("../src/lib/website-locations.json", import.meta.url), JSON.stringify(out));
console.log(out.length, "states", out.reduce((n, s) => n + s.cities.length, 0), "cities");
