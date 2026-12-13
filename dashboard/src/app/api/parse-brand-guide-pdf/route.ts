import { requireAuth } from "@/lib/require-auth";
import { NextRequest, NextResponse } from "next/server";
import { ai } from "@/ai/genkit";
import { readBrandGuidePdf } from "@/lib/brand-guide-storage";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

const MAX_PDF_BYTES = 50 * 1024 * 1024;
const INLINE_THRESHOLD_BYTES = 15 * 1024 * 1024;

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function OPTIONS() {
  return new NextResponse(null, { headers: CORS });
}

function getGeminiApiKey(): string {
  return (
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    process.env.GOOGLE_GENAI_API_KEY ||
    ""
  );
}

async function uploadToGeminiFilesApi(
  buffer: Buffer,
  displayName: string,
  apiKey: string,
): Promise<{ uri: string; name: string }> {
  const startRes = await fetch(
    `https://generativelanguage.googleapis.com/upload/v1beta/files?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: {
        "X-Goog-Upload-Protocol": "resumable",
        "X-Goog-Upload-Command": "start",
        "X-Goog-Upload-Header-Content-Length": String(buffer.length),
        "X-Goog-Upload-Header-Content-Type": "application/pdf",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ file: { display_name: displayName } }),
    },
  );

  if (!startRes.ok) {
    const errText = await startRes.text().catch(() => "");
    throw new Error(`Gemini Files API start failed (${startRes.status}): ${errText.slice(0, 200)}`);
  }

  const uploadUrl = startRes.headers.get("x-goog-upload-url");
  if (!uploadUrl) {
    throw new Error("Gemini Files API did not return an upload URL.");
  }

  const uploadRes = await fetch(uploadUrl, {
    method: "POST",
    headers: {
      "Content-Length": String(buffer.length),
      "X-Goog-Upload-Offset": "0",
      "X-Goog-Upload-Command": "upload, finalize",
    },
    body: new Uint8Array(buffer),
  });

  if (!uploadRes.ok) {
    const errText = await uploadRes.text().catch(() => "");
    throw new Error(`Gemini Files API upload failed (${uploadRes.status}): ${errText.slice(0, 200)}`);
  }

  const uploaded = (await uploadRes.json()) as {
    file?: { uri?: string; name?: string; state?: string };
  };
  let fileInfo = uploaded?.file;
  if (!fileInfo?.uri || !fileInfo?.name) {
    throw new Error("Gemini Files API returned incomplete file metadata.");
  }

  // Wait until file is ACTIVE if Gemini marks it PROCESSING
  for (let i = 0; i < 15 && fileInfo?.state === "PROCESSING"; i++) {
    await new Promise((r) => setTimeout(r, 1000));
    const pollRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/${fileInfo.name}?key=${encodeURIComponent(apiKey)}`,
    );
    if (pollRes.ok) {
      const polled = await pollRes.json();
      fileInfo = (polled?.file ?? polled) as typeof fileInfo;
    }
  }

  if (fileInfo?.state === "FAILED") {
    throw new Error("Gemini failed to process the uploaded PDF.");
  }

  return { uri: fileInfo.uri!, name: fileInfo.name! };
}

async function deleteGeminiFile(fileName: string, apiKey: string): Promise<void> {
  try {
    await fetch(
      `https://generativelanguage.googleapis.com/v1beta/${fileName}?key=${encodeURIComponent(apiKey)}`,
      { method: "DELETE" },
    );
  } catch {
    // non-fatal cleanup
  }
}

export async function POST(req: NextRequest) {
  const auth = requireAuth(req);
  if (auth.error) return auth.error;
  let uploadedGeminiFile: { uri: string; name: string } | null = null;
  const apiKey = getGeminiApiKey();

  try {
    const body = await req.json();
    const pdfUrl = typeof body?.pdfUrl === "string" ? body.pdfUrl : "";
    const rawBase64 = typeof body?.pdfBase64 === "string" ? body.pdfBase64 : "";

    let pdfBuffer: Buffer | null = null;
    let filename = "brand-guide.pdf";

    if (pdfUrl) {
      const stored = await readBrandGuidePdf(pdfUrl);
      if (!stored) {
        return NextResponse.json(
          { error: "Uploaded PDF could not be read from storage." },
          { status: 404, headers: CORS },
        );
      }
      pdfBuffer = stored.buffer;
      filename = stored.filename;
    } else if (rawBase64) {
      pdfBuffer = Buffer.from(rawBase64, "base64");
    }

    if (!pdfBuffer || pdfBuffer.length === 0) {
      return NextResponse.json(
        { error: "pdfUrl or pdfBase64 is required" },
        { status: 400, headers: CORS },
      );
    }

    if (pdfBuffer.length > MAX_PDF_BYTES) {
      return NextResponse.json(
        { error: "PDF must be under 50 MB." },
        { status: 413, headers: CORS },
      );
    }

    let mediaUrl: string;
    if (pdfBuffer.length <= INLINE_THRESHOLD_BYTES) {
      mediaUrl = `data:application/pdf;base64,${pdfBuffer.toString("base64")}`;
    } else {
      if (!apiKey) {
        return NextResponse.json(
          { error: "Gemini API key is not configured for large PDFs." },
          { status: 500, headers: CORS },
        );
      }
      uploadedGeminiFile = await uploadToGeminiFilesApi(pdfBuffer, filename, apiKey);
      mediaUrl = uploadedGeminiFile.uri;
    }

    const prompt = `You are a brand identity analyst. Carefully read the attached brand guide PDF and extract the following information. Return ONLY a valid JSON object with these exact keys — no markdown, no explanation, just raw JSON:

{
  "brandName": "string — the brand or company name",
  "primaryColors": ["array of hex codes or color names for primary brand colors, e.g. #044bab or Royal Blue"],
  "secondaryColors": ["array of hex codes or color names for secondary/accent colors"],
  "fonts": ["array of font/typeface names used, e.g. Inter, Playfair Display"],
  "brandVoice": "string — describe the brand tone and voice in 1-3 sentences",
  "notes": "string — any other important brand guidelines, rules, or notes worth capturing"
}

Rules:
- Extract actual hex codes if shown in the PDF (e.g. #FF5733), otherwise use descriptive color names
- If a value is not found, use an empty string or empty array
- Do not invent data — only extract what is explicitly stated in the document
- brandVoice should summarise how the brand communicates (formal, playful, professional, etc.)`;

    const models = ["googleai/gemini-2.5-flash", "googleai/gemini-1.5-flash"];
    let response: any;
    for (const model of models) {
      try {
        response = await ai.generate({
          model,
          prompt: [
            {
              media: {
                contentType: "application/pdf",
                url: mediaUrl,
              },
            },
            { text: prompt },
          ],
        });
        break;
      } catch (err: any) {
        const is503 =
          err?.status === 503 ||
          err?.message?.includes("503") ||
          err?.message?.toLowerCase().includes("unavailable");
        if (is503) {
          continue;
        }
        throw err;
      }
    }
    if (!response) {
      return NextResponse.json(
        { error: "AI service is temporarily unavailable due to high demand. Please try again in a minute." },
        { status: 503, headers: CORS },
      );
    }

    const rawText = response.text.trim();

    const jsonText = rawText
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```\s*$/i, "")
      .trim();

    let extracted: Record<string, any>;
    try {
      extracted = JSON.parse(jsonText);
    } catch {
      console.error("[parse-brand-guide-pdf] JSON parse failed. Raw text:", rawText);
      return NextResponse.json(
        { error: "AI returned unexpected output. Please try again.", raw: rawText },
        { status: 422, headers: CORS },
      );
    }

    return NextResponse.json(
      {
        brandName: extracted.brandName || "",
        primaryColors: Array.isArray(extracted.primaryColors) ? extracted.primaryColors : [],
        secondaryColors: Array.isArray(extracted.secondaryColors) ? extracted.secondaryColors : [],
        fonts: Array.isArray(extracted.fonts) ? extracted.fonts : [],
        brandVoice: extracted.brandVoice || "",
        notes: extracted.notes || "",
      },
      { headers: CORS },
    );
  } catch (err: any) {
    console.error("[parse-brand-guide-pdf] Error:", err);
    return NextResponse.json(
      { error: err.message || "Failed to parse PDF" },
      { status: 500, headers: CORS },
    );
  } finally {
    if (uploadedGeminiFile && apiKey) {
      await deleteGeminiFile(uploadedGeminiFile.name, apiKey);
    }
  }
}
