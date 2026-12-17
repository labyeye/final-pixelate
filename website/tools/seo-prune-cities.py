"""Keep only KEEP cities in Google; every other city page gets noindex,follow and leaves sitemap.xml.

Run from anywhere:  python tools/seo-prune-cities.py
Safe to re-run (e.g. after build-city-pages.py regenerates pages).

- locations/<st>/<city>/{products,services}/*.html  -> noindex unless <st>/<city> in KEEP
- states/<st>/<city>.html (all 372)                -> noindex: 98% identical to each other and
  they compete with locations/<st>/<city>/services/website-development-in-<city>.html
- noindexed pages get a self canonical (noindex + canonical-to-other can pass noindex to the target)
- states/<st>/<service>.html (231)                 -> noindex (duplicate service-by-state pages)
- sitemap.xml: drops every URL whose page is noindex, adds self-canonical indexable KEEP-city pages
"""
import os, re, glob

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SITE = 'https://www.pixelatenest.com/'
KEEP = set('''
bihar/patna bihar/muzaffarpur bihar/gaya delhi/new-delhi haryana/gurugram haryana/faridabad
uttar-pradesh/lucknow uttar-pradesh/kanpur uttar-pradesh/varanasi uttar-pradesh/noida uttar-pradesh/meerut
uttar-pradesh/ghaziabad uttar-pradesh/agra west-bengal/kolkata telangana/hyderabad tamil-nadu/chennai
tamil-nadu/coimbatore tamil-nadu/madurai rajasthan/jaipur rajasthan/udaipur rajasthan/kota rajasthan/jodhpur
punjab/ludhiana punjab/chandigarh punjab/jalandhar punjab/amritsar maharashtra/pune maharashtra/nagpur
maharashtra/mumbai maharashtra/nashik madhya-pradesh/indore madhya-pradesh/bhopal madhya-pradesh/gwalior
kerala/kochi kerala/thiruvananthapuram karnataka/bengaluru karnataka/mysuru karnataka/mangaluru
gujarat/surat gujarat/ahmedabad gujarat/vadodara gujarat/rajkot uttarakhand/dehradun odisha/bhubaneswar
jharkhand/ranchi goa/panaji chhattisgarh/raipur assam/guwahati andhra-pradesh/visakhapatnam
andhra-pradesh/vijayawada
'''.split())

STATE_SERVICES = {'app-development', 'content-creation', 'digital-marketing', 'hosting-maintenance', 'software-development', 'uiux-branding', 'web-development'}

ROBOTS = re.compile(r'<meta\s+name="robots"\s+content="[^"]*"\s*/?>', re.S)
GBOT = re.compile(r'<meta\s+name="googlebot"\s+content="[^"]*"\s*/?>', re.S)
CANON = re.compile(r'(<link\b[^>]*?\brel="canonical"[^>]*?\bhref=")([^"]*)(")', re.S)


def read(p):
    raw = open(p, 'rb').read()
    bom = raw.startswith(b'\xef\xbb\xbf')
    return raw.decode('utf-8-sig'), bom


def write(p, s, bom):
    open(p, 'wb').write((b'\xef\xbb\xbf' if bom else b'') + s.encode('utf-8'))


def noindex(rel):
    p = os.path.join(ROOT, rel)
    s, bom = read(p)
    o = s
    tag = '<meta name="robots" content="noindex, follow" />'
    s = ROBOTS.sub(tag, s, count=1) if ROBOTS.search(s) else s.replace('<head>', '<head>\n    ' + tag, 1)
    s = GBOT.sub('<meta name="googlebot" content="noindex, follow" />', s)
    s = CANON.sub(lambda m: m.group(1) + SITE + rel + m.group(3), s, count=1)
    if s != o: write(p, s, bom)
    return s != o


def is_noindex(p):
    m = ROBOTS.search(read(p)[0])
    return bool(m and 'noindex' in m.group(0))


def main():
    os.chdir(ROOT)
    cities = {d.replace('\\', '/')[len('locations/'):] for d in glob.glob('locations/*/*') if os.path.isdir(d)}
    missing = KEEP - cities
    assert not missing, f'KEEP cities without a locations/ folder: {missing}'
    changed = n = 0
    # state-level service pages (states/<st>/app-development.html ...): ~60% duplicate, Google reports them crawled-not-indexed
    for rel in sorted(glob.glob('states/*/*.html')):
        rel = rel.replace('\\', '/')
        if os.path.basename(rel)[:-5] in STATE_SERVICES:
            n += 1; changed += noindex(rel)
    for c in sorted(cities):
        targets = [] if c in KEEP else glob.glob(f'locations/{c}/*/*.html')
        targets += [f'states/{c}.html'] if os.path.exists(f'states/{c}.html') else []
        for rel in targets:
            n += 1
            changed += noindex(rel.replace('\\', '/'))
    print(f'noindex pages: {n} (changed now: {changed})')

    sm, _ = read('sitemap.xml')
    dropped, listed = 0, set()

    def drop(m):
        nonlocal dropped
        loc = re.search(r'<loc>\s*(.*?)\s*</loc>', m.group(0)).group(1)
        rel = loc[len(SITE):] or 'index.html'
        if rel.endswith('/'): rel += 'index.html'
        if os.path.exists(rel) and is_noindex(rel):
            dropped += 1; return ''
        listed.add(loc); return m.group(0)
    sm = re.sub(r'\n[ \t]*<url>.*?</url>', drop, sm, flags=re.S)
    added = []
    for c in sorted(KEEP):
        for rel in sorted(glob.glob(f'locations/{c}/*/*.html')):
            rel = rel.replace('\\', '/'); url = SITE + rel
            s = read(rel)[0]; m = CANON.search(s)
            if url not in listed and m and m.group(2) == url and not is_noindex(rel):
                added.append(f'\n  <url>\n    <loc>{url}</loc>\n    <lastmod>{__import__("datetime").date.fromtimestamp(os.path.getmtime(rel))}</lastmod>\n  </url>')
    sm = re.sub(r'\n[ \t]*<!--[^>]*-->(?=\s*(<!--|</urlset>))', '', sm)  # comments left with no URLs under them
    i = sm.rfind('</urlset>')
    write('sitemap.xml', sm[:i].rstrip() + ''.join(added) + '\n</urlset>\n', False)
    print(f'sitemap: dropped {dropped}, added {len(added)}, total {len(listed) + len(added)}')


if __name__ == '__main__':
    main()
