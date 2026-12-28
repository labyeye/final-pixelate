/**
 * Reads a UPI payment screenshot (PhonePe, GPay, Paytm …) in the browser.
 * The picture never leaves the device: the text reader is served from /public/ocr.
 */

export type PaymentDetails = {
  status: "paid" | "pending" | "failed" | "received";
  amount?: number;
  /** yyyy-mm-dd */
  date?: string;
  time?: string;
  payee?: string;
  upiId?: string;
  transactionId?: string;
  utr?: string;
  /** Last four digits of the account the money left from. */
  account?: string;
};

type Box = { x0: number; y0: number; x1: number; y1: number };

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

const toAmount = (raw = "") => {
  const m = /(\d{1,3}(?:,\d{2,3})+|\d{1,7})(\.\d{1,2})?/.exec(raw);
  return m ? Number(m[1].replace(/,/g, "") + (m[2] ?? "")) || undefined : undefined;
};

function findDate(text: string): { date?: string; time?: string } {
  const pad = (n: string | number) => String(n).padStart(2, "0");
  const mon = "(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*";
  let parts: [string, number, string] | undefined;
  let m = new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s*${mon}\\.?,?\\s*(20\\d{2})`, "i").exec(text);
  if (m) parts = [m[3], MONTHS.indexOf(m[2].toLowerCase()) + 1, m[1]];
  else if ((m = new RegExp(`\\b${mon}\\.?\\s*(\\d{1,2})(?:st|nd|rd|th)?,?\\s*(20\\d{2})`, "i").exec(text)))
    parts = [m[3], MONTHS.indexOf(m[1].toLowerCase()) + 1, m[2]];
  else if ((m = /\b(\d{1,2})[/-](\d{1,2})[/-](20\d{2})\b/.exec(text))) parts = [m[3], Number(m[2]), m[1]];
  if (!parts || !m || parts[1] > 12 || Number(parts[2]) > 31) return {};
  // the clock in the phone's status bar has no am/pm and is not next to the date
  const near = text.slice(Math.max(0, m.index - 25), m.index + m[0].length + 25);
  const time = /\b(\d{1,2}:\d{2})\s*([ap])\.?m\b/i.exec(near);
  return { date: `${parts[0]}-${pad(parts[1])}-${pad(parts[2])}`, time: time ? `${time[1]} ${time[2].toUpperCase()}M` : undefined };
}

/** Text after a label, on the same line or on one of the next two. */
function idAfter(rows: string[], label: RegExp, value: RegExp): string | undefined {
  for (let i = 0; i < rows.length; i++) {
    const at = label.exec(rows[i]);
    if (!at) continue;
    for (const part of [rows[i].slice(at.index + at[0].length), rows[i + 1] ?? "", rows[i + 2] ?? ""]) {
      const hit = value.exec(part);
      if (hit) return hit[0];
    }
  }
}

function cleanName(raw: string): string | undefined {
  const words = raw
    .replace(/^[\s:.\-]+/, "")
    .split(/\s+/)
    .filter((w) => !/\d/.test(w) && /^[A-Za-z][A-Za-z.'&-]*$/.test(w));
  // round avatars and arrows are read as stray small letters around the name
  while (words.length > 1 && (/^[a-z]{1,2}$/.test(words[0]) || (words[0].length === 1 && words.length > 2))) words.shift();
  while (words.length > 1 && /^[a-z]{1,2}$/.test(words[words.length - 1])) words.pop();
  const name = words.join(" ");
  if (name.length < 3) return undefined;
  return name === name.toUpperCase() ? name.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase()) : name;
}

/** Null when the picture is not a payment screenshot. */
export function parsePayment(lines: string[], amount?: number): PaymentDetails | null {
  const rows = lines.map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);
  const text = rows.join("\n");
  if (!/\b(upi|utr|paid to|transaction id|transaction successful|payment successful|ref(erence)?\.? ?(no|id|number)|g ?pay|phonepe|paytm|bhim|debited)\b/i.test(text)) return null;

  const status = /\b(failed|declined|unsuccessful)\b/i.test(text)
    ? "failed"
    : /\b(received from|credited to)\b/i.test(text) && !/\b(paid to|debited from|sent to)\b/i.test(text)
      ? "received"
      : /\b(pending|processing)\b/i.test(text)
        ? "pending"
        : "paid";

  const toRow = rows.findIndex((r) => /\b(paid to|sent to|to)\b\s*:?/i.test(r));
  let payee = cleanName(rows.map((r) => /banking name\s*:?(.*)/i.exec(r)?.[1]).find(Boolean) ?? "");
  for (const label of [/\bpaid to\b\s*:?(.*)/i, /^\W*to\b\s*:?(.*)/i]) {
    const i = rows.findIndex((r) => label.test(r));
    if (!payee && i >= 0) payee = cleanName(label.exec(rows[i])![1]) ?? cleanName(rows[i + 1] ?? "");
  }

  const upi = /[a-z0-9][\w.-]{2,} ?@ ?[a-z]{2,}\b(?!\.)/i.exec(rows.slice(Math.max(0, toRow)).join("\n"))?.[0];
  const twelve = /\b[\dOIl]{12}\b/;
  const digitsOnly = (s?: string) => s?.replace(/O/g, "0").replace(/[Il]/g, "1");
  const utr = digitsOnly(idAfter(rows, /\b(utr|rrn)( ?(no|number))?\b\.?/i, twelve) ?? idAfter(rows, /upi (transaction|ref(erence)?\.?) ?(id|no|number)?\b\.?/i, twelve));
  const transactionId =
    /\bT\d{20,24}\b/.exec(text)?.[0] ??
    utr ??
    idAfter(rows, /(transaction|txn|order|ref(erence)?\.?) ?(id|no|number)\b\.?/i, /\b(?=[A-Za-z0-9_-]*\d[A-Za-z0-9_-]*\d)[A-Za-z0-9_-]{8,}/);

  return {
    status,
    amount: amount ?? toAmount(/\b(?:rs\.?|inr) ?([\d,.]+)/i.exec(text)?.[1]),
    ...findDate(text),
    payee,
    upiId: upi?.replace(/ /g, "").replace(/([a-z\d])O(?=\d)/g, "$10"),
    transactionId,
    utr,
    account: /[Xx*•]{2,} ?(\d{4})\b/.exec(text)?.[1],
  };
}

/** Same name even when one side has only the first name, or a surname more. */
export function matchPerson<T extends { name?: string }>(name: string | undefined, people: T[]): T | undefined {
  const split = (s = "") => s.toLowerCase().split(/[^a-z]+/).filter(Boolean);
  const want = split(name);
  if (!want.length) return undefined;
  const scored = people
    .map((p) => ({ p, has: split(p.name) }))
    .filter(({ has }) => has[0] === want[0] && (has.length <= want.length ? has.every((w) => want.includes(w)) : want.every((w) => has.includes(w))))
    .map(({ p, has }) => ({ p, score: has.filter((w) => want.includes(w)).length }))
    .sort((a, b) => b.score - a.score);
  // two people fit equally well: leave the choice to the user
  return scored.length > 1 && scored[0].score === scored[1].score ? undefined : scored[0]?.p;
}

/** Black text on white whatever the app's colours: every pixel becomes its distance from its row's background. */
async function flatten(file: File): Promise<HTMLCanvasElement> {
  const img = await createImageBitmap(file);
  const scale = 1200 / img.width;
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = Math.min(6000, Math.round(img.height * scale));
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, 1200, img.height * scale);
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const px = data.data;
  const row = canvas.width * 4;
  for (let y = 0; y < canvas.height; y++) {
    const start = y * row;
    const bg = [0, 1, 2].map((c) => {
      const sample: number[] = [];
      for (let i = start + c; i < start + row; i += 16) sample.push(px[i]);
      return sample.sort((a, b) => a - b)[sample.length >> 1];
    });
    for (let i = start; i < start + row; i += 4) {
      const far = Math.max(Math.abs(px[i] - bg[0]), Math.abs(px[i + 1] - bg[1]), Math.abs(px[i + 2] - bg[2]));
      px[i] = px[i + 1] = px[i + 2] = 255 - Math.min(255, far < 24 ? 0 : far * 1.4);
      px[i + 3] = 255;
    }
  }
  ctx.putImageData(data, 0, 0);
  return canvas;
}

const GRID_W = 12;
const GRID_H = 18;

/** The glyph squeezed into a small grid of ink amounts (0–1), so two glyphs can be compared. */
function grid(source: HTMLCanvasElement, box: Box): number[] {
  const ctx = source.getContext("2d", { willReadFrequently: true })!;
  const w = box.x1 - box.x0;
  const h = box.y1 - box.y0;
  const px = ctx.getImageData(box.x0, box.y0, w, h).data;
  const dark = (x: number, y: number) => px[(y * w + x) * 4] < 128;
  let [l, r, t, b] = [w, -1, h, -1];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (dark(x, y)) [l, r, t, b] = [Math.min(l, x), Math.max(r, x), Math.min(t, y), Math.max(b, y)];
  const out: number[] = new Array(GRID_W * GRID_H).fill(0);
  if (r < l) return out;
  const gw = r - l + 1;
  const gh = b - t + 1;
  for (let gy = 0; gy < GRID_H; gy++)
    for (let gx = 0; gx < GRID_W; gx++) {
      let ink = 0;
      for (let s = 0; s < 9; s++) {
        const x = l + Math.floor(((gx + ((s % 3) + 0.5) / 3) / GRID_W) * gw);
        const y = t + Math.floor(((gy + (Math.floor(s / 3) + 0.5) / 3) / GRID_H) * gh);
        if (dark(x, y)) ink++;
      }
      out[gy * GRID_W + gx] = ink / 9;
    }
  return out;
}

let samples: { rupee: boolean; cells: number[] }[] | undefined;
function glyphSamples() {
  if (samples) return samples;
  samples = [];
  for (const font of ["Inter, Arial, sans-serif", "Roboto, 'Noto Sans', sans-serif", "system-ui, sans-serif"])
    for (const weight of [400, 700])
      for (const glyph of "₹0123456789ABCDEFGHJKLMNPQRSTUVXYZabcdefghkmnopqrstuvxyz") {
        const c = document.createElement("canvas");
        c.width = c.height = 120;
        const ctx = c.getContext("2d", { willReadFrequently: true })!;
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, 120, 120);
        ctx.fillStyle = "#000";
        ctx.font = `${weight} 72px ${font}`;
        ctx.fillText(glyph, 30, 85);
        samples.push({ rupee: glyph === "₹", cells: grid(c, { x0: 0, y0: 0, x1: 120, y1: 120 }) });
      }
  return samples;
}

/** How far the shape is from a ₹ (0 = identical), or null when it is something else. */
function rupeeScore(source: HTMLCanvasElement, box: Box): number | null {
  const cells = grid(source, box);
  const best = (rupee: boolean) =>
    Math.min(...glyphSamples().filter((s) => s.rupee === rupee).map((s) => s.cells.reduce((sum, v, i) => sum + (v - cells[i]) ** 2, 0)));
  const score = best(true);
  return score < 45 && score < best(false) ? score : null;
}

/** Boxes around every separate dark shape. */
function shapes(canvas: HTMLCanvasElement): Box[] {
  const { width: w, height: h } = canvas;
  const px = canvas.getContext("2d", { willReadFrequently: true })!.getImageData(0, 0, w, h).data;
  const todo = new Uint8Array(w * h);
  for (let i = 0; i < todo.length; i++) todo[i] = px[i * 4] < 128 ? 1 : 0;
  const boxes: Box[] = [];
  const stack: number[] = [];
  for (let i = 0; i < todo.length; i++) {
    if (!todo[i]) continue;
    const box = { x0: w, y0: h, x1: 0, y1: 0 };
    todo[i] = 0;
    stack.push(i);
    while (stack.length) {
      const at = stack.pop()!;
      const x = at % w;
      const y = (at - x) / w;
      box.x0 = Math.min(box.x0, x);
      box.x1 = Math.max(box.x1, x + 1);
      box.y0 = Math.min(box.y0, y);
      box.y1 = Math.max(box.y1, y + 1);
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const next = at + dy * w + dx;
          if (x + dx >= 0 && x + dx < w && next >= 0 && next < todo.length && todo[next]) {
            todo[next] = 0;
            stack.push(next);
          }
        }
    }
    boxes.push(box);
  }
  return boxes;
}

/**
 * The number written after the main ₹. The text reader does not know ₹: it skips it or
 * calls it "2" or "3", so ₹5,000 can come back as 25,000. The sign is therefore found by its shape
 * and only the part to its right is handed to the reader.
 */
function amountPicture(canvas: HTMLCanvasElement): HTMLCanvasElement | undefined {
  const all = shapes(canvas);
  const signs: (Box & { end: number })[] = [];
  for (const b of all) {
    const h = b.y1 - b.y0;
    const ratio = (b.x1 - b.x0) / h;
    if (h < 18 || h > 220 || ratio < 0.4) continue;
    if (ratio < 0.95 && rupeeScore(canvas, b) !== null) signs.push({ ...b, end: b.x1 });
    else if (ratio >= 0.8 && ratio < 8) {
      // the sign can touch the digit after it: look for it in the left part of the shape
      const cuts = [0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8]
        .map((r) => ({ ...b, x1: b.x0 + Math.round(h * r), end: b.x1 }))
        .map((cut) => ({ cut, score: rupeeScore(canvas, cut) }))
        .filter((c) => c.score !== null)
        .sort((a, b) => a.score! - b.score!);
      if (cuts[0]) signs.push(cuts[0].cut);
    }
  }
  const tallest = Math.max(0, ...signs.map((b) => b.y1 - b.y0));
  // the paid amount is the biggest one, and the first when several are equally big (cashback, bank line)
  const rank = (b: Box) => (b.y1 - b.y0 > tallest * 0.85 ? 0 : 1);
  const sign = signs.sort((a, b) => rank(a) - rank(b) || a.y0 - b.y0)[0];
  if (!sign) return undefined;
  const h = sign.y1 - sign.y0;
  const area = { x0: sign.x1, y0: sign.y0 - h * 0.15, x1: sign.end, y1: sign.y1 + h * 0.35 };
  for (const b of all.filter((b) => b.x0 >= sign.x1 - 2 && b.y0 >= area.y0 && b.y1 <= area.y1).sort((a, b) => a.x0 - b.x0)) {
    if (b.x0 - area.x1 > h * 0.6) break;
    area.x1 = Math.max(area.x1, b.x1);
  }
  const scale = 48 / h;
  const pad = 24;
  const out = document.createElement("canvas");
  const [w, tall] = [area.x1 - area.x0, area.y1 - area.y0];
  out.width = Math.ceil(w * scale) + pad * 2;
  out.height = Math.ceil(tall * scale) + pad * 2;
  const ctx = out.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, out.width, out.height);
  if (w > 0) ctx.drawImage(canvas, area.x0, area.y0, w, tall, pad, pad, w * scale, tall * scale);
  return out;
}

export async function readPaymentScreenshot(file: File): Promise<PaymentDetails | null> {
  const [{ createWorker }, canvas] = await Promise.all([import("tesseract.js"), flatten(file)]);
  const worker = await createWorker("eng", 1, {
    workerPath: "/ocr/worker.min.js",
    corePath: "/ocr/tesseract-core-simd-lstm.wasm.js",
    langPath: "/ocr",
    workerBlobURL: false,
  });
  try {
    // "sparse text": screenshots are scattered labels, not paragraphs
    await worker.setParameters({ tessedit_pageseg_mode: "11" as any });
    const { data } = await worker.recognize(canvas, {}, { text: true, blocks: true });
    // sparse mode splits a row into pieces: put the words at the same height back on one line
    const rows: { y: number; words: { x: number; text: string }[] }[] = [];
    const words = (data.blocks ?? []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines.flatMap((l) => l.words)));
    for (const w of words.sort((a, b) => a.bbox.y0 - b.bbox.y0)) {
      const y = (w.bbox.y0 + w.bbox.y1) / 2;
      const row = rows.find((r) => Math.abs(r.y - y) < 14);
      if (row) row.words.push({ x: w.bbox.x0, text: w.text });
      else rows.push({ y, words: [{ x: w.bbox.x0, text: w.text }] });
    }
    const lines = rows.sort((a, b) => a.y - b.y).map((r) => r.words.sort((a, b) => a.x - b.x).map((w) => w.text).join(" "));
    if (!parsePayment(lines)) return null;

    await worker.setParameters({ tessedit_pageseg_mode: "7" as any, tessedit_char_whitelist: "0123456789,." });
    const picture = amountPicture(canvas);
    const amount = picture && toAmount((await worker.recognize(picture)).data.text);
    return parsePayment(lines, amount);
  } finally {
    await worker.terminate();
  }
}
