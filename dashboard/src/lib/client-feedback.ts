import { getDb } from "@/lib/mongodb";
import { ObjectId } from "mongodb";
import { tellClient } from "@/lib/wa-text";
import type { FeedbackFor } from "@/lib/wa-log";

/** Must match the quick-reply buttons of the "feedback_request" template word for word. */
export const FEEDBACK_BUTTONS = ["Excellent", "Good", "Needs improvement"];
const SCORE: Record<string, number> = { Excellent: 5, Good: 4, "Needs improvement": 2 };

/** Ask the client to rate something with one tap. Returns false when nothing was sent. Never throws. */
export async function askFeedback(f: FeedbackFor): Promise<boolean> {
  if (!f.clientId) return false;
  return tellClient(
    f.clientId,
    `Thank you for choosing Pixelate Nest 🙏\n\nHow was your experience with ${f.about}? Please tap one option below.\n\n— Pixelate Nest`,
    "feedback_request",
    [f.about],
    { buttons: FEEDBACK_BUTTONS, feedbackFor: f },
  ).catch((e) => (console.error("[feedback] request failed:", e), false));
}

/** Client tapped a rating: save it once, thank them, and alert the admins when it is a bad one. */
export async function handleFeedbackReply(from: string, buttonText: string, repliedTo: string) {
  const rating = FEEDBACK_BUTTONS.find((b) => b.toLowerCase() === buttonText.trim().toLowerCase());
  if (!rating) return;
  const db = await getDb();
  const sent: any = await db.collection("whatsapp_messages").findOne({ messageId: repliedTo });
  const f: FeedbackFor | undefined = sent?.feedbackFor;
  if (!f) return;

  // first answer wins: a second tap, or Meta retrying the webhook, changes nothing
  const res = await db.collection("client_feedback").updateOne(
    { messageId: repliedTo },
    { $setOnInsert: { ...f, messageId: repliedTo, clientName: sent.contactName || "", phone: from, rating, score: SCORE[rating], createdAt: new Date() } },
    { upsert: true },
  );
  if (!res.upsertedCount) return;
  if (f.kind === "booking" && ObjectId.isValid(f.refId))
    await db.collection("bookings").updateOne({ _id: new ObjectId(f.refId) }, { $set: { feedback: rating } });

  const bad = SCORE[rating] < 3;
  if (bad) {
    const admins = await db.collection("users").find({ role: "admin" }).project({ _id: 1 }).toArray();
    if (admins.length)
      await db.collection("notifications").insertMany(
        admins.map((a) => ({ userId: String(a._id), type: "client_feedback", title: `${sent.contactName || from} was not happy`, body: `"${rating}" for ${f.about}. Please call them.`, readAt: null, createdAt: new Date() })),
      );
  }
  await tellClient(
    f.clientId,
    bad
      ? "We are sorry it was not up to the mark. Please reply here and tell us what went wrong. We will set it right.\n\n— Pixelate Nest"
      : "Thank you for your feedback! 🙏 It means a lot to our team.\n\n— Pixelate Nest",
  );
}
