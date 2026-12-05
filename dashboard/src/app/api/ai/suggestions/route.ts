import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ai } from "@/ai/genkit";
import { requireRole } from "@/lib/require-auth";

const SuggestionSchema = z.object({
  kind: z.enum(["proposal", "follow_up"]),
  context: z.string().trim().min(10).max(8000),
  tone: z.enum(["professional", "friendly", "concise"]).default("professional"),
});

export async function POST(request: NextRequest) {
  const auth = requireRole(request, ["admin", "sales", "staff"]);
  if (auth.error) return auth.error;
  const parsed = SuggestionSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid suggestion request", details: parsed.error.flatten() }, { status: 400 });
  }
  const prompt = parsed.data.kind === "proposal"
    ? `Draft a clear, value-focused proposal from this context. Use sections: Executive Summary, Scope, Deliverables, Timeline, and Commercials. Keep it ${parsed.data.tone}. Context:\n${parsed.data.context}`
    : `Draft a concise sales follow-up from this context. Keep it ${parsed.data.tone}, include a clear next step, and avoid unsupported claims. Context:\n${parsed.data.context}`;
  try {
    const response = await ai.generate({ prompt });
    return NextResponse.json({ text: response.text });
  } catch (error: any) {
    console.error("AI suggestion failed:", error);
    return NextResponse.json({ error: "AI suggestion service unavailable" }, { status: 503 });
  }
}
