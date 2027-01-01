import sanitizeHtml from "sanitize-html";
import sharp from "sharp";
import { cleanHex, contrast, luminance, mix, toHex } from "./colours";
import { MAX_LOGO_BYTES } from "./config";

/** `data` is clean SVG text or a base64 PNG. `vector`: an SVG without its own background, so its colours can be changed. */
export type Logo = { kind: "svg" | "png"; data: string; width: number; height: number; clear: boolean; vector: boolean; note?: string };
export class LogoError extends Error {}

const TAGS = ["svg", "g", "path", "rect", "circle", "ellipse", "line", "polyline", "polygon", "text", "tspan", "defs", "symbol", "use", "clipPath", "mask", "linearGradient", "radialGradient", "stop", "pattern", "title", "desc", "style"];
const ATTRS = ("id class d x y x1 y1 x2 y2 cx cy r rx ry fx fy width height points viewBox preserveAspectRatio transform style fill fill-rule fill-opacity clip-rule clip-path mask opacity color " +
  "stroke stroke-width stroke-linecap stroke-linejoin stroke-miterlimit stroke-dasharray stroke-dashoffset stroke-opacity offset stop-color stop-opacity gradientUnits gradientTransform spreadMethod " +
  "patternUnits patternContentUnits patternTransform clipPathUnits maskUnits maskContentUnits href xlink:href font-family font-size font-weight font-style text-anchor letter-spacing dx dy display visibility").split(" ");

/** Takes out every way CSS can load something from outside. Only links to ids in the same file stay. */
const safeCss = (css: string) =>
  css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/[\\<]/g, "").replace(/@import[^;]*;?/gi, "").replace(/@font-face\s*\{[^}]*\}/gi, "")
    .replace(/url\(\s*(['"]?)(?!\s*['"]?#)[^)]*\)/gi, "none").replace(/expression\s*\(|javascript:|(https?:)?\/\/[^\s)"';}]*/gi, "");

/** Keeps only drawing tags and attributes: no scripts, events, outside links, embedded pages or animation. */
export function cleanSvg(raw: string): string {
  if (/<image[\s>]/i.test(raw)) throw new LogoError("This SVG has a photo inside it, not shapes. Please export the logo as a real vector SVG, or upload a PNG.");
  const body = sanitizeHtml(raw.replace(/<!DOCTYPE[^>[]*(\[[\s\S]*?\])?[^>]*>/gi, ""), {
    allowedTags: TAGS,
    allowedAttributes: { "*": ATTRS },
    allowVulnerableTags: true,
    allowProtocolRelative: false,
    parseStyleAttributes: false,
    nonTextTags: ["script", "foreignObject", "iframe", "metadata", "textarea", "noscript"],
    parser: { xmlMode: true, lowerCaseTags: false, lowerCaseAttributeNames: false },
    transformTags: {
      "*": (tagName, attribs) => {
        const out: Record<string, string> = {};
        for (const [k, v] of Object.entries(attribs)) {
          if (k === "href" || k === "xlink:href") { if (/^#[\w:.-]+$/.test(v.trim())) out[k] = v.trim(); }
          else out[k] = safeCss(v);
        }
        return { tagName, attribs: out };
      },
    },
  }).replace(/(<style[^>]*>)([\s\S]*?)(<\/style>)/g, (_, a, css, z) => a + safeCss(css) + z);

  const root = body.match(/<svg([^>]*)>([\s\S]*)<\/svg>/);
  if (!root) throw new LogoError("This file is not a working SVG.");
  const attr = (name: string) => root[1].match(new RegExp(`(?<![\\w-])${name}="([^"]*)"`))?.[1];
  const box = (attr("viewBox") || `0 0 ${parseFloat(attr("width") || "")} ${parseFloat(attr("height") || "")}`).trim().split(/[\s,]+/).map(Number);
  if (box.length !== 4 || box.some((n) => !Number.isFinite(n)) || box[2] <= 0 || box[3] <= 0) throw new LogoError("This SVG has no size. Please export it again with a viewBox.");
  const keep = ["fill", "stroke", "style", "class", "fill-rule", "stroke-width", "color"].map((n) => (attr(n) ? ` ${n}="${attr(n)}"` : "")).join("");
  return svgTag(box, keep, root[2]);
}
const svgTag = (box: number[], rest: string, inner: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${box.map((n) => +n.toFixed(3)).join(" ")}" width="${+box[2].toFixed(3)}" height="${+box[3].toFixed(3)}"${rest}>${inner}</svg>`;

const boxOf = (svg: string) => svg.match(/viewBox="([^"]*)"/)![1].split(" ").map(Number);

/** A PNG of the SVG whose longer side is `size`. */
export function svgToPng(svg: string, size = 1600): Promise<Buffer> {
  const [, , w, h] = boxOf(svg);
  const scale = size / Math.max(w, h);
  const sized = svg.replace(/width="[^"]*" height="[^"]*"/, `width="${Math.max(1, w * scale)}" height="${Math.max(1, h * scale)}"`);
  return sharp(Buffer.from(sized)).png().toBuffer();
}

async function corners(png: Buffer) {
  const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const at = (x: number, y: number) => data[(y * info.width + x) * 4 + 3];
  return [at(0, 0), at(info.width - 1, 0), at(0, info.height - 1), at(info.width - 1, info.height - 1)];
}
/** Cuts away the empty edge, so spacing in the guide is measured from the logo itself. */
async function trimmed(png: Buffer, clear: boolean) {
  const { data, info } = await sharp(png).trim(clear ? { background: "#00000000", threshold: 1 } : { threshold: 12 }).png().toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height, left: -(info.trimOffsetLeft ?? 0), top: -(info.trimOffsetTop ?? 0) };
}

export async function readLogo(file: File): Promise<Logo> {
  if (file.size > MAX_LOGO_BYTES) throw new LogoError("The logo is larger than 5 MB.");
  const bytes = Buffer.from(await file.arrayBuffer());
  const isPng = bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const text = isPng ? "" : bytes.toString("utf8");
  if (!isPng && !/<svg[\s>]/i.test(text)) throw new LogoError("Please upload the logo as an SVG or PNG file.");

  const svg = isPng ? "" : cleanSvg(text);
  try {
    const png = isPng ? await sharp(bytes).resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true }).png().toBuffer() : await svgToPng(svg);
    const clear = (await corners(png)).some((a) => a < 20);
    if ((await sharp(png).ensureAlpha().stats()).channels[3].max === 0) throw new LogoError("This logo file is empty. Please export it again.");
    const cut = await trimmed(png, clear);
    if (isPng) return { kind: "png", data: cut.data.toString("base64"), width: cut.width, height: cut.height, clear, vector: false };

    const box = boxOf(svg);
    const scale = 1600 / Math.max(box[2], box[3]);
    const next = [box[0] + cut.left / scale, box[1] + cut.top / scale, cut.width / scale, cut.height / scale];
    const inner = svg.match(/^<svg[^>]*>([\s\S]*)<\/svg>$/)![1];
    const rest = svg.match(/^<svg[^>]*height="[^"]*"([^>]*)>/)![1];
    return {
      kind: "svg", data: svgTag(next, rest, inner), width: cut.width, height: cut.height, clear, vector: clear,
      ...(/<text[\s>]/.test(svg) ? { note: "The logo SVG has live text in it. Ask the designer to convert text to outlines, or the letters may look different on another computer." }
        : !clear ? { note: "The logo SVG has its own background, so one-colour logos could not be made. Please export it with a transparent background." } : {}),
    };
  } catch (e) {
    if (e instanceof LogoError) throw e;
    throw new LogoError("This logo file could not be opened. Please export it again.");
  }
}

const NAMES: Record<string, string> = { black: "#000000", white: "#FFFFFF", red: "#FF0000", green: "#008000", blue: "#0000FF", yellow: "#FFFF00", orange: "#FFA500", gray: "#808080", grey: "#808080", navy: "#000080", silver: "#C0C0C0", gold: "#FFD700", purple: "#800080", pink: "#FFC0CB", teal: "#008080", maroon: "#800000" };
function parseColour(value: string): string | null {
  const v = value.trim().toLowerCase();
  if (/^(none|transparent|inherit|url\(|var\()/.test(v) || !v) return null;
  const rgb = v.match(/^rgba?\(\s*([\d.]+%?)[\s,]+([\d.]+%?)[\s,]+([\d.]+%?)/);
  if (rgb) return toHex(rgb.slice(1, 4).map((n) => (n.endsWith("%") ? parseFloat(n) * 2.55 : parseFloat(n))));
  return cleanHex(v.replace(/^(#[0-9a-f]{6})[0-9a-f]{2}$/, "$1")) ?? NAMES[v] ?? "#000000";
}

/** The same drawing with each colour changed by `change`. Masks are left alone: there, colour means see-through. */
function recolour(svg: string, change: (hex: string) => string) {
  const one = (value: string) => { const c = parseColour(value.replace(/\s*!important/i, "")); return c ? change(c) : value; };
  const out = svg.split(/(<mask[\s\S]*?<\/mask>)/).map((part) =>
    part.startsWith("<mask") ? part : part
      .replace(/(?<![\w-])(fill|stroke|stop-color|color)="([^"]*)"/g, (_, k, v) => `${k}="${one(v)}"`)
      .replace(/(?<![\w-])(fill|stroke|stop-color|color)\s*:\s*([^;}"<]+)/g, (_, k, v) => `${k}:${one(v)}`)).join("");
  // a shape with no colour of its own is black
  return /^<svg[^>]*(?<![\w-])fill[=:]/.test(out) ? out : out.replace(/^<svg/, `<svg fill="${change("#000000")}"`);
}
const nearWhite = (hex: string) => luminance(hex) > 0.85;

/** One colour. White parts of the logo take the colour of the paper, so the drawing stays visible. */
export const oneColour = (svg: string, ink: string, paper: string) => recolour(svg, (c) => (nearWhite(c) ? paper : ink));
/** For dark backgrounds: dark parts turn white, other colours get lighter until they can be seen. */
export function lightLogo(svg: string, bg: string) {
  const light = (c: string) => { for (let i = 0; i <= 20; i++) { const m = mix(c, "#FFFFFF", i / 20); if (contrast(m, bg) >= 4.5) return m; } return "#FFFFFF"; };
  return recolour(svg, (c) => (nearWhite(c) ? bg : luminance(c) < 0.1 ? "#FFFFFF" : light(c)));
}

export const logoUri = (kind: "svg" | "png", data: string) => (kind === "png" ? `data:image/png;base64,${data}` : `data:image/svg+xml;base64,${Buffer.from(data).toString("base64")}`);
export const logoPng = async (logo: Logo) => (logo.kind === "png" ? Buffer.from(logo.data, "base64") : svgToPng(logo.data, 1000));
