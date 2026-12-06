import { NextResponse } from "next/server";
import sharp from "sharp";
import { Binary } from "mongodb";
import { getCollection } from "@/lib/services";
import { requireAuth } from "@/lib/require-auth";

export async function POST(request: Request) {
  const auth = requireAuth(request);
  if (auth.error) return auth.error;

  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }
    if (!file.type.startsWith("image/")) {
      return NextResponse.json({ error: "File must be an image" }, { status: 400 });
    }
    if (file.size > 15 * 1024 * 1024) {
      return NextResponse.json({ error: "Image must be under 15MB" }, { status: 400 });
    }

    const webp = await sharp(Buffer.from(await file.arrayBuffer()))
      .rotate() // respect EXIF orientation from phone photos
      .resize({ width: 1200, height: 1200, fit: "cover", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();

    const images = await getCollection("teamImages");
    const result = await images.insertOne({
      data: new Binary(webp),
      contentType: "image/webp",
      createdAt: new Date(),
    });

    return NextResponse.json({
      success: true,
      url: `/api/public/team-images/${result.insertedId.toString()}`,
    });
  } catch (error: any) {
    console.error("Team image upload error:", error);
    return NextResponse.json(
      { error: error.message || "Upload failed" },
      { status: 500 },
    );
  }
}
