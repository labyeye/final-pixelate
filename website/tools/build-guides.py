"""Build static guide pages blog/<slug>.html from tools/guides_content.py.

Run: python tools/build-guides.py   (safe to re-run)
- page shell (head, nav, hero, footer, scripts) comes from blog/index.html
- blog/index.html gets a crawlable "Guides" link list (between guides markers)
- products/attendance-payroll-software.html gets a "Nest HR guides" block before the FAQ
- sitemap.xml gets the guide URLs
Blog posts from the backend API open in a modal and have no URL, so Google can't index them;
these static pages are the indexable articles.
"""
import os, re, sys, json, html
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from guides_content import GUIDES
SITE = 'https://www.pixelatenest.com/'
e = html.escape

STYLE = '''<style>
.g-wrap{background:#fff;padding:56px 20px 40px}
.g-art{max-width:760px;margin:0 auto;color:var(--primary-700,#333);font-size:1.06rem;line-height:1.75}
.g-art h2{font-size:1.6rem;line-height:1.3;color:var(--primary-900,#111);margin:40px 0 14px}
.g-art h3{font-size:1.2rem;color:var(--primary-900,#111);margin:28px 0 8px}
.g-art p,.g-art ul,.g-art ol{margin:0 0 16px}
.g-art li{margin-bottom:8px;font-weight:400;font-size:1.02rem;line-height:1.7;color:var(--primary-700,#333)}
.g-art a{color:#1a3c8f;text-decoration:underline}
.g-note{background:#f4f6fa;border-left:4px solid #1a3c8f;padding:14px 18px;margin:20px 0;border-radius:4px;font-size:.98rem}
.g-table{overflow-x:auto;margin:8px 0 20px}
.g-table table{border-collapse:collapse;width:100%;font-size:.95rem}
.g-table th,.g-table td{border:1px solid #dde2ea;padding:9px 12px;text-align:left;vertical-align:top}
.g-table th{background:#f1f4f9;color:var(--primary-900,#111)}
.g-table .n{text-align:right;white-space:nowrap}
.g-cta{max-width:760px;margin:40px auto 0;background:#0f1b3d;color:#fff;border-radius:12px;padding:28px}
.g-cta h2{color:#fff;margin:0 0 8px;font-size:1.4rem}.g-cta p{color:#d7dcea;margin:0 0 16px}
.g-cta a{display:inline-block;background:#fff;color:#0f1b3d;padding:10px 20px;border-radius:8px;font-weight:600;text-decoration:none}
.g-rel{max-width:760px;margin:32px auto 0}.g-rel h2{font-size:1.3rem}
.g-list{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));max-width:1100px;margin:0 auto}
.g-card{display:block;border:1px solid #dde2ea;border-radius:10px;padding:18px;background:#fff;text-decoration:none;color:inherit}
.g-card b{display:block;color:var(--primary-900,#111);margin-bottom:6px;font-size:1.05rem}
.g-card span{color:var(--primary-700,#555);font-size:.95rem}
</style>'''


def read(p):
    raw = open(os.path.join(ROOT, p), 'rb').read()
    return raw.decode('utf-8-sig'), raw.startswith(b'\xef\xbb\xbf')


def write(p, s, bom=True):
    open(os.path.join(ROOT, p), 'wb').write((b'\xef\xbb\xbf' if bom else b'') + s.encode('utf-8'))


def one(pattern, repl, s, flags=re.S):
    out, n = re.subn(pattern, lambda m: repl, s, count=1, flags=flags)
    assert n == 1, f'pattern not found: {pattern[:60]}'
    return out


def cards(guides, base=''):
    return '<div class="g-list">' + ''.join(
        f'<a class="g-card" href="{base}{g["slug"]}.html"><b>{e(g["h1"])}</b><span>{e(g["desc"])}</span></a>'
        for g in guides) + '</div>'


def build_page(shell, g):
    url = f'{SITE}blog/{g["slug"]}.html'
    s = shell
    s = one(r'<title>.*?</title>', f'<title>{e(g["title"])}</title>', s)
    s = one(r'<meta\s+content="[^"]*"\s+name="description"\s*/>', f'<meta name="description" content="{e(g["desc"])}" />', s)
    s = one(r'\s*<meta\s+name="keywords"\s+content="[^"]*"\s*/>', '', s)
    s = one(r'<link rel="canonical" href="[^"]*" />', f'<link rel="canonical" href="{url}" />', s)
    s = one(r'<meta\s+content="[^"]*"\s+property="og:title"\s*/>', f'<meta content="{e(g["title"])}" property="og:title" />', s)
    s = one(r'<meta\s+content="[^"]*"\s+property="og:description"\s*/>', f'<meta content="{e(g["desc"])}" property="og:description" />', s)
    s = one(r'<meta property="og:url" content="[^"]*" />', f'<meta property="og:url" content="{url}" />', s)
    s = one(r'<meta\s+content="[^"]*"\s+property="twitter:title"\s*/>', f'<meta content="{e(g["title"])}" property="twitter:title" />', s)
    s = one(r'<meta\s+content="[^"]*"\s+property="twitter:description"\s*/>', f'<meta content="{e(g["desc"])}" property="twitter:description" />', s)
    s = one(r'<meta property="og:type" content="website" />', '<meta property="og:type" content="article" />', s)
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Home", "item": SITE},
            {"@type": "ListItem", "position": 2, "name": "Blog", "item": SITE + "blog/"},
            {"@type": "ListItem", "position": 3, "name": g["h1"], "item": url}]},
        {"@type": "Article", "headline": g["h1"], "description": g["desc"], "mainEntityOfPage": url,
         "datePublished": g["date"], "dateModified": g["date"], "inLanguage": "en-IN",
         "image": SITE + "assets/images/logos/Logo_Color.webp",
         "author": {"@type": "Organization", "name": "Pixelate Nest", "url": SITE},
         "publisher": {"@type": "Organization", "name": "Pixelate Nest (Kalahanu Tech Studios LLP)",
                       "logo": {"@type": "ImageObject", "url": SITE + "assets/images/logos/Logo_Color.webp"}}}]}
    s = one(r'<script type="application/ld\+json">\s*\{\s*"@context": "https://schema.org",\s*"@type": "BreadcrumbList".*?</script>',
            '<script type="application/ld+json">\n' + json.dumps(ld, ensure_ascii=False, indent=2) + '\n    </script>', s)
    s = re.sub(r'(<h1[^>]*hero-main-title[^>]*>).*?(</h1>)', lambda m: m.group(1) + '\n' + e(g['h1']) + '\n' + m.group(2), s, count=1, flags=re.S)
    s = re.sub(r'(<p class="hero-subheadline">).*?(</p>)', lambda m: m.group(1) + e(g['sub']) + m.group(2), s, count=1, flags=re.S)
    others = [o for o in GUIDES if o is not g]
    article = (f'{STYLE}\n      <section class="g-wrap"><article class="g-art">{g["body"]}</article>'
               f'<div class="g-cta"><h2>Run attendance and payroll in one place</h2><p>Nest HR is free for up to 10 employees. Book a demo and we will set it up with you.</p>'
               f'<a href="../products/attendance-payroll-software.html">See Nest HR</a></div>'
               f'<div class="g-rel"><h2>More guides</h2>{cards(others)}</div></section>\n      ')
    s = one(r'<section\s+style="background: white; padding: 60px 20px 20px; text-align: center"\s*>.*?(?=<footer class="footer">)', article, s)
    s = one(r'<script>\s*\(async function \(\) \{\s*async function getPosts\(\).*?</script>', '', s)
    assert 'getPosts' not in s and 'blog-grid' not in s
    return s


def main():
    shell, _ = read('blog/index.html')
    shell = re.sub(r'\s*<!-- guides:start -->.*?<!-- guides:end -->', '', shell, flags=re.S)
    for g in GUIDES:
        write(f'blog/{g["slug"]}.html', build_page(shell, g))

    # blog index: crawlable list of guides, honest title
    s, bom = read('blog/index.html')
    s = re.sub(r'\s*<!-- guides:start -->.*?<!-- guides:end -->', '', s, flags=re.S)
    block = (f'\n      <!-- guides:start -->{STYLE}<section class="g-wrap"><div class="g-rel" style="max-width:1100px">'
             f'<h2>HR &amp; payroll guides</h2>{cards(GUIDES)}</div></section><!-- guides:end -->\n      ')
    s = one(r'(?=<section class="blog-section">)', block, s)
    s = one(r'<title>.*?</title>', '<title>Blog: Business Software, HR &amp; Payroll Guides | Pixelate Nest</title>', s)
    write('blog/index.html', s, bom)

    # product page: link to the guides
    p = 'products/attendance-payroll-software.html'
    s, bom = read(p)
    s = re.sub(r'\s*<!-- guides:start -->.*?<!-- guides:end -->', '', s, flags=re.S)
    block = (f'\n      <!-- guides:start -->{STYLE}<section class="g-wrap"><div class="g-rel" style="max-width:1100px">'
             f'<h2>Nest HR guides</h2>{cards(GUIDES, "../blog/")}</div></section><!-- guides:end -->\n      ')
    s = one(r'(?=<section class="pn-faq" id="faq">)', block, s)
    write(p, s, bom)

    # sitemap
    s, bom = read('sitemap.xml')
    for g in GUIDES:
        url = f'{SITE}blog/{g["slug"]}.html'
        if url not in s:
            i = s.rfind('</urlset>')
            s = s[:i].rstrip() + f'\n  <url>\n    <loc>{url}</loc>\n    <lastmod>{g["date"]}</lastmod>\n  </url>\n</urlset>\n'
    write('sitemap.xml', s, bom)
    print('built', [g['slug'] for g in GUIDES])


if __name__ == '__main__':
    main()
