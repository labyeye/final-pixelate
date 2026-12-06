import { NextResponse } from "next/server";
import { Binary, ObjectId } from "mongodb";
import { getCollection } from "@/lib/services";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Image not found" }, { status: 404 });
  }

  try {
    const images = await getCollection("teamImages");
    const image = await images.findOne({ _id: new ObjectId(id) });
    if (!image || !(image.data instanceof Binary)) {
      return NextResponse.json({ error: "Image not found" }, { status: 404 });
    }

    return new NextResponse(Buffer.from(image.data.value()), {
      headers: {
        "Content-Type": image.contentType || "image/webp",
        "Cache-Control": "public, max-age=31536000, immutable",
        "Access-Control-Allow-Origin": "*",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Team image retrieval error:", error);
    return NextResponse.json(
      { error: "Failed to load team image" },
      { status: 500 },
    );
  }
}
