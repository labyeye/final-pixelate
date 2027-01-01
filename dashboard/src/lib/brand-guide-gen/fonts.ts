// Google Fonts are fetched once by the server and put inside the page, so the preview and the PDF never wait for Google or show another font.
const AGENT = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36"; // gets woff2 and the subset names
const get = (url: string) => fetch(url, { headers: { "User-Agent": AGENT }, signal: AbortSignal.timeout(20_000) });

/** The font's CSS from Google; null when Google Fonts does not have it. Throws when Google cannot be reached. */
async function googleCss(family: string): Promise<string | null> {
  for (const weights of [":wght@400;600;700", ""]) { // some fonts have one weight only
    const res = await get(`https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}${weights}&display=swap`);
    if (res.ok) return res.text();
    if (res.status >= 500 || res.status === 429) throw new Error(`Google Fonts answered ${res.status}`);
  }
  return null;
}

const MAX_KEPT = 40;
const kept = new Map<string, Promise<unknown>>();
/** Remembers good answers only, so a failed one is tried again next time. */
function remember<T>(key: string, make: () => Promise<T>): Promise<T> {
  const old = kept.get(key) as Promise<T> | undefined;
  if (old) return old;
  const next = make();
  kept.set(key, next);
  next.catch(() => kept.delete(key));
  if (kept.size > MAX_KEPT) kept.delete(kept.keys().next().value!);
  return next;
}
const cssOf = (family: string) => remember(`css:${family}`, () => googleCss(family));

export async function fontProblem(family: string, hindi: boolean): Promise<string> {
  const css = await cssOf(family).catch(() => undefined);
  if (css === undefined) return ""; // cannot check now
  return css === null ? "is not on Google Fonts" : hindi && !css.includes("/* devanagari */") ? "has no Hindi letters" : "";
}

const embed = (family: string, hindi: boolean) => remember(`font:${family}:${hindi}`, async () => {
  const css = await cssOf(family);
  if (!css) return "";
  const wanted = ["latin", "latin-ext", ...(hindi ? ["devanagari"] : [])];
  const faces = [...css.matchAll(/\/\* ([\w-]+) \*\/\s*(@font-face\s*\{[^}]*\})/g)].filter((m) => wanted.includes(m[1])).map((m) => m[2]);
  // a variable font uses one file for every weight: keep it once
  const files = new Map<string, { face: string; weights: number[] }>();
  for (const face of faces) {
    const url = face.match(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/)?.[1];
    if (!url) continue;
    const weight = Number(face.match(/font-weight:\s*(\d+)/)?.[1] ?? 400);
    const same = files.get(url);
    if (same) same.weights.push(weight);
    else files.set(url, { face, weights: [weight] });
  }
  const out = await Promise.all([...files].map(async ([url, { face, weights }]) => {
    const res = await get(url);
    if (!res.ok) throw new Error(`Font file answered ${res.status}`);
    const data = Buffer.from(await res.arrayBuffer()).toString("base64");
    return face.replace(url, `data:font/woff2;base64,${data}`).replace(/font-weight:[^;]*;/, `font-weight:${weights.length > 1 ? `${Math.min(...weights)} ${Math.max(...weights)}` : weights[0]};`);
  }));
  return out.join("\n");
});

/** CSS with the fonts inside. Throws when they could not be fetched. */
export async function fontCss(fonts: { heading: string; body: string }, hindi: boolean): Promise<string> {
  const names = [...new Set([fonts.heading, fonts.body, ...(hindi ? ["Noto Sans Devanagari"] : [])])];
  return (await Promise.all(names.map((n) => embed(n, hindi)))).join("\n");
}
