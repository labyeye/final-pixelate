"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, ArrowLeft, Download, Eye, FileImage, Loader2, RefreshCw, Save, Sparkles, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RowAction } from "@/components/ui/row-action";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CardGridSkeleton } from "@/components/ui/skeletons";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { askConfirm, trackDownload, wasCancelled } from "@/lib/action-flow";
import { apiFetch } from "@/lib/api-fetch";
import { LANGUAGES, MAX, MAX_LOGO_BYTES, type GuideContent, type GuideInput } from "@/lib/brand-guide-gen/config";

type Guide = {
  id: string; userName: string; input: GuideInput; content: GuideContent | null; notes: string[]; status: "generating" | "ready" | "failed"; error: string;
  vector: boolean; hasIcon: boolean; tokens: { input: number; output: number }; createdAt: string; updatedAt: string;
};
const API = "/api/brand-guide-gen";
const BOX = "border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]";
const errorOf = async (res: Response) => (await res.json().catch(() => null))?.error || `Request failed (${res.status})`;
const HEX = /^#[0-9a-f]{6}$/i;

const saveFile = (url: string) => trackDownload(async () => {
  const res = await apiFetch(url);
  if (!res.ok) throw new Error(await errorOf(res));
  const href = URL.createObjectURL(await res.blob());
  const a = Object.assign(document.createElement("a"), { href, download: res.headers.get("X-Filename") || "brand-guide.pdf" });
  a.click();
  setTimeout(() => URL.revokeObjectURL(href), 30_000);
});

export default function BrandGuideGeneratorPage() {
  const { toast } = useToast();
  const [guides, setGuides] = useState<Guide[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [left, setLeft] = useState<{ used: number; limit: number } | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await apiFetch(API);
      if (!res.ok) throw new Error(await errorOf(res));
      const data = await res.json();
      setGuides(data.guides);
      setLeft({ used: data.used, limit: data.limit });
      setLoadError("");
    } catch (e) { setLoadError((e as Error).message); }
  }, []);
  useEffect(() => { load(); }, [load]);

  // while a guide is being made, ask how far it is
  const working = !!guides?.some((g) => g.status === "generating");
  useEffect(() => {
    if (!working) return;
    const timer = setInterval(load, 3000);
    return () => clearInterval(timer);
  }, [working, load]);

  const put = (g: Guide) => setGuides((all) => (all?.some((x) => x.id === g.id) ? all.map((x) => (x.id === g.id ? g : x)) : [g, ...(all ?? [])]));
  const regenerate = async (g: Guide) => {
    if (g.content && !(await askConfirm({ title: "Write this guide again?", body: "Your edits to the text and colours will be replaced. This uses one of today's guides.", yes: "Yes, regenerate" }))) return;
    const res = await apiFetch(`${API}/${g.id}/regenerate`, { method: "POST", quiet: true }).catch(() => null);
    if (!res?.ok) return void toast({ title: "Could not start", description: res ? await errorOf(res) : "Could not reach the server.", variant: "destructive" });
    put(await res.json());
    load();
  };
  const remove = async (g: Guide) => {
    const res = await apiFetch(`${API}/${g.id}`, { method: "DELETE" });
    if (res.ok) { setGuides((all) => all?.filter((x) => x.id !== g.id) ?? null); setOpenId(null); }
  };

  const open = guides?.find((g) => g.id === openId);
  const none = !!left && left.used >= left.limit;
  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {open
            ? <RowAction icon={ArrowLeft} label="Back to all guides" onClick={() => setOpenId(null)} />
            : <RowAction icon={ArrowLeft} label="Back to Brand Guides" href="/brand-guide" />}
          <div>
            <h1 className="text-2xl font-black tracking-tight">{open ? open.input.company : "Brand Guide Generator"}</h1>
            <p className="text-sm font-medium text-muted-foreground">{open ? `${open.input.language} guide, 13 pages` : "Fill in the form and get a 13-page brand guide"}</p>
          </div>
        </div>
        {left && <span className="rounded border-2 border-black bg-white px-3 py-1 text-sm font-bold">{Math.max(0, left.limit - left.used)} of {left.limit} left today</span>}
      </div>

      {open ? (
        <GuideView key={`${open.id}-${open.status}`} guide={open} none={none} onSaved={put} onRegenerate={() => regenerate(open)} />
      ) : (
        <>
          <GuideForm none={none} onStarted={(g) => { put(g); setOpenId(g.id); load(); }} />
          <section className="space-y-3">
            <h2 className="text-lg font-black">Saved guides</h2>
            {loadError ? <Problem text={loadError} onRetry={load} /> : !guides ? <CardGridSkeleton /> : !guides.length ? (
              <p className="rounded-lg border-2 border-dashed border-black/30 p-8 text-center text-sm font-medium text-muted-foreground">No guides yet. Your first one will show here.</p>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {guides.map((g) => (
                  <Card key={g.id} className={BOX}>
                    <CardContent className="space-y-3 p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate font-black">{g.input.company}</p>
                          <p className="truncate text-xs font-medium text-muted-foreground">{new Date(g.createdAt).toLocaleDateString("en-IN", { dateStyle: "medium" })}, {g.input.language}{g.userName && `, ${g.userName}`}</p>
                        </div>
                        <Status guide={g} />
                      </div>
                      <div className="flex h-5 gap-1">{g.content?.colours.map((c) => <span key={c.role} title={`${c.name} ${c.hex}`} className="h-5 w-5 rounded border border-black" style={{ background: c.hex }} />)}</div>
                      <div className="flex gap-2 border-t border-black/10 pt-3">
                        <RowAction icon={Eye} label="Open" onClick={() => setOpenId(g.id)} />
                        {g.content && <RowAction icon={Download} label="Download PDF" onClick={() => saveFile(`${API}/${g.id}/pdf`)} />}
                        {g.status === "failed" && <RowAction icon={RefreshCw} label="Try again" disabled={none} onClick={() => regenerate(g)} />}
                        <RowAction icon={Trash2} label="Delete guide" tone="danger" className="ml-auto" disabled={g.status === "generating"} onClick={() => remove(g)} />
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

function Status({ guide }: { guide: Guide }) {
  const [text, tone] = { generating: ["Writing…", "bg-blue-100 text-blue-800"], ready: ["Ready", "bg-green-100 text-green-800"], failed: ["Failed", "bg-red-100 text-red-800"] }[guide.status];
  return <span className={`shrink-0 rounded border-2 border-black px-2 py-0.5 text-xs font-bold ${tone}`}>{text}</span>;
}

function Problem({ text, onRetry, disabled }: { text: string; onRetry: () => void; disabled?: boolean }) {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 rounded-lg border-2 border-red-600 bg-red-50 p-4 text-sm font-medium text-red-800">
      <AlertTriangle className="h-5 w-5 shrink-0" /><span className="min-w-0 flex-1">{text}</span>
      <Button type="button" size="sm" variant="outline" className="border-2 border-black bg-white font-bold text-black" disabled={disabled} onClick={onRetry}><RefreshCw className="mr-2 h-4 w-4" />Try again</Button>
    </div>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return <Label className="block min-w-0 space-y-1.5"><span className="block font-bold">{label}</span>{children}{hint && <span className="block text-xs font-normal text-muted-foreground">{hint}</span>}</Label>;
}

function LogoInput({ name, label, hint, required, onError }: { name: string; label: string; hint: string; required?: boolean; onError: (text: string) => void }) {
  const [url, setUrl] = useState("");
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  return (
    <Field label={label} hint={hint}>
      <span className="flex cursor-pointer items-center gap-3 rounded-lg border-2 border-dashed border-black/50 bg-white p-3 focus-within:ring-2 focus-within:ring-ring">
        <span className="flex h-14 w-24 shrink-0 items-center justify-center overflow-hidden rounded bg-muted">{url ? <img src={url} alt="" className="max-h-12 max-w-[88px] object-contain" /> : <Upload className="h-5 w-5 text-muted-foreground" />}</span>
        <input type="file" name={name} accept=".svg,.png,image/svg+xml,image/png" required={required} className="w-0 min-w-0 flex-1 text-sm font-normal"
          onChange={(e) => {
            const file = e.target.files?.[0];
            const problem = !file ? "" : file.size > MAX_LOGO_BYTES ? "The logo is larger than 5 MB." : !/\.(svg|png)$/i.test(file.name) ? "Please choose an SVG or PNG file." : "";
            onError(problem);
            if (problem) e.target.value = "";
            setUrl(file && !problem ? URL.createObjectURL(file) : "");
          }} />
      </span>
    </Field>
  );
}

function GuideForm({ none, onStarted }: { none: boolean; onStarted: (g: Guide) => void }) {
  const [language, setLanguage] = useState<string>("English");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const body = new FormData(e.currentTarget);
    body.set("language", language);
    setBusy(true);
    setError("");
    try {
      const res = await apiFetch(API, { method: "POST", body, quiet: true });
      if (!res.ok) throw new Error(await errorOf(res));
      onStarted(await res.json());
    } catch (err) {
      setError(err instanceof TypeError ? "Could not reach the server. Check your internet and try again." : (err as Error).message);
      setBusy(false);
    }
  };
  return (
    <Card className={BOX}>
      <CardHeader><CardTitle className="text-lg font-black">New guide</CardTitle></CardHeader>
      <CardContent>
        <form onSubmit={submit} className="space-y-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field label="Company name"><Input name="company" required maxLength={60} /></Field>
            <Field label="Country"><Input name="country" required maxLength={60} defaultValue="India" /></Field>
            <Field label="What the company does"><Textarea name="does" required maxLength={600} rows={3} /></Field>
            <Field label="Target customers"><Textarea name="customers" required maxLength={300} rows={3} /></Field>
            <LogoInput name="logo" label="Logo" required onError={setError} hint="SVG is best, with a clear background. PNG also works, but without one-colour logos. Up to 5 MB." />
            <LogoInput name="icon" label="Icon only (optional)" onError={setError} hint="The symbol without the name. Used for the profile picture and the back of the card." />
            <Field label="Preferred colours (optional)"><Input name="colours" maxLength={150} placeholder="Navy and green, or #2C485C" /></Field>
            <Field label="Style words (optional)"><Input name="style" maxLength={150} placeholder="Calm, professional" /></Field>
            <div className="space-y-1.5"><Label htmlFor="guide-language" className="font-bold">Guide language</Label>
              <Select value={language} onValueChange={setLanguage}><SelectTrigger id="guide-language"><SelectValue /></SelectTrigger><SelectContent>{LANGUAGES.map((l) => <SelectItem key={l} value={l}>{l}</SelectItem>)}</SelectContent></Select>
            </div>
          </div>
          <details className="rounded-lg border-2 border-black/20 p-4">
            <summary className="cursor-pointer font-bold">Contact details for the visiting card (optional)</summary>
            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
              <Field label="Name"><Input name="person" maxLength={45} /></Field><Field label="Job title"><Input name="jobTitle" maxLength={45} /></Field>
              <Field label="Phone"><Input name="phone" maxLength={45} /></Field><Field label="Email"><Input name="email" type="email" maxLength={45} /></Field>
              <Field label="Address"><Input name="address" maxLength={90} /></Field>
            </div>
          </details>
          {error && <p role="alert" className="text-sm font-bold text-red-700">{error}</p>}
          {none && <p className="text-sm font-bold">You have used all of today's guides. Please come back tomorrow.</p>}
          <Button type="submit" disabled={busy || none} className={`${BOX} font-bold`}>{busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}{busy ? "Starting…" : "Generate guide"}</Button>
        </form>
      </CardContent>
    </Card>
  );
}

function GuideView({ guide, none, onSaved, onRegenerate }: { guide: Guide; none: boolean; onSaved: (g: Guide) => void; onRegenerate: () => void }) {
  const [draft, setDraft] = useState(guide.content);
  const [html, setHtml] = useState("");
  const [previewError, setPreviewError] = useState("");
  const [saving, setSaving] = useState(false);
  const working = guide.status === "generating";
  const changed = JSON.stringify(draft) !== JSON.stringify(guide.content);

  const preview = useCallback(async () => {
    setPreviewError("");
    try {
      const res = await apiFetch(`${API}/${guide.id}/html`);
      if (!res.ok) throw new Error(await errorOf(res));
      setHtml(await res.text());
    } catch (e) { setPreviewError((e as Error).message); }
  }, [guide.id]);
  const has = !!guide.content;
  useEffect(() => { if (has && !working) preview(); }, [has, working, guide.updatedAt, preview]);

  if (working) return (
    <div role="status" className={`flex flex-col items-center gap-3 rounded-lg bg-white p-12 text-center ${BOX}`}>
      <Loader2 className="h-10 w-10 animate-spin text-primary" />
      <p className="text-lg font-black">Writing the brand guide…</p>
      <p className="text-sm text-muted-foreground">This can take a minute or two. You can leave this page; the guide is saved by itself.</p>
    </div>
  );
  if (!draft) return <Problem text={guide.error || "This guide was not made."} onRetry={onRegenerate} disabled={none} />;

  const total = draft.colours.reduce((a, c) => a + (c.percent || 0), 0);
  const colourProblem = draft.colours.some((c) => !HEX.test(c.hex)) ? "Every colour needs a hex code such as #2C485C." : total !== 100 ? `The percentages must add up to 100. Now: ${total}.` : "";
  const save = async () => {
    setSaving(true);
    try {
      const res = await apiFetch(`${API}/${guide.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ content: draft }) });
      if (wasCancelled(res) || !res.ok) return; // the action modal shows the reason
      const saved: Guide = await res.json();
      setDraft(saved.content);
      onSaved(saved);
    } catch { /* the action modal shows it */ } finally { setSaving(false); }
  };
  const set = (patch: Partial<GuideContent>) => setDraft({ ...draft, ...patch });
  const lines = (key: "logo_dos" | "logo_donts" | "sample_headlines" | "stationery_notes" | "signage_notes", label: string, max: number) => (
    <fieldset className="space-y-2"><legend className="mb-1.5 text-sm font-bold">{label}</legend>
      {draft[key].map((v, i) => <Input key={i} aria-label={`${label} ${i + 1}`} value={v} maxLength={max} onChange={(e) => set({ [key]: draft[key].map((x, j) => (j === i ? e.target.value : x)) })} />)}
    </fieldset>
  );
  const colour = (i: number, patch: Partial<GuideContent["colours"][number]>) => set({ colours: draft.colours.map((c, j) => (j === i ? { ...c, ...patch } : c)) });
  const files: [string, string, string][] = [["main", "png", "Main PNG"], ...(guide.vector ? ([["main", "svg", "Main SVG"], ["light", "png", "Light PNG"], ["light", "svg", "Light SVG"], ["white", "png", "White PNG"], ["white", "svg", "White SVG"], ["black", "svg", "Black SVG"]] as [string, string, string][]) : []), ...(guide.hasIcon ? ([["icon", "png", "Icon PNG"]] as [string, string, string][]) : [])];

  return (
    <div className="space-y-4">
      {guide.status === "failed" && <Problem text={`${guide.error} The earlier version is shown below.`} onRetry={onRegenerate} disabled={none} />}
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={() => saveFile(`${API}/${guide.id}/pdf`)} disabled={changed} className={`${BOX} font-bold`}><Download className="mr-2 h-4 w-4" />Download PDF</Button>
        <Button onClick={save} disabled={!changed || saving || !!colourProblem} variant="outline" className={`${BOX} font-bold`}><Save className="mr-2 h-4 w-4" />Save changes</Button>
        <Button onClick={onRegenerate} disabled={none || saving} variant="outline" className={`${BOX} font-bold`}><RefreshCw className="mr-2 h-4 w-4" />Regenerate</Button>
        {changed && <span className="text-sm font-medium text-muted-foreground">Save your changes to update the preview and the PDF.</span>}
      </div>
      {guide.notes.length > 0 && <ul className="list-disc space-y-1 rounded-lg border-2 border-amber-500 bg-amber-50 py-3 pl-8 pr-4 text-sm font-medium text-amber-950">{guide.notes.map((n) => <li key={n}>{n}</li>)}</ul>}

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
        {previewError ? <Problem text={previewError} onRetry={preview} /> : <Preview html={html} />}
        <div className="space-y-5 rounded-lg border-2 border-black bg-white p-4 xl:max-h-[78vh] xl:overflow-y-auto">
          <fieldset className="space-y-3">
            <legend className="mb-1.5 text-sm font-bold">Colours</legend>
            {draft.colours.map((c, i) => (
              <div key={c.role} className="space-y-1.5">
                <div className="grid grid-cols-[36px_minmax(0,1fr)_92px_60px] gap-2">
                  <input type="color" aria-label={`${c.name} colour`} value={HEX.test(c.hex) ? c.hex : "#000000"} onChange={(e) => colour(i, { hex: e.target.value.toUpperCase() })} className="h-10 w-9 cursor-pointer rounded border-2 border-black bg-white p-0.5" />
                  <Input aria-label="Colour name" value={c.name} maxLength={MAX.colourName} onChange={(e) => colour(i, { name: e.target.value })} className="px-2" />
                  <Input aria-label={`${c.name} hex code`} value={c.hex} maxLength={7} onChange={(e) => colour(i, { hex: e.target.value })} className="px-2" />
                  <Input aria-label={`${c.name} percent`} type="number" min={1} max={95} value={c.percent || ""} onChange={(e) => colour(i, { percent: Math.trunc(Number(e.target.value)) })} className="px-2" />
                </div>
                <Input aria-label={`Use ${c.name} for`} value={c.use_for} maxLength={MAX.use_for} onChange={(e) => colour(i, { use_for: e.target.value })} />
              </div>
            ))}
            {colourProblem && <p role="alert" className="text-sm font-bold text-red-700">{colourProblem}</p>}
          </fieldset>
          <Field label="Brand idea (cover)"><Textarea rows={3} value={draft.brand_idea} maxLength={MAX.brand_idea} onChange={(e) => set({ brand_idea: e.target.value })} /></Field>
          <fieldset className="space-y-2"><legend className="mb-1.5 text-sm font-bold">Meaning of the logo</legend>
            {draft.logo_meaning.map((m, i) => { const edit = (p: Partial<typeof m>) => set({ logo_meaning: draft.logo_meaning.map((x, j) => (j === i ? { ...x, ...p } : x)) }); return (
              <div key={i} className="space-y-1.5"><Input aria-label={`Part ${i + 1} title`} value={m.title} maxLength={MAX.title} onChange={(e) => edit({ title: e.target.value })} /><Textarea aria-label={`Part ${i + 1} text`} rows={2} value={m.text} maxLength={MAX.meaning} onChange={(e) => edit({ text: e.target.value })} /></div>); })}
          </fieldset>
          <div className="grid grid-cols-3 gap-2">{(["heading", "body", "fallback"] as const).map((k) => <Field key={k} label={{ heading: "Heading font", body: "Body font", fallback: "Backup font" }[k]}><Input value={draft.fonts[k]} maxLength={40} onChange={(e) => set({ fonts: { ...draft.fonts, [k]: e.target.value } })} className="px-2" /></Field>)}</div>
          <Field label="Tone of voice"><Textarea rows={3} value={draft.tone_of_voice} maxLength={MAX.tone} onChange={(e) => set({ tone_of_voice: e.target.value })} /></Field>
          {lines("sample_headlines", "Sample headlines", MAX.headline)}
          {lines("logo_dos", "Always", MAX.rule)}
          {lines("logo_donts", "Also avoid", MAX.rule)}
          {lines("stationery_notes", "Card and letterhead", MAX.note)}
          {lines("signage_notes", "Vehicle and board", MAX.note)}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-lg border-2 border-black bg-white p-4">
        <span className="mr-2 flex items-center gap-2 text-sm font-bold"><FileImage className="h-4 w-4" />Logo files</span>
        {files.map(([file, format, label]) => <Button key={label} size="sm" variant="outline" className="border-2 border-black font-bold" onClick={() => saveFile(`${API}/${guide.id}/logo?file=${file}&format=${format}`)}>{label}</Button>)}
        {!guide.vector && <span className="text-sm text-muted-foreground">For black, white and light logos, make a guide from an SVG with a clear background.</span>}
      </div>
      <p className="text-xs text-muted-foreground">Claude tokens used: {guide.tokens.input.toLocaleString("en-IN")} in, {guide.tokens.output.toLocaleString("en-IN")} out</p>
    </div>
  );
}

/** The real pages, made smaller to fit. No scripts can run in here. */
function Preview({ html }: { html: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const watch = new ResizeObserver(() => setWidth(el.clientWidth));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  const scale = width / 1456;
  return (
    <div className="max-h-[78vh] overflow-y-auto rounded-lg border-2 border-black bg-muted">
      <div ref={ref} className="relative overflow-hidden" style={{ height: 819 * 13 * scale || 400 }}>
        {html ? <iframe title="Brand guide preview" sandbox="" srcDoc={html} className="absolute left-0 top-0 origin-top-left border-0" style={{ width: 1456, height: 819 * 13, transform: `scale(${scale})` }} />
          : <div className="flex h-full items-center justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div>}
      </div>
    </div>
  );
}
