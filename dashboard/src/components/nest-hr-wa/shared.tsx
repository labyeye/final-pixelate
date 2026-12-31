"use client";

import { useSearch } from "@/hooks/use-search";
import { TableRowsSkeleton, ListSkeleton } from "@/components/ui/skeletons";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { apiFetch } from "@/lib/api-fetch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Mail, RefreshCw, Send } from "lucide-react";
import { WhatsAppIcon } from "./wa-icon";
import { WA_PRODUCTS, type Filters, type Playbook, type WaProduct } from "./playbooks";
import { askConfirm } from "@/lib/action-flow";

const sel = "border-2 border-black h-9 px-2 text-sm bg-white";
const day = 86400000;
const fmt = (d?: string) => (d ? new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "");
const jpost = (body: object, quiet = false) => apiFetch("/api/nest-hr-wa", { quiet, method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

export function PageShell({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6">
      <div>
        <div className="flex items-center gap-3"><WhatsAppIcon className="w-7 h-7 sm:w-8 sm:h-8 shrink-0 text-[#25D366]" /><h1 className="text-2xl sm:text-4xl font-black tracking-tighter uppercase">{title}</h1></div>
        <p className="text-sm text-muted-foreground font-bold mt-1">{sub}</p>
      </div>
      {children}
    </div>
  );
}

const used = (a: any) => { const m = /(\d+)\s*\/\s*(\d+)/.exec(a.usage ?? ""); return m ? [Number(m[1]), Number(m[2])] : null; };
function matches(a: any, f: Filters) {
  if (f.status && a.status !== f.status) return false;
  if (f.plan && a.plan !== f.plan) return false;
  const left = a.validTill ? (new Date(a.validTill).getTime() - Date.now()) / day : null;
  if (f.expiringIn && !(left !== null && left >= 0 && left <= Number(f.expiringIn))) return false;
  if (f.expiredFor && !(left !== null && left < 0 && -left >= Number(f.expiredFor))) return false;
  const idle = a.lastLogin ? (Date.now() - new Date(a.lastLogin).getTime()) / day : Infinity;
  if (f.inactive && !(idle >= Number(f.inactive))) return false;
  if (f.neverLogin && a.lastLogin) return false;
  const age = a.createdAt ? (Date.now() - new Date(a.createdAt).getTime()) / day : null;
  if (f.joinedWithin && !(age !== null && age <= Number(f.joinedWithin))) return false;
  if (f.joinedBefore && !(age !== null && age > Number(f.joinedBefore))) return false;
  const u = used(a);
  if (f.usage === "empty" && !(u && u[0] === 0)) return false;
  if (f.usage === "high" && !(u && u[1] > 0 && u[0] / u[1] >= 0.8)) return false;
  return true;
}

// One composer for every page: `playbooks` = preset buttons, `single` = pick exactly one customer.
export function Compose({ product, playbooks = [], single = false, onSent }: { product: WaProduct; playbooks?: Playbook[]; single?: boolean; onSent?: () => void }) {
  const [accounts, setAccounts] = useState<any[]>([]);
  const [loaded, setLoaded] = useState(false); // first load finished
  const [templates, setTemplates] = useState<any[]>([]);
  const [loadErr, setLoadErr] = useState("");
  const [search, setSearch] = useState("");
  const [f, setF] = useState<Filters>({});
  const [pb, setPb] = useState<Playbook | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [kind, setKind] = useState<"template" | "text">("template");
  const [tplName, setTplName] = useState("");
  const [params, setParams] = useState<string[]>([]);
  const [text, setText] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("");
  const [channel, setChannel] = useState<"whatsapp" | "email" | "both">("whatsapp");
  const [subject, setSubject] = useState("");
  const [mailBody, setMailBody] = useState("");

  useEffect(() => {
    apiFetch(`/api/product-accounts/${product}`).then((r) => r.json()).then((j) => { setAccounts(j.accounts ?? []); if (j.error) setLoadErr(j.error); }).finally(() => setLoaded(true));
    apiFetch("/api/whatsapp-templates?status=APPROVED").then((r) => r.json()).then((j) => setTemplates(Array.isArray(j) ? j : []));
  }, [product]);

  const found = useSearch(accounts, (a) => `${a.name} ${a.email} ${a.phone}`, search);
  const filtered = useMemo(() => found.filter((a) => matches(a, f)), [found, f]);
  const tpl = templates.find((t) => t.name === tplName);
  const nVars = tpl ? new Set([...tpl.body.matchAll(/\{\{(\d+)\}\}/g)].map((m: any) => m[1])).size : 0;
  useEffect(() => setParams(Array(nVars).fill("")), [tplName, nVars]);

  const recipients = filtered.filter((a) => picked.has(a.id) && a.phone);
  const toggle = (id: string) => setPicked((s) => { if (single) return new Set([id]); const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const uniq = (k: string) => [...new Set(accounts.map((a) => a[k]).filter(Boolean))] as string[];
  const set = (k: keyof Filters, v: any) => { setPb(null); setF((o) => ({ ...o, [k]: v })); };
  const r0 = recipients[0];
  const preview = (t: string) => t.replace(/\{(\w+)\}/g, (_, k) => ({ name: r0?.name, company: r0?.name, plan: r0?.plan, validTill: fmt(r0?.validTill), status: r0?.status, email: r0?.email } as any)[k] ?? "");
  const wa = channel !== "email", em = channel !== "whatsapp";
  const mailTo = filtered.filter((a) => picked.has(a.id) && a.email);
  const waOk = !wa || (recipients.length > 0 && (kind === "text" ? text.trim() : tpl && params.every((p) => p.trim())));
  const emOk = !em || (mailTo.length > 0 && subject.trim() && mailBody.trim());
  const ready = (single || name.trim()) && picked.size > 0 && waOk && emOk;

  function usePlaybook(p: Playbook) { setPb(p); setF(p.filters); setPicked(new Set()); setName(p.title); setText(p.suggest); setSubject(p.title); setMailBody(p.suggest); }

  async function send() {
    if (wa && recipients.length > 1 && kind === "template" && (params as string[]).some((p) => p && !/\{\w+\}/.test(p))) {
      if (!(await askConfirm(`WARNING: a template field has fixed text with no {name}/{plan} placeholder. All ${recipients.length} customers will get the SAME text. Send anyway?`))) return;
    }
    if (!(await askConfirm(`Send${wa ? ` WhatsApp to ${recipients.length}` : ""}${wa && em ? " and" : ""}${em ? ` Email to ${mailTo.length}` : ""}?`))) return;
    setBusy(true); setResult("");
    try {
    const cname = single ? `Single: ${picked.size ? filtered.find((a) => picked.has(a.id))?.name : ""}` : name;
    const rec = (list: any[]) => list.map((a) => ({ name: a.name, phone: a.phone, email: a.email, plan: a.plan, status: a.status, validTill: fmt(a.validTill) }));
    const out: string[] = [];
    if (wa) {
      const res = await jpost({ product, action: "campaign", name: cname, kind, templateName: tpl?.name, templateBody: tpl?.body, language: tpl?.language || "en", params, text, recipients: rec(recipients) });
      const j = await res.json().catch(() => ({}));
      out.push(res.ok ? `WhatsApp: started for ${j.queued} customers. Sending continues in the background, watch Campaign History for sent / failed counts.` : `WhatsApp: ${j.error ?? "failed"}`);
    }
    if (em) {
      const res = await jpost({ product, action: "email", name: cname, subject, body: mailBody, recipients: rec(mailTo) });
      const j = await res.json().catch(() => ({}));
      out.push(res.ok ? `Email: sent ${j.sent}, failed ${j.failed}, skipped ${j.skipped}. ${(j.errors ?? []).join(" | ")}` : `Email: ${j.error ?? "failed"}`);
    }
    setResult(out.join("  ·  "));
    onSent?.();
    } catch (e: any) {
      setResult(`Could not reach the server (${e?.message ?? "network error"}). Check Campaign History before retrying so you do not send twice.`);
    } finally {
      setBusy(false);
    }
  }

  const num = (k: keyof Filters, ph: string) => <Input className="border-2 border-black w-full sm:w-44" type="number" min={0} placeholder={ph} value={(f[k] as string) ?? ""} onChange={(e) => set(k, e.target.value)} />;

  return (
    <div className="space-y-6">
      {playbooks.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {playbooks.map((p) => (
            <button key={p.id} onClick={() => usePlaybook(p)} className={`text-left border-2 border-black p-3 transition-all hover:translate-x-0.5 hover:shadow-[3px_3px_0_0_#000] ${pb?.id === p.id ? "bg-[#024BAB] text-white" : "bg-white"}`}>
              <p className="font-black text-sm">{p.title}</p>
              <p className={`text-xs font-semibold ${pb?.id === p.id ? "text-white/80" : "text-muted-foreground"}`}>{p.when}</p>
            </button>
          ))}
        </div>
      )}
      {loadErr && <p className="border-2 border-red-400 bg-red-50 p-3 text-sm font-bold text-red-700">{loadErr}</p>}

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="border-2 border-black p-4 space-y-3 min-w-0">
          <h2 className="font-black uppercase text-sm">1 · {single ? "Pick customer" : "Who to send"}</h2>
          <div className="flex flex-wrap gap-2">
            <Input className="border-2 border-black w-full sm:w-52" placeholder="Search name / phone" value={search} onChange={(e) => setSearch(e.target.value)} />
            {!single && (
              <>
                <select className={sel} value={f.status ?? ""} onChange={(e) => set("status", e.target.value)}><option value="">Any status</option>{uniq("status").map((s) => <option key={s}>{s}</option>)}</select>
                <select className={sel} value={f.plan ?? ""} onChange={(e) => set("plan", e.target.value)}><option value="">Any plan</option>{uniq("plan").map((s) => <option key={s}>{s}</option>)}</select>
                {num("expiringIn", "Ends within N days")}
                {num("expiredFor", "Expired ≥ N days ago")}
                {num("inactive", "No login ≥ N days")}
                {num("joinedWithin", "Joined within N days")}
                {num("joinedBefore", "Joined > N days ago")}
                <select className={sel} value={f.usage ?? ""} onChange={(e) => set("usage", e.target.value)}><option value="">Any usage</option><option value="empty">0 {WA_PRODUCTS[product].items}</option><option value="high">≥ 80% of limit</option></select>
                <label className="flex items-center gap-2 text-sm font-bold"><input type="checkbox" checked={!!f.neverLogin} onChange={(e) => set("neverLogin", e.target.checked)} /> Never logged in</label>
              </>
            )}
          </div>
          {!single && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
              <span>{filtered.length} match · {recipients.length} selected · {filtered.filter((a) => !a.phone).length} without phone</span>
              <span className="space-x-3">
                <button className="underline" onClick={() => setPicked(new Set(filtered.map((a) => a.id)))}>Select all</button>
                <button className="underline" onClick={() => setPicked(new Set())}>Clear</button>
                <button className="underline" onClick={() => { setF({}); setPb(null); }}>Reset filters</button>
              </span>
            </div>
          )}
          <div className="max-h-96 overflow-y-auto border border-black/20">
            {filtered.map((a) => (
              <label key={a.id} className="flex items-center gap-3 px-3 py-2 border-b border-black/10 text-sm cursor-pointer">
                <input type={single ? "radio" : "checkbox"} name="cust" checked={picked.has(a.id)} onChange={() => toggle(a.id)} />
                <span className="flex-1 min-w-0"><b>{a.name}</b><br /><span className="text-xs text-muted-foreground break-words">{a.phone || "no phone"} · {a.plan ?? "—"} · till {fmt(a.validTill) || "—"} · login {fmt(a.lastLogin) || "never"} · {a.usage}</span></span>
                <Badge className="font-bold">{(a.status ?? "").toUpperCase()}</Badge>
              </label>
            ))}
            {!loaded && <ListSkeleton count={5} />}
            {loaded && !filtered.length && <p className="p-6 text-center text-sm text-muted-foreground font-semibold">No customers match</p>}
          </div>
        </div>

        <div className="border-2 border-black p-4 space-y-3 min-w-0">
          <h2 className="font-black uppercase text-sm">2 · What to send</h2>
          {!single && <Input className="border-2 border-black" placeholder="Campaign name" value={name} onChange={(e) => setName(e.target.value)} />}
          <div className="flex flex-wrap gap-2">
            {([["whatsapp", "WhatsApp"], ["email", "Email"], ["both", "Both"]] as const).map(([v, l]) => (
              <button key={v} onClick={() => setChannel(v)} className={`border-2 border-black px-3 h-9 text-sm font-bold flex items-center gap-2 ${channel === v ? "bg-[#024BAB] text-white" : "bg-white"}`}>
                {v !== "email" && <WhatsAppIcon className="w-4 h-4" />}{v !== "whatsapp" && <Mail className="w-4 h-4" />}{l}
              </button>
            ))}
          </div>
          {em && (
            <div className="space-y-2 border-2 border-dashed border-black p-3">
              <p className="text-xs font-black uppercase">Email · {mailTo.length} with email</p>
              <Input className="border-2 border-black" placeholder="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} />
              <textarea className="border-2 border-black w-full p-2 text-sm h-32" placeholder="Hi {name}, ..." value={mailBody} onChange={(e) => setMailBody(e.target.value)} />
              <p className="text-xs text-muted-foreground">Sent from the company Gmail (about 500 per day limit).</p>
            </div>
          )}
          {wa && <>
          <div className="flex gap-4 text-sm font-bold">
            <label><input type="radio" checked={kind === "template"} onChange={() => setKind("template")} /> Approved template</label>
            <label><input type="radio" checked={kind === "text"} onChange={() => setKind("text")} /> Free text</label>
          </div>
          {pb && <p className="text-xs bg-blue-50 border border-blue-300 p-2 font-semibold">Suggested template wording: “{pb.suggest}” — create it in <Link className="underline" href="/dashboard/whatsapp-templates">Templates</Link> and get it approved by Meta.</p>}
          {kind === "template" ? (
            <>
              <select className={`${sel} w-full`} value={tplName} onChange={(e) => setTplName(e.target.value)}>
                <option value="">Choose template…</option>{templates.map((t) => <option key={t._id} value={t.name}>{t.name}</option>)}
              </select>
              {tpl && <p className="text-sm whitespace-pre-wrap bg-green-50 border border-green-300 p-3">{tpl.body.replace(/\{\{(\d+)\}\}/g, (_: string, n: string) => preview(params[Number(n) - 1] ?? "") || `{{${n}}}`)}</p>}
              {params.map((p, i) => {
                const opts: [string, string][] = [["{name}", "Company name"], ["{plan}", "Plan"], ["{validTill}", "Valid till date"], ["{status}", "Account status"], ["{email}", "Email"]];
                const set = (v: string) => setParams((ps) => ps.map((x, j) => (j === i ? v : x)));
                const custom = p !== "" && !opts.some(([v]) => v === p) || p === " ";
                return (
                  <div key={i} className="space-y-1">
                    <label className="text-xs font-bold">{`{{${i + 1}}} → what to send`}</label>
                    <select className="w-full border-2 border-black p-2 text-sm bg-white" value={custom ? "__c" : p} onChange={(e) => set(e.target.value === "__c" ? " " : e.target.value)}>
                      <option value="">Select…</option>
                      {opts.map(([v, l]) => <option key={v} value={v}>{l} (each customer's own)</option>)}
                      <option value="__c">Custom text (same for everyone)</option>
                    </select>
                    {custom && <Input className="border-2 border-black" placeholder="Type fixed text" value={p === " " ? "" : p} onChange={(e) => set(e.target.value || " ")} />}
                  </div>
                );
              })}
            </>
          ) : (
            <>
              <textarea className="border-2 border-black w-full p-2 text-sm h-32" placeholder="Hi {name}, ..." value={text} onChange={(e) => setText(e.target.value)} />
              <p className="text-xs font-bold text-amber-700">Free text only reaches customers who messaged you in the last 24 hours. Others need an approved template.</p>
              {text && <p className="text-sm whitespace-pre-wrap bg-green-50 border border-green-300 p-3">{preview(text)}</p>}
            </>
          )}
          </>}
          <p className="text-xs text-muted-foreground">Placeholders: {"{name} {plan} {validTill} {status} {email}"}. Customers who replied STOP are skipped on WhatsApp. Max 250 per campaign.</p>
          <Button disabled={!ready || busy} className="border-2 border-black font-bold w-full sm:w-auto" onClick={send}><Send className="w-4 h-4 mr-1" />{busy ? "Sending… keep this page open" : `Send (${picked.size})`}</Button>
          {result && <p className="text-sm font-bold break-words">{result}</p>}
        </div>
      </div>
    </div>
  );
}

export function Campaigns({ product }: { product: WaProduct }) {
  const [rows, setRows] = useState<any[]>([]);
  const [ready, setReady] = useState(false); // first load finished
  const load = useCallback(() => apiFetch(`/api/nest-hr-wa?product=${product}&view=campaigns`).then((r) => r.json()).then((j) => setRows(j.campaigns ?? [])).finally(() => setReady(true)), [product]);
  useEffect(() => { load(); }, [load]);
  return (
    <div className="space-y-3">
      <Button variant="outline" size="sm" className="border-2 border-black font-bold" onClick={load}><RefreshCw className="w-4 h-4 mr-1" />Refresh</Button>
      <div className="border-2 border-black overflow-x-auto">
        <table className="app-table w-full text-sm min-w-[720px]">
          <thead><tr className="text-left text-xs uppercase font-black border-b-2 border-black">{["Campaign", "Channel", "Date", "Message", "Sent", "Delivered", "Read", "Replied", "Failed", "Skipped"].map((h) => <th key={h} className="p-3">{h}</th>)}</tr></thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id} className="border-b border-black/10">
                <td className="p-3 font-bold">{c.name}</td><td className="p-3">{c.channel === "email" ? <Mail className="w-4 h-4" /> : <WhatsAppIcon className="w-4 h-4 text-[#25D366]" />}</td><td className="p-3">{fmt(c.createdAt)}</td>
                <td className="p-3 max-w-xs truncate">{c.template ?? c.text}</td>
                <td className="p-3">{c.total}</td><td className="p-3">{c.delivered}</td><td className="p-3">{c.read}</td><td className="p-3 font-bold">{c.replied}</td><td className="p-3">{c.failed}</td><td className="p-3">{c.skipped}</td>
              </tr>
            ))}
            {!ready && <TableRowsSkeleton cols={10} />}
            {ready && !rows.length && <tr><td colSpan={10} className="p-8 text-center text-muted-foreground font-semibold">No campaigns yet</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function Inbox({ product }: { product: WaProduct }) {
  const [convos, setConvos] = useState<any[]>([]);
  const [ready, setReady] = useState(false); // first load finished
  const [active, setActive] = useState<any>(null);
  const [thread, setThread] = useState<{ messages: any[]; windowOpen: boolean }>({ messages: [], windowOpen: false });
  const [reply, setReply] = useState("");
  const [err, setErr] = useState("");
  const end = useRef<HTMLDivElement>(null);

  const loadConvos = useCallback(() => apiFetch(`/api/nest-hr-wa?product=${product}&view=inbox`).then((r) => r.json()).then((j) => setConvos(j.conversations ?? [])).finally(() => setReady(true)), [product]);
  const loadThread = useCallback(async (phone: string) => {
    const j = await apiFetch(`/api/nest-hr-wa?product=${product}&view=thread&phone=${phone}`).then((r) => r.json());
    setThread({ messages: j.messages ?? [], windowOpen: !!j.windowOpen });
  }, [product]);
  useEffect(() => { loadConvos(); const t = setInterval(() => { loadConvos(); if (active) loadThread(active.phone); }, 15000); return () => clearInterval(t); }, [loadConvos, loadThread, active]);
  useEffect(() => { end.current?.scrollIntoView(); }, [thread]);

  async function open(c: any) {
    setActive(c); setErr(""); await loadThread(c.phone);
    if (c.unread) { await jpost({ product, action: "seen", phone: c.phone }, true); loadConvos(); }
  }
  async function send() {
    const res = await jpost({ product, action: "reply", phone: active.phone, name: active.name, text: reply }, true);
    const j = await res.json().catch(() => ({}));
    if (!res.ok) return setErr(j.error ?? "Failed");
    setReply(""); setErr(""); loadThread(active.phone);
  }

  return (
    <div className="grid md:grid-cols-[320px_1fr] border-2 border-black h-[75vh]">
      <div className={`border-r-2 border-black overflow-y-auto ${active ? "hidden md:block" : ""}`}>
        {convos.map((c) => (
          <button key={c.phone} onClick={() => open(c)} className={`w-full text-left p-3 border-b border-black/10 ${active?.phone === c.phone ? "bg-green-50" : ""}`}>
            <div className="flex justify-between gap-2"><b className="text-sm truncate">{c.name}</b>{c.unread > 0 && <Badge className="bg-green-600 text-white">{c.unread}</Badge>}</div>
            <div className="text-xs text-muted-foreground truncate">{c.lastType === "sent" ? "You: " : ""}{c.lastMessage}</div>
            <div className="text-[10px] text-muted-foreground">{c.accountStatus ?? ""} {c.plan ? `· ${c.plan}` : ""}</div>
          </button>
        ))}
        {!ready && <ListSkeleton count={7} />}
        {ready && !convos.length && <p className="p-6 text-sm text-muted-foreground font-semibold">No conversations yet</p>}
      </div>
      <div className={`flex-col min-h-0 ${active ? "flex" : "hidden md:flex"}`}>
        {!active ? <p className="m-auto text-muted-foreground font-semibold">Select a conversation</p> : (
          <>
            <div className="p-3 border-b-2 border-black font-black flex items-center gap-2"><button className="md:hidden" onClick={() => setActive(null)} aria-label="Back"><ArrowLeft className="w-5 h-5" /></button>{active.name} <span className="text-xs font-normal">+{active.phone}</span></div>
            <div className="flex-1 overflow-y-auto p-3 space-y-2 bg-[#efeae2]">
              {thread.messages.map((m) => (
                <div key={m._id} className={`max-w-[85%] sm:max-w-[75%] p-2 text-sm shadow-sm break-words ${m.messageType === "sent" ? "ml-auto bg-[#d9fdd3]" : "bg-white"}`}>
                  {m.message}<div className="text-[10px] text-muted-foreground text-right">{new Date(m.timestamp).toLocaleString("en-IN")} {m.messageType === "sent" ? `· ${m.status}` : ""}</div>
                </div>
              ))}
              <div ref={end} />
            </div>
            {!thread.windowOpen && <p className="px-3 py-1 text-xs font-bold text-amber-700 bg-amber-50">24-hour window closed — free replies fail until the customer messages again.</p>}
            {err && <p className="px-3 py-1 text-xs font-bold text-red-700">{err}</p>}
            <div className="p-2 flex gap-2 border-t-2 border-black">
              <Input className="border-2 border-black" placeholder="Type a reply" value={reply} onChange={(e) => setReply(e.target.value)} onKeyDown={(e) => e.key === "Enter" && reply.trim() && send()} />
              <Button disabled={!reply.trim()} className="border-2 border-black" onClick={send}><Send className="w-4 h-4" /></Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
