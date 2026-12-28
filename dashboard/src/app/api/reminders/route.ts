import { NextResponse } from "next/server";
import { requireRole } from "@/lib/require-auth";
import { dueReminders, remindersOn, setRemindersOn } from "@/lib/reminders";

/** The switch, and who would get a message if the job ran now. */
export async function GET(request: Request) {
  const auth = requireRole(request as any, ["admin"]);
  if (auth.error) return auth.error;
  const [enabled, due] = await Promise.all([remindersOn(), dueReminders()]);
  return NextResponse.json({ enabled, due: due.map(({ key, kind, name, text }) => ({ key, kind, name, text })) });
}

export async function PUT(request: Request) {
  const auth = requireRole(request as any, ["admin"]);
  if (auth.error) return auth.error;
  const { enabled } = await request.json().catch(() => ({}));
  if (typeof enabled !== "boolean") return NextResponse.json({ error: "enabled must be true or false" }, { status: 400 });
  await setRemindersOn(enabled);
  return NextResponse.json({ enabled });
}
