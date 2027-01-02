import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/require-auth";
import {
  cancelExit, ExitError, ExitSchema, findExit, finishExit, hrView, reviewItem, saveExit, sendExitLink, setAccess, type Offboarding,
} from "@/lib/offboarding";

type Ctx = { params: Promise<{ id: string }> };
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** Admin check, the record and the error answers in one place. A failed email does not undo what was saved. */
async function handle(request: NextRequest, { params }: Ctx, act?: (r: Offboarding, by: any, body: any) => Promise<unknown>) {
  const auth = requireRole(request, ["admin"]);
  if (auth.error) return auth.error;
  try {
    const { id } = await params;
    const record = await findExit(id);
    if (!record) return bad("Not found", 404);
    let mailError: string | undefined;
    if (act) {
      const body = request.method === "DELETE" ? {} : (await request.json().catch(() => null)) ?? {};
      await act(record, auth.decoded, body).catch((e) => {
        if (e instanceof ExitError) throw e;
        console.error("[offboarding]", e);
        mailError = `Something did not work, most likely the email: ${e.message}`;
      });
    }
    const now = await findExit(id);
    return NextResponse.json({ exit: now && (await hrView(now)), mailError }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (e) {
    if (e instanceof ExitError) return bad(e.message, e.status);
    console.error("[offboarding]", e);
    return bad("Something went wrong. Please try again.", 500);
  }
}

export const GET = (request: NextRequest, ctx: Ctx) => handle(request, ctx);

/** Changes the details, the questions or the handover list. */
export const PUT = (request: NextRequest, ctx: Ctx) =>
  handle(request, ctx, async (r, _by, body) => {
    const parsed = ExitSchema.safeParse(body);
    if (!parsed.success) throw new ExitError(`Please check: ${parsed.error.issues[0]?.path.at(-1) ?? "form"}`);
    await saveExit(parsed.data, String(r._id));
  });

// PATCH { key, action: "approve" | "reject", reason } | { access: "open" | "close" } | { resend: true } | { finish: true, letter, praise }
export const PATCH = (request: NextRequest, ctx: Ctx) =>
  handle(request, ctx, async (r, by, body) => {
    if (body.resend) return sendExitLink(r);
    if (body.access === "open" || body.access === "close") return setAccess(r, body.access === "open", by);
    if (body.finish) return finishExit(r, { letter: body.letter === true, praise: String(body.praise ?? "").trim().slice(0, 600) }, by);
    if (body.action === "approve" || body.action === "reject") {
      const why = String(body.reason ?? "").trim().slice(0, 300);
      if (body.action === "reject" && !why) throw new ExitError("Please write what is missing.");
      return reviewItem(r, String(body.key), body.action === "approve", why);
    }
    throw new ExitError("Unknown action");
  });

export const DELETE = (request: NextRequest, ctx: Ctx) => handle(request, ctx, (r, by) => cancelExit(r, by));
