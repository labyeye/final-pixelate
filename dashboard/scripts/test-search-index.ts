// Checks SearchIndex against plain includes(). Run: npx tsx scripts/test-search-index.ts
import assert from "node:assert";
import { SearchIndex } from "../src/lib/dsa";

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const WORDS = ["Rahul", "Sharma", "raj", "Rajesh", "+91 98765 43210", "9876501234", "a@b.co", "INV/25-26/001", "पटना", "İstanbul", "Web  Design", "x", ""];
const row = () => Array.from({ length: 1 + Math.floor(Math.random() * 5) }, () => pick(WORDS)).join(pick([" ", "\n", " \u00a0"]));

let checks = 0;
for (let round = 0; round < 300; round++) {
  const rows = Array.from({ length: Math.floor(Math.random() * 40) }, (_, id) => ({ id, text: row() }));
  const index = new SearchIndex(rows, (r) => r.text);
  for (let i = 0; i < 60; i++) {
    const source = rows.length ? pick(rows).text : "abc";
    const at = Math.floor(Math.random() * (source.length + 1));
    const q = Math.random() < 0.1 ? pick(["zz", "98 76", "raj sharma", " ", ""]) : source.slice(at, at + 1 + Math.floor(Math.random() * 12));
    const want = rows.filter((r) => r.text.toLowerCase().includes(q.trim().toLowerCase()));
    assert.deepStrictEqual(index.search(q), want, JSON.stringify(q));
    checks++;
  }
}

const big = Array.from({ length: 20000 }, (_, i) => `Client ${i} person${i}@mail.com +9198${String(i * 7919).padStart(8, "0")} city${i % 300}`);
let t = performance.now();
const index = new SearchIndex(big, (s) => s);
const build = performance.now() - t;
const queries = Array.from({ length: 500 }, (_, i) => `person${i * 37}@`);
t = performance.now();
for (const q of queries) index.search(q);
const fast = (performance.now() - t) / queries.length;
t = performance.now();
for (const q of queries) big.filter((s) => s.toLowerCase().includes(q));
const slow = (performance.now() - t) / queries.length;
console.log(`search index ok: ${checks} checks. 20,000 rows: build ${build.toFixed(0)} ms once, search ${fast.toFixed(4)} ms, plain scan ${slow.toFixed(3)} ms`);
