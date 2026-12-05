// Excel -> expense rows, and expense -> PDF voucher. Runs in the browser.
import * as XLSX from "xlsx";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

export type BillItem = { name: string; qty: number | null; amount: number };
export type ImportedExpense = {
  title: string;
  amount: number;
  category: string;
  paymentMethod: string;
  status: string;
  vendor: string;
  reference: string;
  date: string; // yyyy-mm-dd
  note: string;
  items?: BillItem[];
};

// first match wins, so the specific ones come first
const CATEGORY_WORDS: [string, RegExp][] = [
  ["salary", /salary|payroll|wages|stipend|incentive/i],
  ["freelancer", /freelanc|contractor|consultan/i],
  ["marketing", /\b(ads?|advert\w*|marketing|promotion|banner|flyer|brochure|hoarding|seo|campaign)\b|google ads|meta ads|facebook|instagram/i],
  ["software", /software|subscription|licen[cs]e|hosting|domain|server|cloud|aws|azure|figma|canva|adobe|github|openai|anthropic|saas|vps/i],
  ["utilities", /electric|power bill|water|internet|broadband|wifi|recharge|mobile bill|telephone|gas bill/i],
  ["travel", /travel|cab|taxi|uber|\bola\b|rapido|flight|train|bus|fuel|petrol|diesel|hotel|toll|parking|courier|freight|transport/i],
  ["food", /food|lunch|dinner|breakfast|snack|\btea\b|coffee|restaurant|zomato|swiggy|party/i],
  ["legal", /legal|lawyer|audit|\bca fee|chartered|\bgst filing|registration|compliance|trademark|notary/i],
  ["equipment", /laptop|computer|desktop|monitor|keyboard|mouse|printer|camera|router|hardware|equipment|\bssd\b|\bram\b|charger|\bups\b|repair/i],
  ["office", /rent|office|furniture|chair|table|stationery|pantry|cleaning|maintenance/i],
  ["inventory", /inventory|stock|raw material|purchase|goods/i],
];

export const guessCategory = (text: string) =>
  CATEGORY_WORDS.find(([, re]) => re.test(text))?.[0] || "miscellaneous";

function guessPayment(text: string) {
  const t = text.toLowerCase();
  if (/upi|gpay|google pay|phonepe|paytm/.test(t)) return "upi";
  if (/credit/.test(t)) return "credit_card";
  if (/debit/.test(t)) return "debit_card";
  if (/cheque|check/.test(t)) return "cheque";
  if (/cash/.test(t)) return "cash";
  if (/bank|neft|imps|rtgs|transfer/.test(t)) return "bank_transfer";
  return "other";
}

const text = (v: unknown) => String(v ?? "").trim();

export function toNumber(v: unknown): number {
  if (typeof v === "number") return v;
  const n = parseFloat(text(v).replace(/rs\.?|inr|[₹,\s]|\/-/gi, ""));
  return Number.isFinite(n) ? n : 0;
}

const pad = (n: number) => String(n).padStart(2, "0");
const iso = (y: number, m: number, d: number) =>
  m >= 1 && m <= 12 && d >= 1 && d <= 31 ? `${y}-${pad(m)}-${pad(d)}` : "";

/** Excel serial numbers and Indian day-first strings. "" when it isn't a date. */
export function toDate(v: unknown): string {
  if (typeof v === "number" && v > 20000 && v < 80000) {
    const d = XLSX.SSF.parse_date_code(v);
    return d ? iso(d.y, d.m, d.d) : "";
  }
  const s = text(v);
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return iso(+m[1], +m[2], +m[3]);
  m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/);
  if (m) return iso(+m[3] < 100 ? 2000 + +m[3] : +m[3], +m[2], +m[1]);
  m = s.match(/^(\d{1,2})[ -]([a-z]{3})[a-z]*[ ,-]+(\d{2,4})$/i);
  if (!m) return "";
  const month = "janfebmaraprmayjunjulaugsepoctnovdec".indexOf(m[2].toLowerCase());
  return month < 0 ? "" : iso(+m[3] < 100 ? 2000 + +m[3] : +m[3], month / 3 + 1, +m[1]);
}

const COLUMNS = {
  date: /date/i,
  vendor: /vendor|supplier|paid to|party|payee|shop|merchant/i,
  title: /desc|particular|item|title|detail|product|service|expense|purpose|narration|^name$/i,
  reference: /invoice|bill ?no|ref|voucher|receipt|txn|transaction/i,
  method: /method|mode|paid by|payment type/i,
  status: /status/i,
  category: /category|head/i,
  qty: /qty|quantity|units/i,
  note: /note|remark|comment/i,
};
// best amount column first
const AMOUNT = [/grand|net amount|total/i, /amount|amt/i, /paid|debit|cost|value/i, /price|rate/i];
type Key = keyof typeof COLUMNS | "amount";

function findHeader(rows: unknown[][]) {
  for (let r = 0; r < Math.min(rows.length, 30); r++) {
    const cells = rows[r].map(text);
    const cols: Partial<Record<Key, number>> = {};
    for (const re of AMOUNT) {
      const i = cells.findIndex((c) => re.test(c) && !/date|mode|method|to$|by$|status/i.test(c));
      if (i >= 0) {
        cols.amount = i;
        break;
      }
    }
    if (cols.amount === undefined) continue;
    const used = new Set([cols.amount]);
    for (const [key, re] of Object.entries(COLUMNS)) {
      const i = cells.findIndex((c, j) => !used.has(j) && re.test(c));
      if (i >= 0) {
        cols[key as Key] = i;
        used.add(i);
      }
    }
    // a "Total: 500" line has an amount word too: a real header names at least one more column
    if (used.size > 1 && cells.every((c) => !c || isNaN(Number(c)))) return { row: r, cols };
  }
  return null;
}

/** "Vendor: ABC" or ["Vendor", "ABC"] anywhere in the sheet. */
function labelled(rows: unknown[][], label: RegExp): unknown {
  for (const row of rows) {
    for (let i = 0; i < row.length; i++) {
      const cell = text(row[i]);
      if (!label.test(cell)) continue;
      const inline = cell.split(/[:\-–]\s+|:/).slice(1).join(" ").trim();
      if (inline) return inline;
      const next = row.slice(i + 1).find((x) => text(x));
      if (next !== undefined) return next;
    }
  }
  return "";
}

/**
 * Two kinds of sheet:
 *  - has a Date column  -> a register, every row is one expense
 *  - no Date column     -> one bill: the rows are its items, vendor / date / bill no. are read from the top
 */
export function parseRows(rows: unknown[][], fileName: string): ImportedExpense[] {
  const header = findHeader(rows);
  if (!header) return [];
  const { cols } = header;
  const body = rows.slice(header.row + 1);
  const get = (row: unknown[], key: Key) => (cols[key] === undefined ? "" : row[cols[key]!]);
  const isTotal = (row: unknown[]) => row.some((c) => /^(sub ?total|grand ?total|total|net (amount|payable)|amount payable)\b/i.test(text(c)));
  const today = new Date().toLocaleDateString("en-CA");

  const build = (p: Partial<ImportedExpense> & { title: string; amount: number }, hint: string): ImportedExpense => ({
    category: guessCategory(hint),
    paymentMethod: "other",
    status: "paid",
    vendor: "",
    reference: "",
    date: today,
    note: "",
    ...p,
  });

  if (cols.date !== undefined) {
    let lastDate = today;
    return body
      .filter((row) => !isTotal(row) && toNumber(get(row, "amount")) > 0)
      .map((row) => {
        lastDate = toDate(get(row, "date")) || lastDate;
        const vendor = text(get(row, "vendor"));
        const title = text(get(row, "title")) || vendor || "Expense";
        const status = text(get(row, "status")).toLowerCase();
        return build(
          {
            title,
            amount: toNumber(get(row, "amount")),
            vendor,
            reference: text(get(row, "reference")),
            date: lastDate,
            note: text(get(row, "note")),
            paymentMethod: guessPayment(text(get(row, "method"))),
            status: /pend|unpaid|due/.test(status) ? "pending" : /cancel/.test(status) ? "cancelled" : "paid",
          },
          `${text(get(row, "category"))} ${title} ${vendor}`,
        );
      });
  }

  const items: BillItem[] = [];
  let total = 0;
  for (const row of body) {
    if (isTotal(row)) {
      // the last / biggest total line is the payable one (after tax)
      const n = toNumber(get(row, "amount")) || Math.max(0, ...row.map(toNumber));
      total = Math.max(total, n);
      continue;
    }
    const name = text(get(row, "title"));
    const amount = toNumber(get(row, "amount"));
    if (!total && name && amount) items.push({ name, amount, qty: toNumber(get(row, "qty")) || null });
  }
  const sum = items.reduce((s, i) => s + i.amount, 0);
  const amount = Math.round((total || sum) * 100) / 100;
  if (!amount) return [];
  const top = rows.slice(0, header.row);
  const vendor = text(labelled(rows, /^(vendor|supplier|seller|sold by|from|paid to)\b/i)) || text(top[0]?.find((c) => text(c)));
  const names = items.map((i) => i.name).join(", ");
  return [
    build(
      {
        title: names ? names.slice(0, 120) : fileName.replace(/\.\w+$/, ""),
        amount,
        vendor,
        reference: text(labelled(top, /^(invoice|bill|receipt) ?(no|number|#)/i)),
        date: toDate(labelled(top, /^((invoice|bill) )?date\b/i)) || today,
        paymentMethod: guessPayment(text(labelled(rows, /^(payment )?(mode|method)\b/i))),
        note: items.length ? `${items.length} items imported from ${fileName}` : `Imported from ${fileName}`,
        items,
      },
      `${names} ${vendor} ${fileName}`,
    ),
  ];
}

// ponytail: xlsx 0.18.5 has known issues with crafted files; fine while only signed-in staff import their own bills.
export async function readExpenseFile(file: File): Promise<ImportedExpense[]> {
  const book = XLSX.read(await file.arrayBuffer(), { raw: true }); // raw: keep "05/04/2026" day-first
  return book.SheetNames.flatMap((name) =>
    parseRows(XLSX.utils.sheet_to_json<unknown[]>(book.Sheets[name], { header: 1, defval: "", raw: true }), file.name),
  );
}

/** One-page (or more) expense voucher. labels = human names for category / payment method. */
export async function expenseVoucherPdf(e: any, labels: { category: string; payment: string }) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  let page = doc.addPage([595, 842]);
  let y = 790;
  // built-in fonts are Latin-1 only
  const safe = (v: unknown) => text(v).replace(/₹/g, "Rs.").replace(/\s+/g, " ").replace(/[^\x20-\x7e\xa0-\xff]/g, "?");
  const money = (n: number) => "Rs. " + Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const draw = (s: string, x: number, size = 11, f = font) => page.drawText(s, { x, y, size, font: f });
  const down = (h: number) => {
    y -= h;
    if (y < 60) {
      page = doc.addPage([595, 842]);
      y = 790;
    }
  };
  const rule = () => {
    page.drawLine({ start: { x: 50, y }, end: { x: 545, y }, thickness: 1, color: rgb(0, 0, 0) });
    down(20);
  };
  const wrap = (s: string, width: number) => {
    const lines: string[] = [];
    let line = "";
    for (const ch of s.split(/(?<= )/)) {
      if (line && font.widthOfTextAtSize(line + ch, 11) > width) {
        lines.push(line);
        line = "";
      }
      line += ch;
      while (font.widthOfTextAtSize(line, 11) > width) {
        let n = line.length - 1;
        while (font.widthOfTextAtSize(line.slice(0, n), 11) > width) n--;
        lines.push(line.slice(0, n));
        line = line.slice(n);
      }
    }
    return [...lines, line];
  };

  draw("Pixelate Nest", 50, 20, bold);
  down(22);
  draw("EXPENSE VOUCHER", 50, 12, bold);
  down(14);
  rule();
  for (const [k, v] of [
    ["Date", text(e.date).slice(0, 10).split("-").reverse().join("/")],
    ["Expense", e.title],
    ["Category", labels.category],
    ["Paid to", e.vendor],
    ["Bill / Ref no.", e.reference],
    ["Payment method", labels.payment],
    ["Status", text(e.status || "paid").toUpperCase()],
    ["Staff", e.staffName],
    ["Project", e.linkedProjectTitle],
    ["Notes", e.note],
  ]) {
    if (!text(v)) continue;
    draw(k, 50, 11, bold);
    for (const line of wrap(safe(v), 360)) {
      draw(line, 180);
      down(16);
    }
    down(4);
  }
  if (Array.isArray(e.items) && e.items.length) {
    down(8);
    draw("Item", 50, 11, bold);
    draw("Qty", 390, 11, bold);
    draw("Amount", 460, 11, bold);
    down(6);
    rule();
    for (const item of e.items) {
      draw(item.qty ? String(item.qty) : "", 390);
      draw(money(item.amount), 460);
      for (const line of wrap(safe(item.name), 320)) {
        draw(line, 50);
        down(16);
      }
    }
    const other = Number(e.amount) - e.items.reduce((s: number, i: BillItem) => s + i.amount, 0);
    if (Math.abs(other) >= 0.01) {
      draw(other > 0 ? "Tax / other charges" : "Discount / adjustment", 50);
      draw(money(other), 460);
      down(16);
    }
  }
  down(8);
  rule();
  draw("TOTAL", 50, 14, bold);
  draw(money(e.amount), 400, 14, bold);
  down(80);
  draw("Prepared by: ______________", 50);
  draw("Approved by: ______________", 345);
  return doc.save();
}
