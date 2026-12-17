"""Service pages: replace the hero stats + logo strip with the .nh-proof section (same as product pages, see apply-proof.py).
Usage (from website/): python tools/apply-proof-services.py [--dry]   Safe to re-run."""
import glob, re, sys

NAMES = ["Ok Motors", "Abeer Motion Picture", "Flaunt By Nishi", "Skylyf Machinery", "Thryv", "Alfa Motor World", "Bike Builders", "Surat Glass Beads"]

def block_end(s, start):
    """index just past the </div> that closes the <div> opened at s[start]"""
    depth = 0
    for m in re.finditer(r"<div\b|</div>", s[start:]):
        depth += 1 if m.group(0) != "</div>" else -1
        if depth == 0: return start + m.end()
    raise ValueError("unbalanced div")

def convert(s, pre):
    nl = "\r\n" if "\r\n" in s else "\n"
    a = s.index('<section class="home-hero-v1')
    hero_end = s.index("</section>", a)
    cut = s.index('<div class="hero-stats-row">', a)
    assert cut < hero_end, "stats outside hero"
    stats_end = block_end(s, cut)
    stats = re.findall(r'data-target="(\d+)".*?stat-suffix">\s*(.*?)\s*<.*?stat-label">\s*(.*?)\s*</div>', s[cut:stats_end], re.S)
    assert len(stats) == 4, "stats"
    bs = s.index('<div class="hero-brands-section">', stats_end)
    assert bs < hero_end and not s[stats_end:bs].strip(), "brands not right after stats"
    be = block_end(s, bs)
    # drop both strips (and the whitespace before them); a container left empty is removed too
    s = s[:cut].rstrip() + s[be:]
    s = s[:a] + re.sub(r'<div class="container">\s*</div>', '', s[a:], count=1)
    hero_end = s.index("</section>", a) + len("</section>")
    m = re.match(r"(\s*</(?:section|div)>)*", s[hero_end:])
    at = hero_end + m.end()
    cards = "".join(f'''
              <div class="nh-proof-card">
                <div>{n}{x}</div>
                <p>{t}</p>
              </div>''' for n, x, t in stats)
    logos = "".join(f'''
            <li><img src="{pre}assets/images/brands/{n}.webp" alt="{t}" loading="lazy" /></li>''' for n, t in enumerate(NAMES, 1))
    proof = f'''

      <!-- SECTION: Stats + floating brand logos -->
      <section class="nh-proof-wrapper">
        <div class="nh-proof">
          <div class="nh-proof-left slide-left">
            <h2>Trusted by growing businesses</h2>
            <p class="nh-proof-sub">Pixelate Nest, in numbers.</p>
            <div class="nh-proof-cards">{cards}
            </div>
          </div>
          <ul class="nh-proof-bubbles" aria-label="Our clients">{logos}
          </ul>
        </div>
      </section>'''.replace("\n", nl)
    return s[:at] + proof + s[at:]

def main():
    dry = "--dry" in sys.argv
    done, bad = 0, []
    for f in sorted(glob.glob("services/*.html")):
        f = f.replace("\\", "/")
        s = o = open(f, encoding="utf-8", newline="").read()
        if "nh-proof" in s or "hero-stats-row" not in s:
            if "nh-proof" not in s: bad.append((f, "skipped: no hero stats"))
            continue
        try:
            s = convert(s, "../")
        except (AssertionError, ValueError) as e:
            bad.append((f, str(e))); continue
        s = re.sub(r'(css/services\.css)(\?v=\w+)?"', r'\1?v=proof1"', s)
        if s != o:
            done += 1
            if not dry: open(f, "w", encoding="utf-8", newline="").write(s)
    print("updated", done, "other", len(bad), bad, "(dry)" if dry else "")

main()
