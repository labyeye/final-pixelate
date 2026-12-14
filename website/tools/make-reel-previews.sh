# Usage: put downloaded reels as <instagram-code>.mp4 in one folder, then:
#   bash tools/make-reel-previews.sh /path/to/folder
# Writes small muted 6s previews to assets/reels/ (what the website plays).
out="$(dirname "$0")/../assets/reels"
for f in "$1"/*.mp4; do
  ffmpeg -y -loglevel error -i "$f" -t 6 -an -vf scale=360:-2 -c:v libx264 -crf 28 -pix_fmt yuv420p -movflags +faststart "$out/$(basename "$f")"
done
