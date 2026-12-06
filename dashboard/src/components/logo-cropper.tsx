"use client";

import { useEffect, useRef, useState } from "react";

type Rect = { x: number; y: number; w: number; h: number };
type Aspect = "free" | "1:1" | "3:2" | "4:1";
const ASPECTS: { value: Aspect; label: string; ratio: number | null }[] = [
  { value: "free", label: "Free", ratio: null },
  { value: "1:1", label: "Square", ratio: 1 },
  { value: "3:2", label: "3:2", ratio: 1.5 },
  { value: "4:1", label: "Wide 4:1", ratio: 4 },
];

const MAX_W = 520;
const MAX_H = 360;
const MIN = 24;

/** Small dependency-free image cropper. Calls onCrop(dataUrl) whenever the crop changes. */
export function LogoCropper({
  src,
  onCrop,
}: {
  src: string;
  onCrop: (dataUrl: string) => void;
}) {
  const imgRef = useRef<HTMLImageElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [rect, setRect] = useState<Rect>({ x: 0, y: 0, w: 0, h: 0 });
  const [aspect, setAspect] = useState<Aspect>("free");
  const drag = useRef<{ mode: string; sx: number; sy: number; start: Rect } | null>(null);
  const ratio = ASPECTS.find((a) => a.value === aspect)?.ratio ?? null;

  const onLoad = () => {
    const el = imgRef.current!;
    const s = Math.min(MAX_W / el.naturalWidth, MAX_H / el.naturalHeight, 1);
    const w = Math.round(el.naturalWidth * s);
    const h = Math.round(el.naturalHeight * s);
    setSize({ w, h });
    setRect({ x: 0, y: 0, w, h });
  };

  useEffect(() => {
    setSize(null);
  }, [src]);

  // apply aspect ratio when it changes
  useEffect(() => {
    if (!size || !ratio) return;
    setRect((r) => {
      let w = r.w;
      let h = w / ratio;
      if (h > size.h) {
        h = size.h;
        w = h * ratio;
      }
      return {
        w,
        h,
        x: Math.min(r.x, size.w - w),
        y: Math.min(r.y, size.h - h),
      };
    });
  }, [aspect, size, ratio]);

  // export
  useEffect(() => {
    const el = imgRef.current;
    if (!el || !size || rect.w < 2) return;
    const k = el.naturalWidth / size.w;
    const sw = rect.w * k;
    const sh = rect.h * k;
    const scale = Math.min(1, 200 / sh, 800 / sw);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(sw * scale));
    canvas.height = Math.max(1, Math.round(sh * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    try {
      ctx.drawImage(el, rect.x * k, rect.y * k, sw, sh, 0, 0, canvas.width, canvas.height);
      onCrop(canvas.toDataURL("image/webp", 0.9));
    } catch {
      // tainted canvas (cross-origin image without CORS) – cannot crop
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rect, size]);

  const clamp = (r: Rect): Rect => {
    if (!size) return r;
    const w = Math.max(MIN, Math.min(r.w, size.w));
    const h = Math.max(MIN, Math.min(r.h, size.h));
    return {
      w,
      h,
      x: Math.max(0, Math.min(r.x, size.w - w)),
      y: Math.max(0, Math.min(r.y, size.h - h)),
    };
  };

  const down = (mode: string) => (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { mode, sx: e.clientX, sy: e.clientY, start: rect };
  };

  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || !size) return;
    const dx = e.clientX - d.sx;
    const dy = e.clientY - d.sy;
    const s = d.start;
    if (d.mode === "move") {
      setRect(clamp({ ...s, x: s.x + dx, y: s.y + dy }));
      return;
    }
    let { x, y, w, h } = s;
    if (d.mode.includes("e")) w = s.w + dx;
    if (d.mode.includes("s")) h = s.h + dy;
    if (d.mode.includes("w")) {
      w = s.w - dx;
      x = s.x + dx;
    }
    if (d.mode.includes("n")) {
      h = s.h - dy;
      y = s.y + dy;
    }
    if (ratio) {
      if (d.mode.includes("e") || d.mode.includes("w")) h = w / ratio;
      else w = h * ratio;
      if (d.mode.includes("n")) y = s.y + s.h - h;
      if (d.mode.includes("w")) x = s.x + s.w - w;
    }
    setRect(clamp({ x, y, w, h }));
  };

  const up = () => {
    drag.current = null;
  };

  const handle = (mode: string, style: React.CSSProperties) => (
    <div
      key={mode}
      onPointerDown={down(mode)}
      style={{
        position: "absolute",
        width: 14,
        height: 14,
        background: "#fff",
        border: "2px solid #054bab",
        borderRadius: 3,
        touchAction: "none",
        ...style,
      }}
    />
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-muted-foreground">Crop shape:</span>
        {ASPECTS.map((a) => (
          <button
            key={a.value}
            type="button"
            onClick={() => setAspect(a.value)}
            className={`rounded-md border px-2 py-1 ${aspect === a.value ? "bg-primary text-primary-foreground" : "bg-background"}`}
          >
            {a.label}
          </button>
        ))}
        <button
          type="button"
          className="rounded-md border px-2 py-1"
          onClick={() => size && setRect({ x: 0, y: 0, w: size.w, h: size.h })}
        >
          Reset
        </button>
      </div>
      <div
        className="relative mx-auto select-none"
        style={{
          width: size?.w,
          height: size?.h,
          background:
            "repeating-conic-gradient(#e5e7eb 0% 25%, #fff 0% 50%) 50% / 16px 16px",
        }}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={imgRef}
          src={src}
          alt="Logo to crop"
          crossOrigin="anonymous"
          onLoad={onLoad}
          draggable={false}
          style={{ display: "block", width: size?.w, height: size?.h, maxWidth: "none" }}
        />
        {size && (
          <>
            <div
              onPointerDown={down("move")}
              style={{
                position: "absolute",
                left: rect.x,
                top: rect.y,
                width: rect.w,
                height: rect.h,
                border: "2px solid #054bab",
                boxShadow: "0 0 0 9999px rgba(0,0,0,0.45)",
                cursor: "move",
                touchAction: "none",
              }}
            />
            {handle("nw", { left: rect.x - 7, top: rect.y - 7, cursor: "nwse-resize" })}
            {handle("ne", { left: rect.x + rect.w - 7, top: rect.y - 7, cursor: "nesw-resize" })}
            {handle("sw", { left: rect.x - 7, top: rect.y + rect.h - 7, cursor: "nesw-resize" })}
            {handle("se", { left: rect.x + rect.w - 7, top: rect.y + rect.h - 7, cursor: "nwse-resize" })}
          </>
        )}
      </div>
    </div>
  );
}
