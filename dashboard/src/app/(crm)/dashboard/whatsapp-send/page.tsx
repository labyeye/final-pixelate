"use client";

import { apiFetch } from "@/lib/api-fetch";
import { useState, useEffect, useMemo } from "react";
import {
  Search,
  Send,
  CheckCircle2,
  Loader2,
  AlertCircle,
  ChevronDown,
  User,
  Phone,
  FileText,
  X,
  Upload,
  CheckCircle,
  Paperclip,
} from "lucide-react";
import { WhatsAppIcon } from "@/components/nest-hr-wa/wa-icon";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";

interface WaTemplate {
  _id: string;
  name: string;
  category: "MARKETING" | "UTILITY" | "AUTHENTICATION";
  language: string;
  headerType: "NONE" | "TEXT" | "IMAGE" | "DOCUMENT" | "VIDEO";
  headerText?: string | null;
  body: string;
  footer?: string | null;
  variables: string[];
  status: "LOCAL" | "SUBMITTED" | "APPROVED" | "REJECTED" | "PAUSED" | "UNKNOWN";
}

interface Client {
  _id: string;
  name: string;
  phone?: string;
  email?: string;
  company?: string;
}

const CATEGORY_COLORS: Record<string, string> = {
  MARKETING: "bg-purple-100 text-purple-700 border-purple-200",
  UTILITY: "bg-blue-100 text-blue-700 border-blue-200",
  AUTHENTICATION: "bg-orange-100 text-orange-700 border-orange-200",
};

function renderBodyPreview(body: string, values: Record<string, string>): string {
  return body.replace(/\{\{(\d+)\}\}/g, (_match, num) => {
    const val = values[num];
    return val ? `*${val}*` : `{{${num}}}`;
  });
}

export default function WhatsAppSendPage() {
  const { toast } = useToast();

  const [templates, setTemplates] = useState<WaTemplate[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [loadingTemplates, setLoadingTemplates] = useState(true);
  const [loadingClients, setLoadingClients] = useState(true);

  // Recipient state
  const [clientSearch, setClientSearch] = useState("");
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [manualPhone, setManualPhone] = useState("");
  const [showClientDropdown, setShowClientDropdown] = useState(false);

  // Template state
  const [templateSearch, setTemplateSearch] = useState("");
  const [selectedTemplate, setSelectedTemplate] = useState<WaTemplate | null>(null);
  const [variableValues, setVariableValues] = useState<Record<string, string>>({});

  // Document attachment state (for DOCUMENT header templates, e.g. product brochures)
  const [documentMediaId, setDocumentMediaId] = useState<string | null>(null);
  const [documentFileName, setDocumentFileName] = useState<string | null>(null);
  const [uploadingDocument, setUploadingDocument] = useState(false);

  // Send state
  const [sending, setSending] = useState(false);
  const [lastResult, setLastResult] = useState<{ success: boolean; messageId?: string } | null>(null);

  // the step lives in the URL, so the browser Back button walks the flow instead of leaving it
  const [step, setStep] = useState(1);
  useEffect(() => {
    window.history.replaceState(null, "", window.location.pathname);
    const sync = () => setStep(Number(new URLSearchParams(window.location.search).get("step")) || 1);
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);
  const goTo = (n: number) => {
    window.history.pushState(null, "", n === 1 ? window.location.pathname : `?step=${n}`);
    setStep(n);
  };

  useEffect(() => {
    apiFetch("/api/whatsapp-templates?status=APPROVED")
      .then((res) => res.json())
      .then((data) => {
        const list = Array.isArray(data) ? data : [];
        setTemplates(list);
      })
      .catch(() => setTemplates([]))
      .finally(() => setLoadingTemplates(false));

    apiFetch("/api/clients?slim=1")
      .then((res) => res.json())
      .then((data) => {
        const list = Array.isArray(data) ? data : [];
        setClients(list);
      })
      .catch(() => setClients([]))
      .finally(() => setLoadingClients(false));
  }, []);

  const filteredClients = useMemo(() => {
    const q = clientSearch.toLowerCase();
    if (!q) return clients.slice(0, 10);
    return clients
      .filter(
        (c) =>
          c.name?.toLowerCase().includes(q) ||
          c.phone?.includes(q) ||
          c.company?.toLowerCase().includes(q),
      )
      .slice(0, 10);
  }, [clients, clientSearch]);

  const filteredTemplates = useMemo(() => {
    const q = templateSearch.toLowerCase();
    if (!q) return templates;
    return templates.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.body.toLowerCase().includes(q),
    );
  }, [templates, templateSearch]);

  function selectClient(c: Client) {
    setSelectedClient(c);
    setClientSearch(c.name);
    setManualPhone(c.phone || "");
    setShowClientDropdown(false);
  }

  function clearClient() {
    setSelectedClient(null);
    setClientSearch("");
    setManualPhone("");
  }

  function selectTemplate(t: WaTemplate) {
    setSelectedTemplate(t);
    setVariableValues({});
    setLastResult(null);
    setDocumentMediaId(null);
    setDocumentFileName(null);
  }

  async function handleDocumentUpload(file: File) {
    setUploadingDocument(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await apiFetch("/api/whatsapp/upload-media", {
        method: "POST",
        body: fd,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Upload failed");
      setDocumentMediaId(data.mediaId);
      setDocumentFileName(data.fileName || file.name);
      toast({ title: "PDF attached", description: `"${data.fileName || file.name}" ready to send.` });
    } catch (err: any) {
      toast({ title: "Upload Failed", description: err.message, variant: "destructive" });
    } finally {
      setUploadingDocument(false);
    }
  }

  const effectivePhone = manualPhone.trim();
  const bodyVarNums = selectedTemplate
    ? [...new Set([...(selectedTemplate.body.matchAll(/\{\{(\d+)\}\}/g))].map((m) => Number(m[1])))].sort((a, b) => a - b)
    : [];
  const needsDocument = selectedTemplate?.headerType === "DOCUMENT";
  const canSend =
    !!selectedTemplate &&
    !!effectivePhone &&
    bodyVarNums.every((n) => variableValues[String(n)]?.trim()) &&
    (!needsDocument || !!documentMediaId);

  async function handleSend() {
    if (!canSend || !selectedTemplate) return;
    setSending(true);
    setLastResult(null);

    // Count variables from the body text itself ({{1}}, {{2}}...) — source of truth for Meta
    const bodyVarNums = [...new Set(
      [...(selectedTemplate.body.matchAll(/\{\{(\d+)\}\}/g))].map((m) => Number(m[1]))
    )].sort((a, b) => a - b);

    const bodyParams = bodyVarNums.map((n) => ({
      type: "text",
      text: variableValues[String(n)] || "",
    }));

    const components: any[] = [];
    if (selectedTemplate.headerType === "DOCUMENT" && documentMediaId) {
      components.push({
        type: "header",
        parameters: [
          {
            type: "document",
            document: { id: documentMediaId, filename: documentFileName || "document.pdf" },
          },
        ],
      });
    }
    if (bodyParams.length > 0) {
      components.push({ type: "body", parameters: bodyParams });
    }

    try {
      const res = await apiFetch("/api/whatsapp/send-template", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: effectivePhone,
          contactName: selectedClient?.name ?? null,
          templateName: selectedTemplate.name,
          templateLang: selectedTemplate.language || "en",
          components,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok && data?.success) {
        setLastResult({ success: true, messageId: data.messageId });
        toast({ title: "Message sent!", description: `Sent to ${effectivePhone}` });
      } else {
        setLastResult({ success: false });
        toast({
          title: "Send failed",
          description: data?.error || "Unknown error",
          variant: "destructive",
        });
      }
    } catch (err: any) {
      setLastResult({ success: false });
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setSending(false);
    }
  }

  const variables = bodyVarNums;
  const phoneOk = effectivePhone.replace(/\D/g, "").length >= 10;
  const reachable = [true, phoneOk, phoneOk && !!selectedTemplate];
  const steps = [
    { title: "Recipient", detail: phoneOk ? selectedClient?.name || effectivePhone : "Who is this for?" },
    { title: "Template", detail: selectedTemplate?.name.replace(/_/g, " ") || "Pick an approved message" },
    { title: "Review & send", detail: "Fill details and confirm" },
  ];
  // a step that is no longer valid (e.g. Back after clearing the phone) falls back
  const current = reachable[step - 1] ? step : 1;
  const missing = variables.filter((n) => !variableValues[String(n)]?.trim()).length;

  return (
    <div className="space-y-4 font-headline">
      <header>
        <h1 className="flex items-center gap-2 text-3xl font-bold tracking-tight">
          <WhatsAppIcon className="h-7 w-7 text-[#25D366]" /> Send Message
        </h1>
        <p className="text-muted-foreground">Send an approved WhatsApp template in three steps.</p>
      </header>

      <ol className="grid border-2 border-black bg-white sm:grid-cols-3">
        {steps.map((item, i) => (
          <li key={item.title} className="border-b-2 border-black last:border-b-0 sm:border-b-0 sm:border-r-2 sm:last:border-r-0">
            <button
              type="button"
              disabled={!reachable[i]}
              onClick={() => goTo(i + 1)}
              aria-current={current === i + 1 ? "step" : undefined}
              className={cn("flex w-full items-center gap-3 px-4 py-3 text-left disabled:opacity-50", current === i + 1 && "bg-[#024BAB]/10")}
            >
              <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center border-2 border-black text-sm font-bold", current === i + 1 ? "bg-[#024BAB] text-white" : current > i + 1 ? "bg-[#25D366] text-white" : "bg-white")}>
                {current > i + 1 ? "✓" : i + 1}
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-bold">{item.title}</span>
                <span className="block truncate text-xs text-muted-foreground">{item.detail}</span>
              </span>
            </button>
          </li>
        ))}
      </ol>

      {current === 1 && (
        <div className="mx-auto max-w-2xl space-y-4">
            {/* Recipient */}
            <div className="border-2 border-black bg-white p-5">
              <h2 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
                <User className="w-4 h-4" /> Recipient
              </h2>

              {/* Client search */}
              <div className="relative mb-3">
                <Label className="text-xs text-gray-500 mb-1 block">Search client</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input
                    className="pl-9 pr-9"
                    placeholder="Search by name, phone, or company…"
                    value={clientSearch}
                    onChange={(e) => {
                      setClientSearch(e.target.value);
                      setShowClientDropdown(true);
                      if (!e.target.value) clearClient();
                    }}
                    onFocus={() => setShowClientDropdown(true)}
                  />
                  {selectedClient && (
                    <button
                      onClick={clearClient}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {showClientDropdown && clientSearch && !selectedClient && (
                  <div className="absolute z-20 mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-lg max-h-52 overflow-y-auto">
                    {loadingClients ? (
                      <div className="p-3 text-sm text-gray-500 flex items-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin" /> Loading…
                      </div>
                    ) : filteredClients.length === 0 ? (
                      <div className="p-3 text-sm text-gray-400">No clients found</div>
                    ) : (
                      filteredClients.map((c) => (
                        <button
                          key={c._id}
                          onClick={() => selectClient(c)}
                          className="w-full text-left px-4 py-2.5 hover:bg-gray-50 flex items-center justify-between gap-2 border-b last:border-0"
                        >
                          <div>
                            <p className="text-sm font-medium text-gray-800">{c.name}</p>
                            {c.company && (
                              <p className="text-xs text-gray-500">{c.company}</p>
                            )}
                          </div>
                          {c.phone && (
                            <span className="text-xs text-gray-400 shrink-0">{c.phone}</span>
                          )}
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>

              {/* Phone number */}
              <div>
                <Label className="text-xs text-gray-500 mb-1 block flex items-center gap-1">
                  <Phone className="w-3 h-3" /> Phone number
                  <span className="text-red-400">*</span>
                </Label>
                <Input
                  placeholder="919876543210 (with country code, no +)"
                  value={manualPhone}
                  onChange={(e) => setManualPhone(e.target.value)}
                />
                <p className="text-xs text-gray-400 mt-1">
                  Include country code without +. E.g. 919876543210
                </p>
              </div>
            </div>

          <div className="flex justify-end">
            <Button disabled={!phoneOk} onClick={() => goTo(2)}>
              Next: Template
            </Button>
          </div>
        </div>
      )}

      {current === 2 && (
        <div className="space-y-4">
            {/* Template picker */}
            <div className="border-2 border-black bg-white p-5">
              <h2 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
                <FileText className="w-4 h-4" /> Choose a Template
              </h2>

              <div className="relative mb-4">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  className="pl-9"
                  placeholder="Search templates…"
                  value={templateSearch}
                  onChange={(e) => setTemplateSearch(e.target.value)}
                />
              </div>

              {loadingTemplates ? (
                <div className="flex items-center justify-center py-12 gap-2 text-gray-400">
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span className="text-sm">Loading templates…</span>
                </div>
              ) : filteredTemplates.length === 0 ? (
                <div className="text-center py-10 text-gray-400">
                  <WhatsAppIcon className="w-8 h-8 mx-auto mb-2 opacity-40" />
                  <p className="text-sm">No approved templates found.</p>
                  <p className="text-xs mt-1">
                    Go to WhatsApp Templates to create and get one approved.
                  </p>
                </div>
              ) : (
                <div className="grid gap-3 md:grid-cols-2 max-h-[52vh] overflow-y-auto pr-1">
                  {filteredTemplates.map((t) => {
                    const isSelected = selectedTemplate?._id === t._id;
                    return (
                      <button
                        key={t._id}
                        onClick={() => selectTemplate(t)}
                        className={cn(
                          "w-full text-left rounded-xl border-2 p-4 transition-all hover:shadow-md",
                          isSelected
                            ? "border-green-500 bg-green-50 shadow-md"
                            : "border-gray-100 bg-gray-50 hover:border-gray-300",
                        )}
                      >
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-gray-800 text-sm">
                              {t.name}
                            </span>
                            <span
                              className={cn(
                                "text-[10px] font-medium px-2 py-0.5 rounded-full border",
                                CATEGORY_COLORS[t.category] ?? "bg-gray-100 text-gray-600 border-gray-200",
                              )}
                            >
                              {t.category}
                            </span>
                          </div>
                          {isSelected && (
                            <CheckCircle2 className="w-5 h-5 text-green-500 shrink-0 mt-0.5" />
                          )}
                        </div>
                        <p className="text-xs text-gray-500 line-clamp-3 leading-relaxed">
                          {t.body}
                        </p>
                        {(() => {
                          const cnt = new Set([...(t.body.matchAll(/\{\{(\d+)\}\}/g))].map(m => m[1])).size;
                          return cnt > 0 ? (
                            <p className="text-[10px] text-gray-400 mt-2">
                              {cnt} variable{cnt > 1 ? "s" : ""} to fill
                            </p>
                          ) : null;
                        })()}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          <div className="flex justify-between">
            <Button variant="outline" onClick={() => goTo(1)}>
              Back
            </Button>
            <Button disabled={!selectedTemplate} onClick={() => goTo(3)}>
              Next: Review
            </Button>
          </div>
        </div>
      )}

      {current === 3 && selectedTemplate && (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 border-2 border-black bg-white p-4">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold">{selectedClient?.name || "Manual number"}</p>
                <p className="text-xs text-muted-foreground">+{effectivePhone.replace(/^\+/, "")}</p>
              </div>
              <Button variant="outline" size="sm" onClick={() => goTo(1)}>
                Change
              </Button>
            </div>
            {/* Document attachment */}
            {selectedTemplate && needsDocument && (
              <div className="border-2 border-black bg-white p-5">
                <h2 className="text-sm font-semibold text-gray-700 mb-1 flex items-center gap-2">
                  <Paperclip className="w-4 h-4" /> Attach PDF
                </h2>
                <p className="text-xs text-gray-400 mb-3">
                  This template requires a document — e.g. a product brochure — to send with the message.
                </p>

                {documentMediaId ? (
                  <div className="flex items-center gap-2 bg-green-50 border border-green-200 rounded-lg px-3 py-2">
                    <CheckCircle className="w-4 h-4 text-green-600 shrink-0" />
                    <p className="text-xs font-medium text-green-700 truncate flex-1">
                      {documentFileName}
                    </p>
                    <button
                      onClick={() => {
                        setDocumentMediaId(null);
                        setDocumentFileName(null);
                      }}
                      className="text-xs font-medium text-red-500 hover:underline shrink-0"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <label className="flex items-center justify-center gap-2 h-12 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors">
                    {uploadingDocument ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-gray-500" />
                        <span className="text-xs font-medium text-gray-500">Uploading…</span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-4 h-4 text-gray-400" />
                        <span className="text-xs font-medium text-gray-500">
                          Click to attach a PDF
                        </span>
                      </>
                    )}
                    <input
                      type="file"
                      accept="application/pdf"
                      className="hidden"
                      disabled={uploadingDocument}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleDocumentUpload(file);
                        e.target.value = "";
                      }}
                    />
                  </label>
                )}
              </div>
            )}

            {/* Variables */}
            {selectedTemplate && variables.length > 0 && (
              <div className="border-2 border-black bg-white p-5">
                <h2 className="text-sm font-semibold text-gray-700 mb-4">
                  Fill Variables
                </h2>
                <div className="space-y-3">
                  {variables.map((n) => {
                    const key = String(n);
                    return (
                      <div key={key}>
                        <Label className="text-xs text-gray-500 mb-1 block">
                          {`{{${key}}}`}
                        </Label>
                        <Input
                          placeholder={`Variable ${key}`}
                          value={variableValues[key] || ""}
                          onChange={(e) =>
                            setVariableValues((prev) => ({ ...prev, [key]: e.target.value }))
                          }
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

          </div>
          <div className="space-y-4">
            {/* Preview */}
            {selectedTemplate && (
              <div className="border-2 border-black bg-white p-5">
                <h2 className="text-sm font-semibold text-gray-700 mb-3">Preview</h2>
                <div className="bg-[#ECE5DD] rounded-xl p-3">
                  <div className="bg-white rounded-lg p-3 shadow-sm max-w-[260px] ml-auto">
                    {selectedTemplate.headerText && (
                      <p className="text-xs font-bold text-gray-700 mb-2">
                        {selectedTemplate.headerText}
                      </p>
                    )}
                    {needsDocument && (
                      <div
                        className={cn(
                          "rounded h-10 flex items-center gap-2 px-2 mb-2",
                          documentMediaId
                            ? "bg-green-50 border border-green-200"
                            : "bg-gray-100 border border-gray-200",
                        )}
                      >
                        <FileText className={cn("w-4 h-4 shrink-0", documentMediaId ? "text-green-600" : "text-gray-400")} />
                        <span className={cn("text-[10px] font-medium truncate", documentMediaId ? "text-green-700" : "text-gray-400")}>
                          {documentFileName || "No PDF attached yet"}
                        </span>
                      </div>
                    )}
                    <p className="text-xs text-gray-800 whitespace-pre-wrap leading-relaxed">
                      {renderBodyPreview(selectedTemplate.body, variableValues)
                        .split(/\*(.+?)\*/g)
                        .map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part))}
                    </p>
                    {selectedTemplate.footer && (
                      <p className="text-[10px] text-gray-400 mt-2 border-t pt-1">
                        {selectedTemplate.footer}
                      </p>
                    )}
                    <p className="text-[9px] text-gray-300 text-right mt-1">
                      {new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {lastResult?.success && (
              <p className="flex items-center gap-2 border-2 border-green-600 bg-green-50 p-3 text-sm font-bold text-green-700">
                <CheckCircle2 className="h-4 w-4 shrink-0" /> Sent successfully.
              </p>
            )}
            {lastResult?.success === false && (
              <p className="flex items-center gap-2 border-2 border-red-600 bg-red-50 p-3 text-sm font-bold text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0" /> Failed to send. Check the phone number and template.
              </p>
            )}
            <div className="flex justify-between gap-2">
              <Button variant="outline" onClick={() => goTo(2)}>
                Back
              </Button>
              {lastResult?.success ? (
                <Button
                  onClick={() => {
                    clearClient();
                    setSelectedTemplate(null);
                    setLastResult(null);
                    goTo(1);
                  }}
                >
                  Send another
                </Button>
              ) : (
                <Button className="bg-[#25D366] text-white hover:bg-[#1fb858]" disabled={!canSend || sending} onClick={handleSend}>
                  {sending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
                  Send Message
                </Button>
              )}
            </div>
            {!canSend && (
              <p className="text-right text-xs text-muted-foreground">
                {missing > 0 ? `Fill ${missing} more field${missing > 1 ? "s" : ""}` : "Attach the PDF"} to enable send.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
