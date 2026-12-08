"""City photos for pages/locations.html cards.

Downloads each city's free-licensed Wikipedia lead image to assets/images/cities/<state>--<city>.webp,
adds the <img> to its card and writes pages/image-credits.html. Safe to re-run.
Wrong/ugly photo? Overwrite that .webp with your own (and drop its entry in credits.json).
"""
import html, io, json, os, re, sys, threading, time, urllib.error, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageOps

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = os.path.join(ROOT, "pages/locations.html")
OUT = os.path.join(ROOT, "assets/images/cities")
CREDITS = os.path.join(OUT, "credits.json")
CARD = re.compile(r'(<a\s+href="\.\./states/([^/"]+)/([^/"]+)\.html"\s+class="city-card"[^>]*>)(\s*(?:<img[^>]*>)?\s*)(<h3 class="city-title">(.*?)</h3>)', re.S)
# wrong-place matches seen on review
BLOCK = {'bihar--aurangabad', 'delhi--saket', 'delhi--dwarka', 'haryana--rohtak'}
NOT_PHOTO = re.compile(r"station|railway|junction|portrait|signboard|poster|document|stamp|coin|school|college|meeting|minister", re.I)
# only junk results for these (people, insects, signs); add a photo by hand
NO_AUTO = {'assam--dibrugarh', 'bihar--araria', 'bihar--banka', 'bihar--jehanabad', 'bihar--hajipur', 'gujarat--botad', 'haryana--bhiwani', 'jharkhand--chaibasa', 'jharkhand--medininagar', 'karnataka--tumakuru', 'odisha--berhampur', 'tripura--belonia', 'tripura--kailashahar', 'uttar-pradesh--noida', 'west-bengal--jalpaiguri'}
SKIP = re.compile(r"map|locator|location|\.svg|seal|logo|emblem|flag|district", re.I)


def get(url):
    for wait in (0, 5, 20, 60):
        time.sleep(wait)
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "city-card-images/1.0"})
            return urllib.request.urlopen(req, timeout=30).read()
        except urllib.error.HTTPError as e:
            if e.code != 429:
                raise
    raise RuntimeError("rate limited")


def api(host, **params):
    params.update(action="query", format="json", formatversion=2)
    return json.loads(get(f"https://{host}/w/api.php?" + urllib.parse.urlencode(params))).get("query", {})


LANDMARK = re.compile(r"\b(temple|fort|palace|monument|memorial|mosque|masjid|church|cathedral|basilica|gurdwara|monastery|stupa|tomb|mausoleum|dargah|shrine|caves?|stepwell|minar|gate|waterfall|falls|lake|beach|dam)\b", re.I)
NOT_LANDMARK = re.compile(r"station|school|college|university|hospital|constituency|village|town|suburb|neighbou?rhood|district|company|airport|stadium|film|battle|siege", re.I)


def monument_image(lat, lon, used):
    """Best-known landmark within 10 km (article length stands in for fame) -> (thumb_url, file_name)."""
    q = api("en.wikipedia.org", generator="geosearch", ggscoord=f"{lat}|{lon}", ggsradius=10000, ggslimit=50,
            prop="pageimages|description|info", piprop="thumbnail|name", pithumbsize=960, pilicense="free", pilimit=50)
    for p in sorted(q.get("pages", []), key=lambda p: -p.get("length", 0)):
        text = p["title"] + " " + p.get("description", "")
        img = p.get("pageimage")
        if (img and p.get("thumbnail") and img not in used and LANDMARK.search(text)
                and not NOT_LANDMARK.search(text) and not SKIP.search(img)):
            return p["thumbnail"]["source"], img


def commons(used, name, **params):
    """First unused free photo from a Commons file query -> (thumb_url, file_name)."""
    q = api("commons.wikimedia.org", prop="imageinfo", iiprop="url|size|mime", iiurlwidth=960, **params)
    pages = sorted(q.get("pages", []), key=lambda p: (not LANDMARK.search(p["title"]), p.get("index", 0)))
    for p in pages:
        f = p["title"][5:].replace(" ", "_")
        i = (p.get("imageinfo") or [{}])[0]
        if (i.get("mime") == "image/jpeg" and i.get("width", 0) >= 640 and f not in used
                and not SKIP.search(f) and not NOT_PHOTO.search(f)
                and (not name or name.lower().replace(" ", "_") in f.lower())):
            return i["thumburl"], f


def fallback(name, st, used):
    """For places whose article has no photo: Commons by name, then photos taken near its coordinates."""
    hit = commons(used, name, generator="search", gsrsearch=f"{name} {st} filetype:bitmap", gsrnamespace=6, gsrlimit=30)
    if hit:
        return hit
    for t in (f"{name}, {st}", name, f"{name} district"):
        p = api("en.wikipedia.org", titles=t, redirects=1, prop="coordinates").get("pages", [{}])[0]
        c = (p.get("coordinates") or [{}])[0]
        if 6 < c.get("lat", 0) < 37 and 68 < c.get("lon", 0) < 98:
            return commons(used, None, generator="geosearch", ggscoord=f"{c['lat']}|{c['lon']}",
                           ggsradius=10000, ggsnamespace=6, ggslimit=50)


def lead_image(titles, used):
    """Famous landmark near the first title that is a place inside India, else that article's own photo."""
    for t in titles:
        q = api("en.wikipedia.org", titles=t, redirects=1, prop="pageimages|coordinates",
                piprop="thumbnail|name", pithumbsize=960, pilicense="free")
        p = q.get("pages", [{}])[0]
        c = (p.get("coordinates") or [{}])[0]
        # the India box stops "Along", "Roing" etc. matching unrelated articles
        if not (6 < c.get("lat", 0) < 37 and 68 < c.get("lon", 0) < 98):
            continue
        hit = monument_image(c["lat"], c["lon"], used)
        if hit:
            return hit
        if p.get("thumbnail") and not SKIP.search(p["pageimage"]):
            return p["thumbnail"]["source"], p["pageimage"]


def credit(name):
    q = api("commons.wikimedia.org", titles="File:" + name, prop="imageinfo", iiprop="extmetadata|url")
    info = (q.get("pages", [{}])[0].get("imageinfo") or [{}])[0]
    meta = info.get("extmetadata", {})
    val = lambda k: re.sub(r"<[^>]+>", "", meta.get(k, {}).get("value", "")).strip()
    return {"author": html.unescape(val("Artist")), "license": val("LicenseShortName"),
            "source": info.get("descriptionurl", "https://en.wikipedia.org/wiki/File:" + urllib.parse.quote(name))}


def main():
    os.makedirs(OUT, exist_ok=True)
    credits = json.load(open(CREDITS, encoding="utf-8")) if os.path.exists(CREDITS) else {}
    page = open(PAGE, encoding="utf-8", newline="").read()
    cards = CARD.findall(page)
    assert cards, "no city cards found"
    missing = []
    used = {v.get("file") for v in credits.values()}
    lock = threading.Lock()

    def fetch(item):
        i, (_, state, city, _, _, name) = item
        key = f"{state}--{city}"
        path = os.path.join(OUT, key + ".webp")
        if key in NO_AUTO or credits.get(key, {}).get("v") == 2:
            return
        name = html.unescape(name.strip())
        st = state.replace("-", " ").title().replace(" And ", " and ")
        try:
            have = os.path.exists(path)
            # blocked keys match a same-named place elsewhere, so only the state-qualified search is trusted
            hit = None if key in BLOCK else lead_image([f"{name}, {st}", name, f"{name}, India"], used)
            hit = hit or (None if have else fallback(name, st, used))
            if not hit or (have and credits.get(key, {}).get("file") == hit[1]):
                if not have:
                    missing.append(key)
                return
            img = Image.open(io.BytesIO(get(hit[0]))).convert("RGB")
            ImageOps.fit(img, (480, 640), Image.LANCZOS).save(path, "WEBP", quality=72, method=6)
            used.add(hit[1])
            info = dict(credit(hit[1]), file=hit[1], v=2)
            with lock:
                credits[key] = info
                json.dump(credits, open(CREDITS, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
            print(i, len(cards), key, flush=True)
        except Exception as e:
            missing.append(key)
            print("FAIL", key, e, flush=True)

    with ThreadPoolExecutor(2) as pool:
        # --link: no downloading, just re-link the page and rebuild the credits
        if "--link" not in sys.argv:
            list(pool.map(fetch, enumerate(cards, 1)))

    def add_img(m):
        a, state, city, _, h3, name = m.groups()
        a = re.sub(r'\s+style="padding: 18px"', "", a)
        img = ""
        if os.path.exists(os.path.join(OUT, f"{state}--{city}.webp")):
            img = (f'<img src="../assets/images/cities/{state}--{city}.webp" alt="{name.strip()}" '
                   'width="480" height="640" loading="lazy" decoding="async">')
        return a + img + h3

    page = CARD.sub(add_img, page)
    if "image-credits.html" not in page:
        page = page.replace("<!-- city-links:end -->",
                            '<!-- city-links:end -->\n          <a href="image-credits.html" class="city-credits">Photo credits</a>', 1)
    open(PAGE, "w", encoding="utf-8", newline="").write(page)

    e = html.escape
    rows = "\n".join(f'<li>{e(k.split("--")[1].replace("-", " ").title())}: <a href="{e(v["source"])}" rel="nofollow">'
                     f'{e(v["author"] or "Wikimedia Commons")}</a>, {e(v["license"])}</li>' for k, v in sorted(credits.items()))
    open(os.path.join(ROOT, "pages/image-credits.html"), "w", encoding="utf-8").write(
        '<!doctype html>\n<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">\n'
        '<meta name="robots" content="noindex"><title>Photo credits | Pixelate Nest</title>\n'
        '<body style="font-family:sans-serif;max-width:800px;margin:auto;padding:20px"><h1>Photo credits</h1>\n'
        '<p>City photos are from Wikimedia, cropped and resized. <a href="locations.html">Back to locations</a></p>\n'
        f"<ul>\n{rows}\n</ul>\n")
    print(f"cards {len(cards)}, with photo {page.count(chr(60) + 'img src=\"../assets/images/cities')}")
    print("\n".join(missing))


if __name__ == "__main__":
    main()
