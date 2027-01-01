"use client";

import { useRef, useState } from "react";
import { Check, Download, Loader2, PenLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// drawing size; the box on screen is scaled to it, so a phone signature stays sharp in the PDF
const W = 1000;
const H = 360;

/** The drawn part only, so the signature fills its space in the PDF. */
function cropped(canvas: HTMLCanvasElement, [x1, y1, x2, y2]: number[]) {
  const pad = 12;
  const x = Math.max(0, x1 - pad), y = Math.max(0, y1 - pad);
  const out = document.createElement("canvas");
  out.width = Math.ceil(Math.min(W, x2 + pad) - x);
  out.height = Math.ceil(Math.min(H, y2 + pad) - y);
  out.getContext("2d")!.drawImage(canvas, -x, -y);
  return out.toDataURL("image/png");
}

type SignFormProps = {
  token: string;
  version: string;
  heading?: string;
  terms?: string;
  /** Replaces the quotation request. The caller shows its own "signed" state. Throws with a message on failure. */
  send?: (signed: { name: string; agree: boolean; version: string; signature: string }) => Promise<void>;
};

const QUOTATION_TERMS = "I have read this quotation and accept its price and terms.";

export function SignForm({ token, version, heading = "Accept and sign", terms = QUOTATION_TERMS, send }: SignFormProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const last = useRef<[number, number] | null>(null);
  const bounds = useRef([W, H, 0, 0]);
  const length = useRef(0);
  const [drawn, setDrawn] = useState(false);
  const [name, setName] = useState("");
  const [agree, setAgree] = useState(false);
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [error, setError] = useState("");

  const at = (e: React.PointerEvent): [number, number] => {
    const box = canvas.current!.getBoundingClientRect();
    return [((e.clientX - box.left) / box.width) * W, ((e.clientY - box.top) / box.height) * H];
  };
  const line = (to: [number, number]) => {
    const from = last.current;
    const ctx = canvas.current?.getContext("2d");
    if (!from || !ctx) return;
    Object.assign(ctx, { lineWidth: 7, lineCap: "round", lineJoin: "round", strokeStyle: "#0b1f4d" });
    ctx.beginPath();
    ctx.moveTo(...from);
    ctx.lineTo(...to);
    ctx.stroke();
    const b = bounds.current;
    bounds.current = [Math.min(b[0], from[0], to[0]), Math.min(b[1], from[1], to[1]), Math.max(b[2], from[0], to[0]), Math.max(b[3], from[1], to[1])];
    length.current += Math.hypot(to[0] - from[0], to[1] - from[1]);
    last.current = to;
    if (length.current > 120) setDrawn(true); // a stray dot is not a signature
  };
  const clear = () => {
    canvas.current?.getContext("2d")?.clearRect(0, 0, W, H);
    bounds.current = [W, H, 0, 0];
    length.current = 0;
    setDrawn(false);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (state !== "idle") return;
    if (!drawn) return setError("Please draw your signature in the box.");
    setState("busy");
    setError("");
    try {
      const signed = { name, agree, version, signature: cropped(canvas.current!, bounds.current) };
      if (send) return await send(signed);
      const res = await fetch(`/api/sign/${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(signed),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || "Something went wrong. Please try again.");
      setState("done");
    } catch (err: any) {
      setError(err instanceof TypeError ? "Could not reach the server. Check your internet and try again." : err.message);
      setState("idle");
    }
  };

  if (state === "done")
    return (
      <div className="space-y-4 border-2 border-black bg-white p-6 text-center shadow-[4px_4px_0_0_#000]" role="status">
        <span className="nb-badge mx-auto flex h-20 w-20 items-center justify-center rounded-full border-2 border-black bg-[#25D366] text-white"><Check className="h-11 w-11" strokeWidth={3} /></span>
        <div><p className="text-xl font-black">Signed. Thank you, {name.trim()}!</p><p className="text-sm text-muted-foreground">We will contact you with the next steps.</p></div>
        <Button asChild className="w-full"><a href={`/api/sign/${token}/pdf?download`}><Download className="h-4 w-4" /> Download the signed copy</a></Button>
      </div>
    );

  return (
    <form onSubmit={submit} className="space-y-4 border-2 border-black bg-white p-4 shadow-[4px_4px_0_0_#000] sm:p-6">
      <h2 className="flex items-center gap-2 text-xl font-black"><PenLine className="h-5 w-5" /> {heading}</h2>
      <label className="block space-y-1 text-sm font-bold">
        Your full name
        <Input required minLength={2} maxLength={80} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <div className="space-y-1">
        <div className="flex items-center justify-between text-sm font-bold"><span id="sign-label">Your signature</span><button type="button" onClick={clear} className="px-2 py-1 text-[#024BAB] underline">Clear</button></div>
        <div className="relative border-2 border-black bg-white">
          <canvas
            ref={canvas} width={W} height={H} aria-labelledby="sign-label" className="block w-full cursor-crosshair touch-none"
            onPointerDown={(e) => { if (state !== "idle") return; e.currentTarget.setPointerCapture(e.pointerId); last.current = at(e); }}
            onPointerMove={(e) => line(at(e))}
            onPointerUp={() => { last.current = null; }}
            onPointerCancel={() => { last.current = null; }}
          />
          <span aria-hidden className="pointer-events-none absolute inset-x-6 bottom-[22%] border-b-2 border-dashed border-gray-300" />
          {!drawn && <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-[6%] text-center text-xs text-gray-500">Sign here with your finger or mouse</span>}
        </div>
      </div>
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" required checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[#024BAB]" />
        <span>{terms} I agree that this online signature is my signature. My name, signature, the time and my IP address will be saved with it.</span>
      </label>
      {error && <p className="border-2 border-red-600 bg-red-50 p-3 text-sm font-semibold text-red-700" role="alert">{error}</p>}
      <Button type="submit" className="w-full" disabled={state === "busy"}>{state === "busy" ? <><Loader2 className="h-4 w-4 animate-spin" /> Signing…</> : "Sign and submit"}</Button>
    </form>
  );
}
