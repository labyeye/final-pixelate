// Everything about colour that must be right is worked out here, never taken from the AI.
import { ROLES, type Colour, type Role } from "./config";

export type RGB = [number, number, number];

/** "#abc", "ABC123" -> "#AABBCC"; null when it is not a hex colour. */
export function cleanHex(value: unknown): string | null {
  const m = String(value ?? "").trim().match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!m) return null;
  const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join("") : m[1];
  return `#${h.toUpperCase()}`;
}
export const toRgb = (hex: string): RGB => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as RGB;
export const toHex = (rgb: number[]) => `#${rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("")}`.toUpperCase();

/** A plain conversion: a starting point for the printer, not a colour-managed value. */
export function toCmyk(hex: string): [number, number, number, number] {
  const [r, g, b] = toRgb(hex).map((v) => v / 255);
  const k = 1 - Math.max(r, g, b);
  if (k === 1) return [0, 0, 0, 100];
  return [(1 - r - k) / (1 - k), (1 - g - k) / (1 - k), (1 - b - k) / (1 - k), k].map((v) => Math.round(v * 100)) as [number, number, number, number];
}

export function luminance(hex: string) {
  const [r, g, b] = toRgb(hex).map((v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a: string, b: string) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
export const mix = (a: string, b: string, amount: number) => { const x = toRgb(a), y = toRgb(b); return toHex(x.map((v, i) => v + (y[i] - v) * amount)); };

/** Moves `hex` towards black or white, as little as possible, until it reads on every background. */
export function readable(hex: string, backgrounds: string[], min: number, towards: "#000000" | "#FFFFFF" = "#000000") {
  for (let i = 0; i <= 50; i++) {
    const c = mix(hex, towards, i / 50);
    if (backgrounds.every((bg) => contrast(c, bg) >= min)) return c;
  }
  return towards;
}
/** Text colour for a coloured area: white or the brand's dark colour if it reads, else near-black. */
export const textOn = (bg: string, dark: string) => ["#FFFFFF", dark].find((c) => contrast(c, bg) >= 4.5) ?? (contrast("#111111", bg) >= 4.5 ? "#111111" : "#000000");

export const byRole = (colours: Colour[]) => Object.fromEntries(colours.map((c) => [c.role, c])) as Record<Role, Colour>;

/** Shares as whole numbers that add up to exactly 100. */
export function toHundred(shares: number[]) {
  const clean = shares.map((s) => (Number.isFinite(s) && s > 0 ? s : 1));
  const sum = clean.reduce((a, b) => a + b, 0);
  const exact = clean.map((s) => (s / sum) * 100);
  const out = exact.map((v) => Math.max(1, Math.floor(v)));
  const order = exact.map((v, i) => [v - Math.floor(v), i]).sort((a, b) => b[0] - a[0]).map(([, i]) => i);
  for (let i = 0; out.reduce((a, b) => a + b, 0) < 100; i++) out[order[i % order.length]]++;
  while (out.reduce((a, b) => a + b, 0) > 100) out[out.indexOf(Math.max(...out))]--;
  return out;
}

/** Changes colours that cannot be read. Throws when a role is missing or a hex code is wrong. Returns what it changed. */
export function checkColours(list: Colour[]): { colours: Colour[]; notes: string[] } {
  const colours = ROLES.map((role) => {
    const found = list.filter((c) => c.role === role);
    if (found.length !== 1) throw new Error(`The palette needs exactly one "${role}" colour`);
    const hex = cleanHex(found[0].hex);
    if (!hex) throw new Error(`"${found[0].hex}" is not a valid hex colour`);
    return { ...found[0], hex };
  });
  const c = byRole(colours);
  const notes: string[] = [];
  const set = (role: Role, hex: string, why: string) => {
    if (hex === c[role].hex) return;
    notes.push(`${c[role].name}: ${c[role].hex} changed to ${hex}, ${why}`);
    c[role].hex = hex;
  };
  const light = (hex: string, min: number) => { let out = hex; for (let i = 1; luminance(out) < min; i++) out = mix(hex, "#FFFFFF", i / 50); return out; };
  set("background", light(c.background.hex, 0.9), "so the main background is near white");
  set("soft", light(c.soft.hex, 0.7), "so the soft background stays light");
  const pages = [c.background.hex, c.soft.hex];
  set("text", readable(c.text.hex, [...pages, "#FFFFFF"], 4.5), "so body text is easy to read (4.5:1)");
  set("main", readable(c.main.hex, pages, 3), "so large headings are easy to read (3:1)");
  set("button", readable(c.button.hex, ["#FFFFFF"], 4.5), "so white text on a button is easy to read (4.5:1)");
  return { colours, notes };
}
