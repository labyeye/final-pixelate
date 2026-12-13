import { NextRequest, NextResponse } from "next/server";
import { readBrandGuidePdf } from "@/lib/brand-guide-storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function POST(req: NextRequest) {
  const internalSecret = process.env.INTERNAL_API_SECRET;
  if (internalSecret) {
    const header = req.headers.get("x-internal-secret");
    if (header !== internalSecret) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const accessToken = process.env.META_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const apiVersion = process.env.WHATSAPP_API_VERSION ?? "v21.0";

  if (!accessToken || !phoneNumberId) {
    console.error(
      "[WhatsApp Media] Missing META_ACCESS_TOKEN or WHATSAPP_PHONE_NUMBER_ID",
    );
    return NextResponse.json(
      { error: "Server misconfiguration." },
      { status: 500 },
    );
  }

  let fileBuffer: ArrayBuffer | Buffer;
  let rawFilename = "document.pdf";

  const contentType = req.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    let body: any;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
    }
    const pdfUrl = typeof body?.pdfUrl === "string" ? body.pdfUrl : "";
    if (!pdfUrl) {
      return NextResponse.json(
        { error: "pdfUrl is required." },
        { status: 400 },
      );
    }
    const stored = await readBrandGuidePdf(pdfUrl);
    if (!stored) {
      return NextResponse.json(
        { error: "Stored PDF not found on server." },
        { status: 404 },
      );
    }
    fileBuffer = stored.buffer;
    rawFilename =
      typeof body?.filename === "string" && body.filename.trim()
        ? body.filename.trim()
        : stored.filename;
  } else {
    let formData: FormData;
    try {
      formData = await req.formData();
    } catch {
      return NextResponse.json(
        { error: "Invalid multipart form data." },
        { status: 400 },
      );
    }

    const file = formData.get("file") as File | null;
    if (!file) {
      return NextResponse.json(
        { error: 'Form field "file" is required.' },
        { status: 400 },
      );
    }

    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      return NextResponse.json(
        {
          error: `Invalid file type "${file.type}". Only application/pdf is accepted.`,
        },
        { status: 400 },
      );
    }

    fileBuffer = await file.arrayBuffer();
    rawFilename = file.name || "invoice.pdf";
  }

  const byteLen =
    fileBuffer instanceof Buffer ? fileBuffer.length : fileBuffer.byteLength;
  const MAX_BYTES = 100 * 1024 * 1024;
  if (byteLen > MAX_BYTES) {
    return NextResponse.json(
      { error: "File too large. Maximum size is 100 MB." },
      { status: 400 },
    );
  }

  const pdfBytes = Uint8Array.from(
    fileBuffer instanceof ArrayBuffer ? new Uint8Array(fileBuffer) : fileBuffer,
  );
  const pdfBlob = new Blob([pdfBytes], { type: "application/pdf" });
  const safeFilename = rawFilename.replace(/[^a-zA-Z0-9.\-_]/g, "_");

  console.info(
    `[WhatsApp Media] Uploading: ${safeFilename}, size: ${(byteLen / 1024).toFixed(1)} KB`,
  );

  const waForm = new FormData();
  waForm.append("file", pdfBlob, safeFilename);
  waForm.append("type", "application/pdf");
  waForm.append("messaging_product", "whatsapp");

  const endpoint = `https://graph.facebook.com/${apiVersion}/${phoneNumberId}/media`;

  let waResponse: Response;
  try {
    waResponse = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      body: waForm,
    });
  } catch (networkErr: any) {
    console.error("[WhatsApp Media] Network error:", networkErr);
    return NextResponse.json(
      { error: "Network error while uploading to WhatsApp. Try again." },
      { status: 502 },
    );
  }

  const waJson = await waResponse.json().catch(() => ({}));

  if (!waResponse.ok) {
    const errDetail = (waJson as any)?.error ?? {};
    console.error(
      `[WhatsApp Media] Upload failed — HTTP ${waResponse.status}, ` +
        `code: ${errDetail?.code}, fbtrace_id: ${errDetail?.fbtrace_id}:`,
      JSON.stringify(waJson, null, 2),
    );
    return NextResponse.json(
      {
        error: errDetail?.message ?? "WhatsApp media upload failed.",
        code: errDetail?.code,
        fbtrace_id: errDetail?.fbtrace_id,
        detail: errDetail,
      },
      { status: waResponse.status >= 500 ? 502 : 422 },
    );
  }

  const mediaId = (waJson as any)?.id;
  if (!mediaId) {
    console.error("[WhatsApp Media] No media id in response:", waJson);
    return NextResponse.json(
      { error: "WhatsApp returned no media_id. Inspect the full response." },
      { status: 502 },
    );
  }

  console.info(
    `[WhatsApp Media] Uploaded OK — mediaId: ${mediaId}, filename: ${safeFilename}`,
  );

  return NextResponse.json({ mediaId });
}

export async function GET() {
  return NextResponse.json({ error: "Method not allowed." }, { status: 405 });
}
