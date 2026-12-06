"""Reorder location website-development pages into the 15-point flow. Idempotent: skips pages already done."""
import re, glob, sys
sv = open('services/web-development.html', encoding='utf-8').read()
i = sv.rindex('<section', 0, sv.index('class="testimonials-section"'))
TESTI = sv[i:sv.index('</section>', i) + 10]

CSS = '''<style>
.ind-grid.ind-compact{grid-template-columns:repeat(3,minmax(0,1fr))}
.ind-grid.ind-compact .ind-card:nth-child(n+7){display:none}
@media(max-width:900px){.ind-grid.ind-compact{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:600px){.ind-grid.ind-compact{grid-template-columns:1fr}}
.pn-tech-grid li:nth-child(n+11){display:none}
.wd-steps{padding:70px 24px;text-align:center;background:#fff}
.wd-steps h2,.wd-price h2{font-size:clamp(2rem,4vw,3rem);margin:0 0 10px}
.wd-steps ol{list-style:none;margin:36px auto 0;padding:0;max-width:1100px;display:grid;grid-template-columns:repeat(4,1fr);gap:20px}
.wd-steps li{padding:24px;border:1px solid rgba(5,75,171,.16);border-radius:16px}
.wd-steps li b{display:block;color:#f97316;font-size:1.6rem}
.wd-steps li strong{display:block;margin:6px 0}
.wd-price{padding:70px 24px;background:#fff7ed;text-align:center}
.wd-price ul{list-style:none;margin:28px auto;padding:0;max-width:900px;display:grid;grid-template-columns:repeat(3,1fr);gap:20px}
.wd-price li{background:#fff;border-radius:16px;padding:24px;box-shadow:0 8px 24px rgba(0,0,0,.06)}
.wd-price .amt{display:block;font-size:1.9rem;font-weight:800;color:#f97316}
.wd-more{max-width:1100px;margin:30px auto;padding:0 24px}.wd-more>summary{cursor:pointer;font-weight:700;font-size:1.1rem}
.wd-final{padding:80px 24px;text-align:center;background:#fff}
.wd-final h2{font-size:clamp(2rem,4vw,3rem);margin:0 0 24px}
@media(max-width:800px){.wd-steps ol,.wd-price ul{grid-template-columns:1fr}}
</style>'''

def sections(t, a, b):
    """top-level <section>..</section> spans in t[a:b]"""
    out, d, st = [], 0, 0
    for m in re.finditer(r'<section\b|</section>', t[a:b]):
        if m.group()[1] != '/':
            if d == 0: st = a + m.start()
            d += 1
        else:
            d -= 1
            if d == 0: out.append((st, a + m.end()))
    return out

def blocks(t):
    """top-level wd-info__block div spans"""
    out = []
    for m in re.finditer(r'<div class="wd-info__block', t):
        d = 0
        for k in re.finditer(r'<div\b|</div>', t[m.start():]):
            d += 1 if k.group()[1] != '/' else -1
            if d == 0: out.append((m.start(), m.start() + k.end())); break
    return out

def do(p):
    t = open(p, encoding='utf-8', newline='').read()
    if 'wd-final' in t: return 'done'
    nl = '\r\n' if '\r\n' in t else '\n'
    t = t.replace('\r\n', '\n')
    hs = t.index('<section class="home-hero-v1')
    fe = t.index('<footer class="footer"')
    sp = sections(t, hs, fe)
    # gaps (style/comment between sections) travel with the following section
    ch, prev = [], hs
    for a, b in sp: ch.append(t[prev:b]); prev = b
    tail = t[prev:fe]
    key = {'H': 'home-hero-v1', 'IND': 'class="services-section"', 'TYPES': 'id="webTypesGrid"', 'LEAD': 'crm-section-lead',
           'CAPS': 'Core Web Development Capabilities', 'PROC': 'id="pn-section"', 'PORT': 'pn-webdev-portfolio',
           'BEN': 'Business Benefits of Web Development', 'TECH': 'class="pn-tech"', 'CTA': 'crm-cta-panel',
           'INFO': 'class="wd-info"', 'VG': 'id="buyers-guide"', 'FAQ': 'id="faq"', 'XL': 'Business Software for Companies',
           'LC': 'id="local-context"', 'VG2': 'id="wd-local"'}
    D = {}
    for c in ch:
        k = [n for n, s in key.items() if s in c]
        if len(k) != 1 or k[0] in D: return 'unclassified: ' + str(k)
        D[k[0]] = c
    opt = {'VG', 'VG2', 'INFO'}
    for o in opt: D.setdefault(o, '')
    if set(D) != set(key): return 'missing ' + str(set(key) - set(D))
    city = re.search(r'<h1>\s*Web Development in\s*<span data-city>([^<]+)</span>', t).group(1)
    # why-choose block out of wd-info
    info = D['INFO']; bl = blocks(info)
    if not info: bl = []; info = ''
    if not bl:
        why = D['VG2']; rest = ''; D['VG2'] = ''
    else:
        w = [b for b in bl if 'wd-info__split--rev' in info[b[0]:b[0] + 80]]
        if len(w) != 1: return 'why block'
        w = w[0]
        rest = ''.join(info[a:b] for a, b in bl if (a, b) != w)
        why = info[:bl[0][0]] + info[w[0]:w[1]] + info[bl[-1][1]:]
    more_body = ''.join(D[k] for k in ('LEAD', 'CAPS', 'BEN')) + '<div class="wd-info"><div class="wd-info__wrap">' + rest + '</div></div>' + D['VG'] + D['VG2']
    more = f'<details class="wd-more"><summary>Read more about website development in {city}</summary>{more_body}</details>'
    ind = D['IND'].replace('class="ind-grid"', 'class="ind-grid ind-compact"', 1)
    port = re.sub(r'Portfolio We Did in [^<\n]+', 'Our Recent Work', D['PORT'], 1)
    steps = '''<section class="wd-steps"><h2>How We Build Your Website</h2><ol>
<li><b>01</b><strong>Discovery</strong>We learn your business, customers and goals.</li>
<li><b>02</b><strong>Design</strong>Wireframes and visuals that match your brand.</li>
<li><b>03</b><strong>Development</strong>Fast, secure, mobile-first code.</li>
<li><b>04</b><strong>Launch</strong>Testing, go-live and ongoing support.</li></ol></section>'''
    price = '''<section class="wd-price" id="pricing"><h2>Website Development Pricing</h2><ul>
<li>Basic Website<span class="amt">from ₹15,000</span></li>
<li>E-commerce Store<span class="amt">from ₹35,000</span></li>
<li>Custom Web App<span class="amt">from ₹50,000</span></li></ul>
<a href="https://www.pixelatenest.com/pages/contact.html" class="hero-cta-button">Get a Custom Quote <span class="cta-arrow">→</span></a></section>'''
    final = f'''<section class="wd-final"><h2>Ready to build your website in {city}?</h2>
<a href="https://www.pixelatenest.com/pages/contact.html" class="hero-cta-button">Book Free Consultation <span class="cta-arrow">→</span></a></section>'''
    tech = D['TECH']
    order = [D['H'], CSS, D['TYPES'], TESTI, steps, port, why, price, ind, tech, D['FAQ'], more, D['XL'], D['LC'], final]
    t = t[:hs] + '\n'.join(order) + tail + t[fe:]
    open(p, 'w', encoding='utf-8', newline='').write(t.replace('\n', nl))
    return 'ok'

from collections import Counter
r = Counter()
for p in sorted(glob.glob('locations/**/website-development-in-*.html', recursive=True)):
    s = do(p); r[s] += 1
    if s not in ('ok', 'done'): print(p, s)
print(r)
