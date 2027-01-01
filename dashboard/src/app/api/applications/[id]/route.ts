import { NextRequest, NextResponse } from "next/server";
import clientPromise, { getDb } from "@/lib/mongodb";
import { ObjectId } from "mongodb";
import { requireRole } from "@/lib/require-auth";
import { isApplicationStatus } from "@/lib/application-status";
import { deleteResume } from "@/lib/application-resume";
import { deleteOnboarding, isAnythingSigned } from "@/lib/application-onboarding";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = requireRole(request, ["admin", "staff"]);
  if (auth.error) return auth.error;
  try {
    const { id } = await params;
    const body = await request.json();
    if (!isApplicationStatus(body.status)) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }
    const db = await getDb();

    const result = await db
      .collection("applications")
      .updateOne(
        { _id: new ObjectId(id) },
        { $set: { status: body.status, updatedAt: new Date().toISOString() } },
      );

    if (result.matchedCount === 0) {
      return NextResponse.json(
        { error: "Application not found" },
        { status: 404 },
      );
    }

    return NextResponse.json({
      message: "Application status updated successfully",
    });
  } catch (error) {
    console.error("Error updating application:", error);
    return NextResponse.json(
      { error: "Failed to update application" },
      { status: 500 },
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = requireRole(request, ["admin", "staff"]);
  if (auth.error) return auth.error;
  try {
    const { id } = await params;
    const db = await getDb();
    if (await isAnythingSigned(id)) {
      return NextResponse.json({ error: "This candidate has signed papers, so the application cannot be deleted." }, { status: 409 });
    }

    const result = await db.collection("applications").deleteOne({
      _id: new ObjectId(id),
    });

    if (result.deletedCount === 0) {
      return NextResponse.json(
        { error: "Application not found" },
        { status: 404 },
      );
    }

    await deleteResume(db, new ObjectId(id));
    await deleteOnboarding(id);

    return NextResponse.json({ message: "Application deleted successfully" });
  } catch (error) {
    console.error("Error deleting application:", error);
    return NextResponse.json(
      { error: "Failed to delete application" },
      { status: 500 },
    );
  }
}
