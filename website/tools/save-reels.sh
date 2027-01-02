# Renews the spare reels list (assets/reels/reels.json + photos) from the live one.
# The website shows it only when the backend is slow or down. Needs ffmpeg.
# Usage: bash tools/save-reels.sh
set -e
cd "$(dirname "$0")/../assets/reels"
python3 - <<'PY'
import glob, hashlib, json, os, subprocess, tempfile
def get(url): return subprocess.run(["curl", "-sfL", "--retry", "2", "-m", "60", url], check=True, capture_output=True).stdout
docs = json.loads(get("https://backend.pixelatenest.com/api/public/media/reels"))
assert docs, "empty list: nothing changed"
tmp = tempfile.mkdtemp(dir=".")
out = []
for d in docs:
    row = {k: d[k] for k in ("_id", "category", "brandName", "createdAt") if k in d}
    for key, mark in (("entries", "e"), ("cinematicEntries", "c")):
        row[key] = []
        for n, e in enumerate(d.get(key) or [], 1):
            item = {k: e[k] for k in ("brandName", "link", "youtubeLink") if e.get(k)}
            src = e.get("thumbnailBase64") or e.get("thumbnail")
            if src:
                name = f"{d['_id'][-8:]}-{mark}{n}.webp"
                open(f"{tmp}/in", "wb").write(get(src))
                subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", f"{tmp}/in", "-frames:v", "1", "-vf", "scale='min(480,iw)':-2", "-quality", "80", f"{tmp}/{name}"], check=True)
                v = hashlib.sha1(open(f"{tmp}/{name}", "rb").read()).hexdigest()[:8]  # new photo, new link
                item["thumbnail"] = f"/assets/reels/{name}?v={v}"
            row[key].append(item)
    out.append(row)
os.remove(f"{tmp}/in")
for f in glob.glob("*.webp"): os.remove(f)
for f in os.listdir(tmp): os.rename(f"{tmp}/{f}", f)
os.rmdir(tmp)
json.dump(out, open("reels.json", "w"), ensure_ascii=False, separators=(",", ":"))
print(len(out), "groups saved")
PY
