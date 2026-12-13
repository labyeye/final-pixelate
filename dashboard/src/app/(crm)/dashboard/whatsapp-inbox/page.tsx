"use client";

import { Fragment } from "react";
import { ClientAvatar } from "@/components/ui/client-avatar";
import { Textarea } from "@/components/ui/textarea";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { apiFetch } from "@/lib/api-fetch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft,
  Check,
  CheckCheck,
  FileText,
  RefreshCw,
  Search,
  Send,
  XCircle,
} from "lucide-react";
import { WhatsAppIcon } from "@/components/nest-hr-wa/wa-icon";
import { useToast } from "@/hooks/use-toast";

interface Convo {
  _id: string;
  phone: string;
  contactName?: string | null;
  lastMessage?: string;
  lastType?: "sent" | "received";
  lastStatus?: string;
  lastTemplate?: string | null;
  lastAttachment?: string | null;
  lastTimestamp?: string;
  unreadCount?: number;
  messageCount?: number;
  windowOpen?: boolean;
}

interface Message {
  _id: string;
  phone: string;
  contactName?: string | null;
  messageType: "sent" | "received";
  message: string;
  templateName?: string | null;
  attachment?: string | null;
  status: string;
  timestamp: string;
}

// Meta sends type "unsupported" with no content (polls, view-once, edits, deletes…): nothing to show.
const UNSUPPORTED = "(unsupported message)";

const clock = (d: string) => new Date(d).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });

function dayLabel(d: string) {
  const date = new Date(d);
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (date.toDateString() === new Date().toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

/** Time for today's chats, date for older ones. */
const shortTime = (d?: string) =>
  !d ? "" : dayLabel(d) === "Today" ? clock(d) : new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short" });

function StatusTick({ status }: { status?: string }) {
  if (status === "read") return <CheckCheck className="w-3.5 h-3.5 text-blue-500 inline" />;
  if (status === "delivered") return <CheckCheck className="w-3.5 h-3.5 text-gray-500 inline" />;
  if (status === "failed") return <XCircle className="w-3.5 h-3.5 text-red-500 inline" />;
  return <Check className="w-3.5 h-3.5 text-gray-400 inline" />;
}

export default function WhatsAppInboxPage() {
  const { toast } = useToast();
  const [convos, setConvos] = useState<Convo[]>([]);
  const [active, setActive] = useState<Convo | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [windowOpen, setWindowOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const threadRef = useRef<HTMLDivElement>(null);
  const [unreadOnly, setUnreadOnly] = useState(false);

  const loadConvos = useCallback(async () => {
    try {
      const res = await apiFetch("/api/whatsapp/messages");
      const data = await res.json();
      if (res.ok) setConvos(Array.isArray(data.conversations) ? data.conversations : []);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadThread = useCallback(async (phone: string) => {
    const res = await apiFetch(`/api/whatsapp/messages?phone=${encodeURIComponent(phone)}`);
    const data = await res.json();
    if (res.ok) {
      setMessages(Array.isArray(data.messages) ? data.messages : []);
      setWindowOpen(!!data.windowOpen);
    }
  }, []);

  useEffect(() => {
    loadConvos();
    const timer = setInterval(() => {
      loadConvos();
      if (active?.phone) loadThread(active.phone);
    }, 15000);
    return () => clearInterval(timer);
  }, [loadConvos, loadThread, active?.phone]);

  // scroll only the thread, never the page; keyed on the last message so switching chats also lands at the bottom
  const lastId = messages[messages.length - 1]?._id;
  useEffect(() => {
    const el = threadRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lastId]);

  const openConvo = async (c: Convo) => {
    setActive(c);
    setMessages([]);
    setReply("");
    await loadThread(c.phone);
    if ((c.unreadCount ?? 0) > 0) {
      await apiFetch("/api/whatsapp/messages", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: c.phone }),
      }).catch(() => {});
      loadConvos();
    }
  };

  const sendReply = async () => {
    if (!active || !reply.trim()) return;
    setSending(true);
    try {
      const res = await apiFetch("/api/whatsapp/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: active.phone,
          contactName: active.contactName,
          text: reply.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to send");
      setReply("");
      await loadThread(active.phone);
      loadConvos();
    } catch (e: any) {
      toast({ title: "Reply failed", description: e.message, variant: "destructive" });
    } finally {
      setSending(false);
    }
  };

  const filteredConvos = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return convos;
    return convos.filter(
      (c) =>
        (c.contactName || "").toLowerCase().includes(q) ||
        (c.phone || "").includes(q) ||
        (c.lastMessage || "").toLowerCase().includes(q) ||
        (c.lastTemplate || "").toLowerCase().includes(q),
    );
  }, [convos, search]);

  // a run of content-less messages becomes one notice instead of a wall of identical bubbles
  const thread: (Message & { repeats?: number })[] = [];
  for (const m of messages) {
    const last = thread[thread.length - 1];
    if (m.message === UNSUPPORTED && last?.message === UNSUPPORTED) {
      thread[thread.length - 1] = { ...m, repeats: (last.repeats ?? 1) + 1 };
    } else thread.push(m);
  }

  const unreadTotal = convos.filter((c) => (c.unreadCount ?? 0) > 0).length;
  const listed = unreadOnly ? filteredConvos.filter((c) => (c.unreadCount ?? 0) > 0) : filteredConvos;

  return (
    <div className="flex h-[calc(100vh-7rem)] min-h-[520px] overflow-hidden border-2 border-black bg-white">
      {/* Conversation list */}
      <aside className={`w-full md:w-[340px] shrink-0 border-r-2 border-black flex-col min-h-0 ${active ? "hidden md:flex" : "flex"}`}>
        <div className="space-y-3 border-b-2 border-black p-3">
          <div className="flex items-center justify-between">
            <h1 className="flex items-center gap-2 text-lg font-bold">
              <WhatsAppIcon className="h-5 w-5 text-[#25D366]" /> WhatsApp Inbox
            </h1>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Refresh"
              onClick={() => {
                loadConvos();
                if (active?.phone) loadThread(active.phone);
              }}
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, number or message" className="h-9 pl-9 text-sm" />
          </div>
          <div className="flex gap-2">
            {[false, true].map((only) => (
              <button
                key={String(only)}
                type="button"
                aria-pressed={unreadOnly === only}
                onClick={() => setUnreadOnly(only)}
                className={`border-2 border-black px-3 py-1 text-xs font-bold ${unreadOnly === only ? "bg-[#024BAB] text-white" : "bg-white hover:bg-[#024BAB]/10"}`}
              >
                {only ? `Unread (${unreadTotal})` : "All"}
              </button>
            ))}
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <p className="p-6 text-sm text-muted-foreground">Loading inbox...</p>
          ) : listed.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">No conversations found.</p>
          ) : (
            listed.map((c) => {
              const unread = c.unreadCount ?? 0;
              return (
                <button
                  key={c.phone}
                  onClick={() => openConvo(c)}
                  className={`flex w-full items-center gap-3 border-b border-black/10 px-3 py-3 text-left transition-colors ${active?.phone === c.phone ? "bg-[#024BAB]/10" : "hover:bg-muted/50"}`}
                >
                  <ClientAvatar name={c.contactName || c.phone.slice(-2)} className="mr-0 h-10 w-10 shrink-0 text-sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-sm font-bold">{c.contactName || `+${c.phone}`}</span>
                      <span className={`shrink-0 text-[10px] ${unread ? "font-bold text-green-700" : "text-muted-foreground"}`}>{shortTime(c.lastTimestamp)}</span>
                    </div>
                    <div className="mt-0.5 flex items-center justify-between gap-2">
                      <span className="truncate text-xs text-muted-foreground">
                        {c.lastType === "sent" ? "You: " : ""}
                        {c.lastMessage === UNSUPPORTED ? "Message not shown by WhatsApp" : c.lastMessage || c.lastTemplate || "Attachment"}
                      </span>
                      {unread > 0 && <span className="shrink-0 rounded-full bg-[#25D366] px-1.5 text-[10px] font-bold text-white">{unread}</span>}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Thread */}
      <section className={`min-w-0 flex-1 flex-col min-h-0 ${active ? "flex" : "hidden md:flex"}`}>
        {!active ? (
          <div className="m-auto space-y-2 p-6 text-center">
            <WhatsAppIcon className="mx-auto h-12 w-12 text-[#25D366]" />
            <p className="font-bold">Select a conversation</p>
            <p className="text-sm text-muted-foreground">Sent templates, PDFs and client replies show up here.</p>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-3 border-b-2 border-black px-4 py-3">
              <button className="p-1 md:hidden" onClick={() => setActive(null)} aria-label="Back">
                <ArrowLeft className="h-5 w-5" />
              </button>
              <ClientAvatar name={active.contactName || active.phone.slice(-2)} className="mr-0 h-10 w-10 shrink-0 text-sm" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-bold">{active.contactName || `+${active.phone}`}</div>
                <a href={`tel:+${active.phone}`} className="text-xs text-muted-foreground hover:underline">
                  +{active.phone}
                </a>
              </div>
              <Badge variant="outline" className={`shrink-0 text-xs font-bold ${windowOpen ? "border-green-600 bg-green-50 text-green-700" : "border-amber-500 bg-amber-50 text-amber-700"}`}>
                {windowOpen ? "Reply window open" : "Templates only"}
              </Badge>
            </div>

            <div ref={threadRef} className="flex-1 overflow-y-auto bg-[#efeae2] px-4 py-3 md:px-8">
              {thread.map((m, i) => {
                const day = dayLabel(m.timestamp);
                const sent = m.messageType === "sent";
                return (
                  <Fragment key={m._id}>
                    {(i === 0 || day !== dayLabel(thread[i - 1].timestamp)) && (
                      <p className="mx-auto my-3 w-fit rounded-full bg-white px-3 py-1 text-[11px] font-bold text-muted-foreground shadow-sm">{day}</p>
                    )}
                    {m.message === UNSUPPORTED ? (
                      <p className="mx-auto my-2 w-fit max-w-[85%] rounded border border-amber-200 bg-amber-50 px-3 py-1.5 text-center text-xs text-amber-900">
                        {(m.repeats ?? 1) > 1 ? `${m.repeats} messages` : "1 message"} could not be shown: WhatsApp did not share the content. · {clock(m.timestamp)}
                      </p>
                    ) : (
                      <div className={`mb-1.5 flex ${sent ? "justify-end" : "justify-start"}`}>
                        <div className={`max-w-[85%] rounded-lg px-3 py-2 text-sm shadow-sm md:max-w-[65%] ${sent ? "rounded-tr-none bg-[#d9fdd3]" : "rounded-tl-none bg-white"}`}>
                          {m.templateName && <div className="mb-1 text-[10px] font-bold text-green-800">Template · {m.templateName.replace(/_/g, " ")}</div>}
                          {m.attachment && (
                            <div className="mb-1.5 flex items-center gap-2 rounded border border-black/10 bg-white/70 px-2 py-2 text-xs font-bold">
                              <FileText className="h-4 w-4 shrink-0 text-red-600" />
                              <span className="truncate">{m.attachment}</span>
                            </div>
                          )}
                          <div className="whitespace-pre-wrap break-words">{m.message}</div>
                          <div className="mt-0.5 flex items-center justify-end gap-1 text-[10px] text-muted-foreground">
                            {clock(m.timestamp)}
                            {sent && <StatusTick status={m.status} />}
                          </div>
                        </div>
                      </div>
                    )}
                  </Fragment>
                );
              })}
            </div>

            {!windowOpen && (
              <p className="border-t border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-800">
                The 24-hour reply window is closed. Typed messages will not deliver until this contact messages you; send an approved template instead.
              </p>
            )}

            <div className="flex items-end gap-2 border-t-2 border-black p-3">
              <Textarea
                rows={1}
                className="max-h-32 min-h-[40px] resize-none"
                placeholder="Type a reply (Shift+Enter for a new line)"
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    if (reply.trim() && !sending) sendReply();
                  }
                }}
              />
              <Button disabled={!reply.trim() || sending} className="bg-[#25D366] font-bold text-white hover:bg-[#1fb858]" onClick={sendReply}>
                <Send className="mr-1 h-4 w-4" /> Send
              </Button>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
