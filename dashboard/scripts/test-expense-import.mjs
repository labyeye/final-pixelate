// node --experimental-strip-types scripts/test-expense-import.mjs
import assert from "node:assert";
import { writeFileSync } from "node:fs";
import { parseRows, toDate, toNumber, expenseVoucherPdf } from "../src/lib/expense-import.ts";

assert.equal(toDate("05/04/2026"), "2026-04-05");
assert.equal(toDate("5-Apr-26"), "2026-04-05");
assert.equal(toDate("abc"), "");
assert.equal(toNumber("₹ 1,23,456.50"), 123456.5);

const register = parseRows(
  [["Date", "Description", "Vendor", "Amount", "Mode"], ["01/12/2026", "AWS hosting", "Amazon", "2,500", "UPI"], ["02/12/2026", "Office rent", "Owner", 15000, "Bank"], ["", "Total", "", 17500, ""]],
  "register.xlsx",
);
assert.deepEqual(register.map((r) => [r.date, r.amount, r.category, r.paymentMethod]), [
  ["2026-12-01", 2500, "software", "upi"],
  ["2026-12-02", 15000, "office", "bank_transfer"],
]);

const [bill] = parseRows(
  [["Sharma Computers"], ["Invoice No: SC-91"], ["Date", "03/12/2026"], [], ["Item", "Qty", "Rate", "Amount"], ["Laptop charger", 1, 1200, 1200], ["Wireless mouse", 2, 400, 800], ["Subtotal", "", "", 2000], ["GST 18%", "", "", 360], ["Grand Total", "", "", 2360]],
  "bill.xlsx",
);
assert.deepEqual([bill.vendor, bill.reference, bill.date, bill.amount, bill.category, bill.items.length], ["Sharma Computers", "SC-91", "2026-12-03", 2360, "equipment", 2]);
assert.deepEqual(parseRows([["hello"]], "x.xlsx"), []);

const pdf = await expenseVoucherPdf({ ...bill, vendor: "शर्मा ₹ " + "x".repeat(200) }, { category: "Equipment", payment: "Other" });
assert.ok(pdf.length > 800);
if (process.argv[2]) writeFileSync(process.argv[2], await expenseVoucherPdf(bill, { category: "Equipment & Hardware", payment: "UPI" }));
console.log("EXPENSE IMPORT OK");
