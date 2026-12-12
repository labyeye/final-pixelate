// Run: npx tsx scripts/check-task-alerts.ts  (pure helpers only, no DB / network)
import assert from "node:assert";
import { fillVars, matchesConditions, dueKey, resolveRecipients, sanitizeAlerts, toHtml, LIBRARY } from "../src/lib/task-alerts";
import { sanitizeReferences } from "../src/lib/task-references";

assert.equal(fillVars("Hi {{a}} {{b}}", { a: "X" }), "Hi X -");
assert.ok(!toHtml("<script>https://x.io</script>", "Co").includes("<script>"));
assert.ok(matchesConditions([{ field: "priority", op: "is", value: "high" }], { priority: "high" }));
assert.ok(!matchesConditions([{ field: "status", op: "in", value: "done,issues" }], { status: "completed" }));
const due = "2026-12-10T10:00:00Z";
assert.equal(dueKey({ trigger: "due_soon", offsetMinutes: 60 } as any, due, new Date("2026-12-10T09:30:00Z")), `due_soon:${new Date(due).toISOString()}`);
assert.equal(dueKey({ trigger: "due_soon", offsetMinutes: 60 } as any, due, new Date("2026-12-10T08:00:00Z")), null);
assert.ok(dueKey({ trigger: "overdue", repeat: "daily" } as any, due, new Date("2026-12-11T10:00:00Z"))!.includes("2026-12-11"));
const r = resolveRecipients({ assignee: { email: "a@x.com", phone: "+91 98765 43210" } }, { assignee: true, custom: ["b@x.com", "9999988888"] });
assert.equal(r.emails.length, 2);
assert.equal(r.phones.length, 2);
const rules = sanitizeAlerts([{ id: "r1", trigger: "bogus", email: { enabled: true } }], [{ id: "r1", firedKeys: ["k"] } as any]);
assert.equal(rules[0].trigger, "manual");
assert.deepEqual(rules[0].firedKeys, ["k"]);
assert.equal(sanitizeReferences([{ kind: "link", url: "javascript:alert(1)" }, { kind: "link", url: "https://a.io" }, { kind: "note", text: "n" }]).length, 2);
assert.ok(LIBRARY.every((t) => t.email && t.whatsapp));
console.log("task alert checks passed");
