import { checkColours, toHundred } from "./colours";
import { COUNT, MAX, type Colour, type GuideContent } from "./config";
import { fontProblem } from "./fonts";

/** Shortens at a word, so the text stays inside its place on the page. */
function cap(value: unknown, max: number) {
  const s = String(value ?? "").replace(/\s+/g, " ").trim();
  if (s.length <= max) return s;
  const cut = s.slice(0, max - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), max * 0.6)).trim()}…`;
}
const list = (value: unknown, max: number, count: number) => (Array.isArray(value) ? value : []).map((v) => cap(v, max)).filter(Boolean).slice(0, count);
const font = (value: unknown, or: string) => String(value ?? "").replace(/[^A-Za-z0-9 ]/g, "").trim().slice(0, 40) || or;

/** Checks text and colours, from Claude or from the editor. `exact`: the shares must already add up to 100. */
export function checkContent(raw: any, exact: boolean): { content: GuideContent; notes: string[] } {
  if (!raw || !Array.isArray(raw.colours)) throw new Error("The guide has no colours");
  const shares = raw.colours.map((c: any) => Number(c?.percent));
  const total = shares.reduce((a: number, b: number) => a + b, 0);
  if (exact && (total !== 100 || shares.some((s: number) => !Number.isInteger(s) || s < 1))) throw new Error(`Colour percentages must be whole numbers that add up to 100. Now they add up to ${Number.isFinite(total) ? total : "nothing"}.`);
  const percent = exact ? shares : toHundred(shares);
  const { colours, notes } = checkColours(raw.colours.map((c: any, i: number): Colour => ({ name: cap(c?.name, MAX.colourName) || "Colour", hex: c?.hex, role: c?.role, use_for: cap(c?.use_for, MAX.use_for), percent: percent[i] })));
  const content: GuideContent = {
    brand_idea: cap(raw.brand_idea, MAX.brand_idea),
    logo_meaning: (Array.isArray(raw.logo_meaning) ? raw.logo_meaning : []).slice(0, COUNT.logo_meaning).map((m: any) => ({ title: cap(m?.title, MAX.title), text: cap(m?.text, MAX.meaning) })),
    colours,
    fonts: { heading: font(raw.fonts?.heading, "Poppins"), body: font(raw.fonts?.body, "Poppins"), fallback: font(raw.fonts?.fallback, "Arial") },
    logo_dos: list(raw.logo_dos, MAX.rule, COUNT.logo_dos),
    logo_donts: list(raw.logo_donts, MAX.rule, COUNT.logo_donts),
    tone_of_voice: cap(raw.tone_of_voice, MAX.tone),
    sample_headlines: list(raw.sample_headlines, MAX.headline, COUNT.sample_headlines),
    stationery_notes: list(raw.stationery_notes, MAX.note, COUNT.stationery_notes),
    signage_notes: list(raw.signage_notes, MAX.note, COUNT.signage_notes),
  };
  if (!content.brand_idea || !content.logo_meaning.length) throw new Error("The guide text is not complete");
  return { content, notes };
}

/** Swaps a font that Google Fonts does not have, or that has no Hindi letters when the guide needs them. */
export async function checkFonts(fonts: GuideContent["fonts"], hindi: boolean): Promise<string[]> {
  const notes: string[] = [];
  for (const key of ["heading", "body"] as const) {
    const why = fonts[key] === "Poppins" ? "" : await fontProblem(fonts[key], hindi);
    if (!why) continue;
    notes.push(`Font ${fonts[key]} ${why}, so Poppins is used`);
    fonts[key] = "Poppins";
  }
  return [...new Set(notes)];
}
