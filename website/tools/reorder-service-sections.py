"""Service pages: hero -> offerings ("Types of..." / "Crafted for every screen") -> stats (.nh-proof) -> Industries -> portfolio.
Usage (from website/): python tools/reorder-service-sections.py [--dry]   Safe to re-run."""
import glob, re, sys

def block(s, pat, from_=0):
    m = re.compile(pat).search(s, from_)
    if not m: return None
    depth = 0
    for t in re.finditer(r"<section\b|</section>", s[m.start():]):
        depth += 1 if t.group(0) != "</section>" else -1
        if depth == 0: return m.start(), m.start() + t.end()
    raise ValueError("unbalanced section")

def cut(s, span):
    a, b = span
    a = s.rfind("\n", 0, a) + 1                      # whole lines, keep indentation with the block
    if s[b:b + 1] == "\r": b += 1
    if s[b:b + 1] == "\n": b += 1
    return s[:a] + s[b:], s[a:b], a

PROOF = r'<section class="nh-proof-wrapper"'
OFFER = r'<section\s+class="offerings-section'
ABOUT = r'<section class="nh-about-section"'
INDUS = r'<section class="services-section s-973b87"'
PORT = {"web-development.html": r'<section\s+class="hero portfolio-showcase-section"',
        "software-development.html": r'<section class="hero">\s*<div class="container">\s*<h2 class="portfolio-heading">'}

def convert(s, name):
    if "nh-proof-wrapper" not in s: return s
    P = block(s, PROOF); O = block(s, OFFER); I = block(s, INDUS)
    assert P and O and I, "missing P/O/I"
    if not (P[0] < O[0]):                      # already offerings-first
        return s
    A = block(s, ABOUT)
    # remove later blocks first so earlier offsets stay valid
    parts = []
    for span in sorted([x for x in (A, O) if x], reverse=True):
        s, txt, _ = cut(s, span); parts.append(txt)
    parts.reverse()                              # about, offerings in page order
    P = block(s, PROOF)
    s, ptxt, at = cut(s, P)
    s = s[:at] + "".join(parts) + ptxt + s[at:]
    return s

def move_portfolio(s, name):
    pat = PORT.get(name)
    if not pat: return s
    I = block(s, INDUS); W = block(s, pat)
    if not (I and W) or W[0] < I[1]: return s    # already after industries (or not found)
    s, wtxt, _ = cut(s, W)
    I = block(s, INDUS)
    b = I[1]
    nl = s.find("\n", b) + 1
    return s[:nl] + wtxt + s[nl:]

def main():
    dry = "--dry" in sys.argv
    done, bad = 0, []
    for f in sorted(glob.glob("services/*.html")):
        f = f.replace("\\", "/")
        s = o = open(f, encoding="utf-8", newline="").read()
        try:
            s = convert(s, f.split("/")[-1])
            s = move_portfolio(s, f.split("/")[-1])
        except (AssertionError, ValueError) as e:
            bad.append((f, str(e))); continue
        for a, b in ((r'(css/content-creation\.css)(\?v=\w+)?"', r'\1?v=r2"'), (r'(js/reels-arc\.js)(\?v=\w+)?"', r'\1?v=r2"')):
            s = re.sub(a, b, s)
        if s != o:
            done += 1
            if not dry: open(f, "w", encoding="utf-8", newline="").write(s)
    print("updated", done, "other", len(bad), bad, "(dry)" if dry else "")

main()
