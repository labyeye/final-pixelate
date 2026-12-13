"use client";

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
  const endRef = useRef<HTMLDivElement>(null);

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

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const openConvo = async (c: Convo) => {
    setActive(c);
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

  return (
    <div className="p-4 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b-2 border-black pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg border-2 border-black bg-[#25D366] flex items-center justify-center shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
            <WhatsAppIcon className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight uppercase">
              WhatsApp Inbox
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground font-semibold">
              All sent templates, PDFs (quotations, invoices, brand guides, receipts) &amp; client replies
            </p>
          </div>
        </div>
        <Button
          variant="outline"
          className="border-2 border-black font-bold gap-2 self-start sm:self-auto"
          onClick={() => {
            loadConvos();
            if (active?.phone) loadThread(active.phone);
          }}
        >
          <RefreshCw className="w-4 h-4" />
          Refresh
        </Button>
      </div>

      <div className="grid md:grid-cols-[340px_1fr] border-2 border-black bg-white h-[74vh] overflow-hidden shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
        {/* Conversation list */}
        <div className={`border-r-2 border-black flex flex-col min-h-0 ${active ? "hidden md:flex" : "flex"}`}>
          <div className="p-2.5 border-b-2 border-black bg-neutral-50">
            <div className="relative">
              <Search className="w-4 h-4 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search client, phone, template..."
                className="pl-8 border-2 border-black bg-white h-9 text-sm"
              />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <p className="p-6 text-sm text-muted-foreground font-semibold">Loading inbox...</p>
            ) : filteredConvos.length === 0 ? (
              <p className="p-6 text-sm text-muted-foreground font-semibold">No WhatsApp conversations yet.</p>
            ) : (
              filteredConvos.map((c) => {
                const isSelected = active?.phone === c.phone;
                return (
                  <button
                    key={c.phone}
                    onClick={() => openConvo(c)}
                    className={`w-full text-left p-3 border-b border-black/10 hover:bg-green-50/50 transition-colors ${
                      isSelected ? "bg-green-50" : ""
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-black text-sm truncate">
                        {c.contactName || `+${c.phone}`}
                      </span>
                      {(c.unreadCount ?? 0) > 0 && (
                        <Badge className="bg-[#25D366] text-white font-bold text-[10px]">
                          {c.unreadCount}
                        </Badge>
                      )}
                    </div>
                    <div className="text-[11px] text-muted-foreground font-medium">
                      +{c.phone}
                    </div>
                    <div className="text-xs text-muted-foreground truncate mt-1">
                      {c.lastType === "sent" ? "You: " : ""}
                      {c.lastMessage || c.lastTemplate || "Attachment"}
                    </div>
                    <div className="flex items-center justify-between mt-1 text-[10px] text-muted-foreground">
                      <span className="truncate max-w-[160px]">
                        {c.lastTemplate ? `[${c.lastTemplate}]` : ""}
                      </span>
                      <span>
                        {c.lastTimestamp
                          ? new Date(c.lastTimestamp).toLocaleDateString("en-IN", {
                              day: "2-digit",
                              month: "short",
                            })
                          : ""}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Thread view */}
        <div className={`flex-col min-h-0 ${active ? "flex" : "hidden md:flex"}`}>
          {!active ? (
            <div className="m-auto text-center space-y-2 p-6">
              <WhatsAppIcon className="w-10 h-10 text-[#25D366] mx-auto opacity-80" />
              <p className="font-bold text-muted-foreground">Select a conversation to view history</p>
            </div>
          ) : (
            <>
              <div className="p-3 border-b-2 border-black flex items-center justify-between bg-white">
                <div className="flex items-center gap-2">
                  <button
                    className="md:hidden p-1"
                    onClick={() => setActive(null)}
                    aria-label="Back"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>
                  <WhatsAppIcon className="w-5 h-5 text-[#25D366]" />
                  <div>
                    <div className="font-black text-sm">
                      {active.contactName || `+${active.phone}`}
                    </div>
                    <div className="text-xs text-muted-foreground">+{active.phone}</div>
                  </div>
                </div>
                <Badge
                  variant="outline"
                  className={`border-2 font-bold text-xs ${
                    windowOpen
                      ? "border-green-600 text-green-700 bg-green-50"
                      : "border-amber-500 text-amber-700 bg-amber-50"
                  }`}
                >
                  {windowOpen ? "24h Window Open" : "Template Only (24h Closed)"}
                </Badge>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-2.5 bg-[#efeae2]">
                {messages.map((m) => (
                  <div
                    key={m._id}
                    className={`max-w-[85%] sm:max-w-[75%] rounded-lg p-3 text-sm shadow-sm whitespace-pre-wrap break-words ${
                      m.messageType === "sent"
                        ? "ml-auto bg-[#d9fdd3]"
                        : "bg-white"
                    }`}
                  >
                    {m.templateName && (
                      <div className="text-[10px] font-bold uppercase tracking-wide text-green-800 mb-1">
                        Template: {m.templateName}
                      </div>
                    )}
                    {m.attachment && (
                      <div className="flex items-center gap-1.5 text-xs font-bold text-blue-800 bg-white/70 border border-black/10 rounded px-2 py-1 mb-1.5">
                        <FileText className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{m.attachment}</span>
                      </div>
                    )}
                    <div>{m.message}</div>
                    <div className="text-[10px] text-muted-foreground text-right mt-1 flex items-center justify-end gap-1">
                      <span>{new Date(m.timestamp).toLocaleString("en-IN")}</span>
                      {m.messageType === "sent" && <StatusTick status={m.status} />}
                    </div>
                  </div>
                ))}
                <div ref={endRef} />
              </div>

              {!windowOpen && (
                <div className="px-3 py-1.5 text-xs font-bold text-amber-800 bg-amber-50 border-t border-amber-200">
                  24-hour customer reply window is closed. Free-text replies only deliver after the client messages you; use an approved template otherwise.
                </div>
              )}

              <div className="p-2.5 flex gap-2 border-t-2 border-black bg-white">
                <Input
                  className="border-2 border-black"
                  placeholder="Type a WhatsApp reply..."
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && reply.trim() && !sending) sendReply();
                  }}
                />
                <Button
                  disabled={!reply.trim() || sending}
                  className="border-2 border-black bg-[#25D366] hover:bg-[#1fb858] text-white font-bold"
                  onClick={sendReply}
                >
                  <Send className="w-4 h-4 mr-1" />
                  Send
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
