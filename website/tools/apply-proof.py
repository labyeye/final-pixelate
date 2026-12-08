"""Product pages: drop hero stat/logo strips, put the hub image in the hero, add the .nh-proof section.
Usage (from website/): python tools/apply-proof.py [--dry]   Safe to re-run."""
import glob, re, sys

def convert(s, pre):
    nl = "\r\n" if "\r\n" in s else "\n"
    a = s.index("nh-hero-split")
    end = s.index("</section>", a)
    cut = s.index('<div class="hero-stats-row">', a)
    strips = s[cut:end]
    assert cut < end and "hero-brands-section" in strips and "<section" not in strips, "hero shape"
    stats = re.findall(r'data-target="(\d+)".*?stat-suffix">\s*(.*?)\s*<.*?stat-label">\s*(.*?)\s*</div>', strips, re.S)
    assert len(stats) == 4, "stats"
    m = re.search(r'nh-hs-tag"\s*>\s*(Nest ?\w+)', s)
    brand = m.group(1) if m else "this software"

    head, tail = s[:cut].rstrip(), s[end + len("</section>"):]
    head = re.sub(r"(nh-hs-cta.*?>\s*)Explore Now", r"\1Contact Sales", head, flags=re.S)

    hub = ""
    i = tail.find('<section class="nh-methods-section')
    if i >= 0:
        j = tail.index("</section>", i) + len("</section>")
        block = tail[i:j]
        img = re.search(r'<img[^>]*class="nh-hub-img"[^>]*>', block)
        if img:
            assert "<section" not in block[8:], "nested section"
            rest = tail[:i] + tail[j:]
            assert not re.search(r"nhDashOpen\(", re.sub(r"<!--.*?-->", "", rest, flags=re.S)), "modal used elsewhere"
            tail = rest
            hub = f'{nl}          <div class="nh-hub slide-up">{nl}            <div class="nh-hub-mid">{nl}              {img.group(0)}{nl}            </div>{nl}          </div>'

    close = re.match(r"\s*</div>", tail)
    k = close.end() if close else 0
    cards = "".join(f'''
              <div class="nh-proof-card">
                <div>{n}{x}</div>
                <p>{t}</p>
              </div>''' for n, x, t in stats)
    names = ["Ok Motors", "Abeer Motion Picture", "Flaunt By Nishi", "Skylyf Machinery", "Thryv", "Alfa Motor World", "Bike Builders", "Surat Glass Beads"]
    logos = "".join(f'''
            <li><img src="{pre}assets/images/brands/{n}.webp" alt="{t}" loading="lazy" /></li>''' for n, t in enumerate(names, 1))
    proof = f'''

      <!-- SECTION: Stats + floating brand logos -->
      <section class="nh-proof-wrapper">
        <div class="nh-proof">
          <div class="nh-proof-left slide-left">
            <h2>Trusted by growing businesses</h2>
            <p class="nh-proof-sub">The team behind {brand}, in numbers.</p>
            <div class="nh-proof-cards">{cards}
            </div>
          </div>
          <ul class="nh-proof-bubbles" aria-label="Our clients">{logos}
          </ul>
        </div>
      </section>'''.replace("\n", nl)
    return head + hub + nl + "        </section>" + tail[:k] + proof + tail[k:]

def main():
    dry = "--dry" in sys.argv
    done, bad = 0, []
    files = glob.glob("products/*.html") + glob.glob("industry/**/*.html", recursive=True) + glob.glob("locations/*/*/products/*.html")
    for f in files:
        f = f.replace("\\", "/")
        s = o = open(f, encoding="utf-8", newline="").read()
        try:
            if "hero-stats-row" in s and "nh-hero-split" in s:
                s = convert(s, "../" * f.count("/"))
        except (AssertionError, ValueError) as e:
            bad.append((f, str(e))); continue
        if "nh-proof-bubbles" in s:
            s = re.sub(r'"[./]*assets/images/hub/', f'"{"../" * f.count("/")}assets/images/hub/', s)
            s = re.sub(r'(css/products\.css)(\?v=\w+)?"', r'\1?v=proof2"', s)
            s = re.sub(r'(js/brand-strip\.js)(\?v=\w+)?"', r'\1?v=proof2"', s)
        if s != o:
            done += 1
            if not dry:
                open(f, "w", encoding="utf-8", newline="").write(s)
    print("updated", done, "failed", len(bad), bad[:8], "(dry)" if dry else "")

main()
