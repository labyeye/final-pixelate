import { getMediaImage, isMediaName } from "@/lib/media-cache";

/** Photos stored inside reels, blogs and photos. The link changes when the photo changes, so browsers keep it. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ collection: string; id: string; path: string[] }> },
) {
  const { collection, id, path } = await params;
  try {
    const image = isMediaName(collection) ? await getMediaImage(collection, id, path) : null;
    if (!image) return new Response("Not found", { status: 404 });
    return new Response(new Uint8Array(image.body), {
      headers: {
        "Content-Type": image.type,
        "Cache-Control": "public, max-age=31536000, immutable",
        "Access-Control-Allow-Origin": "*",
        "X-Content-Type-Options": "nosniff",
        // An SVG opened on its own must not run scripts on this domain.
        "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
      },
    });
  } catch {
    return new Response("Image is not available right now", { status: 503 });
  }
}
