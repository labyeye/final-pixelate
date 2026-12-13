import * as XLSX from "xlsx";
import jsPDF from "jspdf";

type Expense = Record<string, any>;

const day = (e: Expense) => {
  const d = new Date(e.date || e.createdAt);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};
const sum = (rows: Expense[]) => rows.reduce((s, e) => s + Number(e.amount || 0), 0);

function byCategory(items: Expense[], label: (id: string) => string) {
  const map = new Map<string, Expense[]>();
  for (const e of items) {
    const name = label(e.category) || "Other";
    map.set(name, [...(map.get(name) || []), e]);
  }
  return [...map.entries()].sort((a, b) => sum(b[1]) - sum(a[1]));
}

/** One workbook: a summary sheet, then a sheet per category. */
export function exportExcel(items: Expense[], label: (id: string) => string) {
  const groups = byCategory(items, label);
  const book = XLSX.utils.book_new();
  const summary = XLSX.utils.json_to_sheet([
    ...groups.map(([Category, rows]) => ({ Category, Records: rows.length, Amount: sum(rows) })),
    { Category: "TOTAL", Records: items.length, Amount: sum(items) },
  ]);
  summary["!cols"] = [{ wch: 28 }, { wch: 10 }, { wch: 14 }];
  XLSX.utils.book_append_sheet(book, summary, "Summary");

  const used = new Set(["summary"]);
  for (const [name, rows] of groups) {
    const sheet = XLSX.utils.json_to_sheet(
      rows.map((e) => ({
        Date: day(e), Title: e.title || "", Amount: Number(e.amount || 0), Status: e.status || "", "Payment method": e.paymentMethod || "",
        Vendor: e.vendor || "", Staff: e.staffName || "", Project: e.linkedProjectTitle || "", Reference: e.reference || "",
        Notes: e.note || "", "Created by": e.createdByName || "",
      })),
    );
    sheet["!cols"] = [14, 40, 12, 10, 16, 24, 22, 28, 20, 40, 18].map((wch) => ({ wch }));
    // Excel sheet names: max 31 chars, no []:*?/\ and unique
    let tab = name.replace(/[\[\]:*?/\\]/g, " ").slice(0, 31);
    while (used.has(tab.toLowerCase())) tab = `${tab.slice(0, 28)} 2`;
    used.add(tab.toLowerCase());
    XLSX.utils.book_append_sheet(book, sheet, tab);
  }
  XLSX.writeFile(book, `expenses-${new Date().toISOString().slice(0, 10)}.xlsx`);
}

/** A4 report: header band, totals per category, then each category with its photos. */
export function exportPdf(items: Expense[], label: (id: string) => string) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const L = 12, R = 198, BLUE: [number, number, number] = [2, 75, 171];
  let y = 0;
  const money = (n: number) => `Rs. ${n.toLocaleString("en-IN")}`;
  const room = (h: number) => {
    if (y + h <= 285) return false;
    doc.addPage();
    y = 14;
    return true;
  };
  const text = (value: string, x: number, at: number, size = 9, bold = false, align: "left" | "right" = "left") => {
    doc.setFont("helvetica", bold ? "bold" : "normal").setFontSize(size);
    doc.text(value, x, at, { align });
  };
  const bar = (left: string, right: string) => {
    doc.setFillColor(...BLUE).rect(L, y, R - L, 8, "F");
    doc.setTextColor(255);
    text(left, L + 3, y + 5.5, 10, true);
    text(right, R - 3, y + 5.5, 10, true, "right");
    doc.setTextColor(20);
    y += 8;
  };

  doc.setFillColor(...BLUE).rect(0, 0, 210, 30, "F");
  doc.setTextColor(255);
  text("PIXELATE NEST", L, 13, 18, true);
  text("Expense Report", L, 22, 12);
  text(new Date().toLocaleDateString("en-IN", { dateStyle: "long" }), R, 13, 10, false, "right");
  text(`${items.length} records  |  ${money(sum(items))}`, R, 22, 12, true, "right");
  doc.setTextColor(20);
  y = 38;

  const groups = byCategory(items, label);
  bar("Summary", "Amount");
  for (const [name, rows] of groups) {
    room(7);
    text(`${name} (${rows.length})`, L + 3, y + 5);
    text(money(sum(rows)), R - 3, y + 5, 9, true, "right");
    y += 7;
    doc.setDrawColor(220).line(L, y, R, y);
  }

  for (const [name, rows] of groups) {
    y += 8;
    room(24);
    bar(name, money(sum(rows)));
    for (const e of rows) {
      const lines: string[] = doc.setFontSize(9).splitTextToSize(String(e.title || ""), 118);
      const meta = [day(e), e.staffName, e.vendor, e.paymentMethod, e.reference && `Ref ${e.reference}`, e.status].filter(Boolean).join("  |  ");
      const metaLines: string[] = doc.setFontSize(7.5).splitTextToSize(meta, 130);
      const h = Math.max(16, lines.length * 4 + metaLines.length * 3.5 + 5);
      if (room(h)) bar(`${name} (continued)`, "");
      doc.setDrawColor(190).rect(L + 1, y + 1.5, 13, 13);
      if (e.photo) {
        try {
          doc.addImage(e.photo, L + 1, y + 1.5, 13, 13);
        } catch {
          /* unreadable picture: keep the empty box */
        }
      }
      doc.setFont("helvetica", "bold").setFontSize(9);
      doc.text(lines, L + 18, y + 5);
      doc.setFont("helvetica", "normal").setFontSize(7.5).setTextColor(110);
      doc.text(metaLines, L + 18, y + 5 + lines.length * 4);
      doc.setTextColor(20);
      text(money(Number(e.amount || 0)), R - 3, y + 6, 10, true, "right");
      y += h;
      doc.setDrawColor(225).line(L, y, R, y);
    }
  }

  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i).setTextColor(130);
    text(`Page ${i} of ${pages}`, R, 292, 8, false, "right");
  }
  doc.save(`expense-report-${new Date().toISOString().slice(0, 10)}.pdf`);
}
