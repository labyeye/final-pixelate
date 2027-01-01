"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AlertTriangle, Check, Database, FileText, FolderDown, HelpCircle, Pencil, Plus, Save, Send, Trash2, UserRound, X, type LucideIcon } from "lucide-react";
import { ActionCancelled, type ActionKind, actionView, answer, closeResult, mountActionModal, noteClick } from "@/lib/action-flow";
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const CLICKABLE = "button, a, [role=menuitem], [role=option], [role=switch], [role=checkbox], [role=tab], input[type=submit]";
/** From, what flies, to: the same picture as the WhatsApp send modal. */
const SCENES: Record<ActionKind, [LucideIcon, LucideIcon, LucideIcon]> = {
  create: [FileText, Plus, Database],
  update: [FileText, Pencil, Database],
  save: [FileText, Save, Database],
  send: [FileText, Send, UserRound],
  delete: [Database, FileText, Trash2],
  download: [Database, FileText, FolderDown],
  other: [FileText, FileText, Database],
};
const clean = (s?: string | null) => (s ?? "").replace(/\s+/g, " ").trim();

/** Remembers what was clicked, so the question can use the button's own words and say which row it is about. */
function onGesture(e: Event) {
  const el = e.target as HTMLElement | null;
  if (!e.isTrusted || !el?.closest || el.closest("[data-action-modal]")) return;
  if (e.type === "keydown" && (e as KeyboardEvent).key !== "Enter") return;

  // a dropdown option acts when the pointer is released, before any click
  if (e.type === "pointerup" && !el.closest("[role=option]")) return;

  let label = "";
  if (e.type === "change") {
    if (!(el instanceof HTMLSelectElement)) return;
    label = `Change to "${clean(el.selectedOptions[0]?.text)}"`;
  } else if (e.type !== "drop") {
    const button = el.closest<HTMLElement>(CLICKABLE) ?? (e.type === "keydown" ? el.closest("form")?.querySelector<HTMLElement>("[type=submit]") : null);
    const words = clean(button?.getAttribute("aria-label") || button?.innerText || button?.title);
    const short = words.length > 60 ? `${words.slice(0, 57)}…` : words;
    label = short && button?.matches("[role=option]") ? `Change to "${short}"` : short;
  }
  const cells = [...(el.closest("tr")?.cells ?? [])].map((c) => c.innerText.split("\n").map(clean).find((t) => t.length > 1 && /[a-z0-9]/i.test(t)) ?? "").filter(Boolean);
  noteClick(label, cells.slice(0, 2).join(" · ").slice(0, 120), !!el.closest("[role=alertdialog]"));
}

const swallowCancel = (e: PromiseRejectionEvent) => { if (e.reason instanceof ActionCancelled) e.preventDefault(); };

function Progress({ kind, full }: { kind: ActionKind; full?: boolean }) {
  const [From, Flying, To] = SCENES[kind];
  const danger = kind === "delete";
  return (
    <div className="w-full space-y-5" aria-hidden>
      <div className="relative mx-auto h-28 w-full max-w-sm overflow-hidden">
        <From className="absolute left-3 top-9 h-10 w-10 text-[#024BAB]" />
        <To className={cn("absolute right-3 top-9 h-10 w-10", danger ? "text-red-600" : "text-green-600")} />
        <Flying className={cn("absolute left-1/2 top-10 h-8 w-8 text-[#FA731C]", kind === "send" ? "send-plane" : "action-fly")} />
      </div>
      <div className="h-5 w-full overflow-hidden border-2 border-black bg-white">
        <div className={cn("h-full", full ? "w-full" : "action-fill")}>
          <div className={cn("send-bar h-full", danger ? "bg-red-600" : "bg-[#25D366]")} />
        </div>
      </div>
    </div>
  );
}

/** Confirm, progress and result for every action. Placed once, in the dashboard layout. */
export function ActionModal() {
  const view = useSyncExternalStore(actionView.subscribe, actionView.get, actionView.server);
  const [text, setText] = useState("");
  const main = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const unmount = mountActionModal();
    const events = ["click", "pointerup", "keydown", "change", "drop"];
    events.forEach((n) => document.addEventListener(n, onGesture, true));
    window.addEventListener("unhandledrejection", swallowCancel);
    return () => {
      unmount();
      events.forEach((n) => document.removeEventListener(n, onGesture, true));
      window.removeEventListener("unhandledrejection", swallowCancel);
    };
  }, []);
  useEffect(() => {
    setText("");
    main.current?.focus();
  }, [view]);

  const input = view.phase === "confirm" ? view.input : undefined;
  const blocked = !!input && ((input.required && !text.trim()) || (input.mustEqual !== undefined && text.trim() !== input.mustEqual.trim()));
  const dismiss = () => (view.phase === "confirm" ? answer(null) : view.phase === "result" ? closeResult() : undefined);

  const [Icon, tone] =
    view.phase === "result" ? (view.ok ? [Check, "bg-green-600"] : [X, "bg-red-600"])
    : view.phase === "confirm" && view.danger ? [AlertTriangle, "bg-red-600"]
    : [HelpCircle, "bg-[#FA731C]"];

  return (
    <AlertDialog open={view.phase !== "idle"} onOpenChange={(open) => !open && dismiss()}>
      {view.phase !== "idle" && (
        <AlertDialogContent data-action-modal={view.phase} className="z-[70] max-w-[calc(100vw-2rem)] justify-items-center border-black text-center shadow-[6px_6px_0_0_#000] sm:max-w-sm">
          {view.phase === "working" ? <Progress kind={view.kind} full={view.full} /> : (
            <div key={view.phase} className={cn("flex items-center justify-center rounded-full border-2 border-black text-white", view.phase === "result" ? "nb-badge h-20 w-20" : "h-14 w-14", tone)}>
              <Icon className={view.phase === "result" ? "h-11 w-11" : "h-7 w-7"} strokeWidth={view.phase === "result" ? 3 : 2} />
            </div>
          )}
          <div className="min-w-0 max-w-full space-y-1">
            <AlertDialogTitle className="whitespace-pre-line break-words">{view.title}</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="max-h-60 overflow-y-auto whitespace-pre-line break-words">{view.phase === "working" ? "Please wait." : view.body}</div>
            </AlertDialogDescription>
          </div>
          {view.phase === "confirm" && (
            <form className="w-full space-y-4" onSubmit={(e) => { e.preventDefault(); e.stopPropagation(); if (!blocked) answer(text); }}>
              {input && (
                <label className="block space-y-1 text-left text-sm font-medium">
                  {input.label}
                  <Input autoFocus value={text} onChange={(e) => setText(e.target.value)} />
                </label>
              )}
              <div className="grid grid-cols-2 gap-3">
                <Button type="button" variant="outline" onClick={() => answer(null)}>Cancel</Button>
                <Button ref={input ? undefined : main} type="submit" disabled={blocked} variant={view.danger ? "destructive" : "default"}>{view.yes}</Button>
              </div>
            </form>
          )}
          {view.phase === "result" && <Button ref={main} className="w-full" onClick={closeResult}>OK</Button>}
        </AlertDialogContent>
      )}
    </AlertDialog>
  );
}
