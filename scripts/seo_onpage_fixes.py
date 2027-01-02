#!/usr/bin/env python3
"""On-page SEO fixes for the core, service and industry pages. Safe to re-run.

Usage: python3 scripts/seo_onpage_fixes.py [--dry]

1. Inserts a unique section (copy in industry_context_data.py) between
   <!--ic-start--> and <!--ic-end--> on each service/product-by-industry page.
2. Sets titles and descriptions (also og: and twitter:) listed below.
3. Fills in missing og: tags and missing BreadcrumbList schema.
4. Repairs wrong H1s and invalid schema values.
"""
import glob, html, json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from industry_context_data import D, NAMES

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "website")
SITE = "https://www.pixelatenest.com/"
DRY = "--dry" in sys.argv
LOGO = SITE + "assets/images/logos/Logo_Color.webp"
SOCIAL = ["https://www.instagram.com/pixelate.nest/",
          "https://www.facebook.com/p/Kalahanu-Tech-Studios-LLP-61587634310440/",
          "https://www.linkedin.com/company/pixelate-nest/"]
# kind: (path pattern, page label, title pattern, anchor the section goes before)
K = {
 "app": ("services/app-development-services-for-{i}-business.html", "App Development", None, '<section class="nh-proof-wrapper"'),
 "software": ("services/software-development-services-for-{i}-business.html", "Software Development", None, '<section class="nh-proof-wrapper"'),
 "content": ("services/content-creation-services-for-{i}-business.html", "Content Creation", None, '<section class="nh-proof-wrapper"'),
 "marketing": ("services/digital-marketing-services-for-{i}-business.html", "Digital Marketing", None, '<section class="nh-proof-wrapper"'),
 "web": ("industry/{i}/website-development-services-for-{i}-business.html", "Website Development", None, '<section class="services-section'),
 "attendance": ("industry/{i}/attendance-software-for-{i}-business.html", "Attendance Software", "Nest HR – Attendance Software for {n} Business", '<section class="nh-features-section"'),
 "lead": ("industry/{i}/lead-management-software-for-{i}-business.html", "Lead Management Software", "Nest Leads – Lead Management Software for {n}", '<section class="nh-features-section"'),
 "gst": ("industry/{i}/gst-billing-software-for-{i}-business.html", "GST Billing Software", "NestGST – GST Billing Software for {n} Business", '<section class="nh-features-section"'),
 "fmcg": ("industry/{i}/fmcg-retail-software-for-{i}-business.html", "FMCG Software", None, '<section class="nh-features-section"'),
 "transport": ("industry/{i}/transport-management-software-for-{i}-business.html", "Transport Management Software", "Nest Transport – Transport Software for {n}", '<section class="nh-features-section"'),
}
# path: (title or None, description or None)
META = {
 "industries/ecommerce.html": ("Ecommerce Website Development Company | Pixelate Nest", None),
 "industries/education.html": ("Education Software & Website Development | Pixelate Nest", None),
 "industries/logistics.html": ("Logistics Software Development Company | Pixelate Nest", None),
 "industries/manufacturing.html": ("Manufacturing Software Development | Pixelate Nest", None),
 "industries/real-estate.html": ("Real Estate Website & Software Company | Pixelate Nest", None),
 "industries/travel.html": ("Travel & Hotel Software Development | Pixelate Nest", None),
 "industries/utilities.html": ("On-Demand & Utilities App Development | Pixelate Nest", None),
 "industry/education/academy-management-software-for-education-business.html": ("Nest Academy – Academy Management Software for Education", None),
 "pages/about.html": ("About Pixelate Nest | Software & Web Company in Bihar", "Meet Pixelate Nest, the Muzaffarpur, Bihar team of designers, developers and video editors building software, websites and apps for Indian businesses."),
 "pages/locations.html": ("Our Service Locations Across India | Pixelate Nest", "Find Pixelate Nest website, app, software and digital marketing services by state and city, from Patna and Muzaffarpur to Delhi, Mumbai and Bengaluru."),
 "pages/careers.html": (None, "Join Pixelate Nest in Muzaffarpur, Bihar. Explore careers in web development, app development, content creation, UI/UX design and digital marketing."),
 "products/gst-billing-software.html": ("NestGST – GST Billing Software for Small Businesses India", "GST billing software for shops and growing businesses: non-GST, composition and full GST bills, 1-tap POS, UPI QR, khata, stock and GSTR-1/3B reports."),
 "products/transport-management-software.html": ("Nest Transport – Transport Management Software", "Nest Transport is transport management software for schools and businesses. Manage routes, vehicles, drivers, trips, fuel and live tracking in one place."),
 "products/gym-management-software.html": ("Nest Gym – Gym Management Software for Indian Gyms", "Nest Gym is gym management software for member records, membership plans, fee collection, class bookings, trainers, lockers and reports."),
 "products/lead-generation-software.html": (None, "Nest Leads by Pixelate Nest is lead management and CRM software to capture, track, assign and convert more leads from web, ads and WhatsApp."),
 "services/web-development.html": (None, "Pixelate Nest builds fast, SEO-ready custom websites, e-commerce stores and web apps for businesses across India. Clear pricing. Get a free quote."),
 "blog/attendance-payroll-software-price-india.html": ("Attendance & Payroll Software Price in India (2026)", "How attendance and payroll software is priced in India: per-employee, slab, module and one-time licence models, hidden costs and questions to ask."),
 "legal/cookie-policy.html": (None, "How Pixelate Nest uses cookies and similar technologies on this website, what each type does, and how you can manage or turn them off."),
 "legal/delete-account.html": (None, "How to delete your Nest Gym account and data: the steps to request deletion, what is erased, and which records are kept because the law requires it."),
}
e = lambda s: html.escape(s, quote=True)
t = lambda s: html.escape(s, quote=False)
changed, notes = [], []


def set_meta(h, key, val, attr="name"):
    """Replace the content of an existing meta tag. Returns (html, found)."""
    for tag in re.finditer(r"<meta\b[^>]*>", h):
        if re.search(r'\b%s\s*=\s*"%s"' % (attr, re.escape(key)), tag[0]):
            new = re.sub(r'content\s*=\s*("[^"]*"|\'[^\']*\')', lambda _: 'content="%s"' % e(val), tag[0], count=1)
            return h[:tag.start()] + new + h[tag.end():], True
    return h, False


def get_meta(h, key, attr="name"):
    for tag in re.findall(r"<meta\b[^>]*>", h):
        if re.search(r'\b%s\s*=\s*"%s"' % (attr, re.escape(key)), tag):
            m = re.search(r'content\s*=\s*"([^"]*)"', tag)
            return html.unescape(" ".join(m[1].split())) if m else ""
    return None


def get_title(h):
    m = re.search(r"<title[^>]*>(.*?)</title>", h, re.S)
    return html.unescape(" ".join(m[1].split())) if m else ""


def apply_meta(h, title, desc):
    if title:
        h = re.sub(r"(<title[^>]*>).*?(</title>)", lambda m: m[1] + t(title) + m[2], h, count=1, flags=re.S)
        h, _ = set_meta(h, "og:title", title, "property")
        h, _ = set_meta(h, "twitter:title", title)
    if desc:
        h, ok = set_meta(h, "description", desc)
        assert ok, "no description tag"
        h, _ = set_meta(h, "og:description", desc, "property")
        h, _ = set_meta(h, "twitter:description", desc)
    return h


def section(rel, kind, ind):
    k, intro, points, q, a = D[kind][ind]
    label, up = K[kind][1], "../" * rel.count("/")
    links = []
    for k2, (pat, lab2, _, _) in K.items():
        p2 = pat.format(i=ind)
        if k2 != kind and ind in D[k2] and os.path.exists(os.path.join(ROOT, p2)):
            links.append(f'<li><a href="{SITE}{p2}">{t(lab2)}</a></li>')
    n = NAMES[ind]
    return f"""<!--ic-start-->
      <link rel="stylesheet" href="{up}css/blocks/lc-local.css?v=2" />
      <section class="lc" id="industry-context">
        <div class="lc-in">
          <span class="lc-eyebrow">{t(n)}</span>
          <h2>What {t(n)} businesses need from {t(label.lower().replace('gst', 'GST').replace('fmcg', 'FMCG'))}</h2>
          <div class="lc-grid">
            <div class="lc-card">
              <h3>Where we start</h3>
              <p>{t(intro)}</p>
              <h3>{t(q)}</h3>
              <p>{t(a)}</p>
            </div>
            <div class="lc-card">
              <h3>What to plan for</h3>
              <ul class="lc-points">{''.join(f'<li>{t(x)}</li>' for x in points)}</ul>
              <h3>More for {t(n)}</h3>
              <ul class="lc-chips lc-links">{''.join(links)}</ul>
            </div>
          </div>
        </div>
      </section>
      <!--ic-end-->
"""


def add_section(h, rel, kind, ind):
    h = re.sub(r"[ \t]*<!--ic-start-->.*?<!--ic-end-->\n", "", h, flags=re.S)
    i = h.find(K[kind][3])
    if i < 0:
        notes.append("no anchor: " + rel)
        return h
    i = h.rfind("\n", 0, i) + 1
    prev = h.rfind("\n", 0, i - 1) + 1  # keep a <!-- SECTION --> comment with its section
    if h[prev:i].strip().startswith("<!--") and h[prev:i].strip().endswith("-->"):
        i = prev
    return h[:i] + "      " + section(rel, kind, ind) + h[i:]


def crumbs(h, rel):
    if '"BreadcrumbList"' in h or "'BreadcrumbList'" in h:
        return h
    name = re.sub(r"\s*[|].*$", "", get_title(h))
    trail = [("Home", SITE)]
    parts = rel.split("/")
    if parts[0] == "products":
        trail.append(("Products", SITE + "pages/product.html"))
    elif parts[0] == "industry":
        trail.append((NAMES[parts[1]], f"{SITE}industries/{parts[1]}.html"))
    trail.append((name, SITE + rel))
    ld = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": n, "name": a, "item": b} for n, (a, b) in enumerate(trail, 1)]}
    return h.replace("</head>", '  <script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False) + "</script>\n  </head>", 1)


def fill_og(h, rel):
    add = []
    url = SITE + rel
    vals = [("og:title", get_title(h)), ("og:description", get_meta(h, "description")), ("og:url", url),
            ("og:type", "website"), ("og:image", LOGO)]
    for k, v in vals:
        if get_meta(h, k, "property") is None and v:
            add.append(f'    <meta property="{k}" content="{e(v)}" />\n')
    for k, v in [("twitter:card", "summary_large_image"), ("twitter:title", vals[0][1]), ("twitter:description", vals[1][1]), ("twitter:image", LOGO)]:
        cur = get_meta(h, k)
        if cur is None and v:
            add.append(f'    <meta name="{k}" content="{e(v)}" />\n')
        elif cur == "" and v:
            h, _ = set_meta(h, k, v)
    return h.replace("</head>", "".join(add) + "  </head>", 1) if add else h


def drop_ld(h, type_name):
    """Remove a whole JSON-LD script whose top-level @type matches."""
    for m in re.finditer(r'[ \t]*<script[^>]*application/ld\+json[^>]*>(.*?)</script>\n?', h, re.S):
        try:
            if json.loads(m[1]).get("@type") == type_name:
                return h[:m.start()] + h[m.end():]
        except (ValueError, AttributeError):
            pass
    return h


def special(h, rel):
    h = re.sub(r"https://www\.pixelatenest\.co/+assets", SITE + "assets", h)
    h = re.sub(r'("sameAs":\s*)\[\s*"https://www\.instagram\.com/"[^\]]*\]', lambda m: m[1] + json.dumps(SOCIAL), h)
    if rel == "services/index.html":
        h = h.replace('<div class="service-icon-large" id="hero-icon">??</div>', '<div class="service-icon-large" id="hero-icon"></div>')
        h = h.replace('id="hero-title">Service Name<', 'id="hero-title">Web, App &amp; Software Development Services<')
        h = h.replace('id="hero-description">Service description goes here<', 'id="hero-description">Websites, mobile apps, custom software, design, content and digital marketing, built and supported by one team.<')
    if rel == "pages/photography.html":
        i = h.find("</html>") + 7
        if len(h[i:].strip()) and "brand-strip.js" in h[i:]:
            h = h[:i] + "\n"
            h = h.replace("</body>", '  <script src="../js/brand-strip.js" defer></script>\n  </body>', 1)
        h = re.sub(r'About\s*<i style="font-weight: 100">Us</i>\s*</h1>', 'Photography\n                      <i style="font-weight: 100">Services</i>\n                    </h1>', h, count=1)
    if rel == "pages/about.html":
        h = re.sub(r'About\s*<i style="font-weight: 100">Us</i>\s*</h1>', 'About\n                      <i style="font-weight: 100">Pixelate Nest</i>\n                    </h1>', h, count=1)
    if rel == "pages/careers.html":
        h = re.sub(r'Need a Creative Partner to Bring Your\s*<i style="font-weight: 100">skills </i> to Life', 'Careers at\n                      <i style="font-weight: 100">Pixelate Nest</i>', h, count=1)
        h = drop_ld(h, "JobPosting")  # "Multiple Positions" is not a single job, which Google requires
    if rel == "pages/locations.html":
        h = h.replace("Our Servicable", "Our Serviceable")
    if rel == "pages/team-leadership.html":  # a review of ourselves by our own team breaks Google's review rules
        h = re.sub(r',\s*\{\s*"@type":\s*"Review".*?"reviewBody":[^}]*\}', "", h, count=1, flags=re.S)
    return h


def main():
    by_page = {K[k][0].format(i=i): (k, i) for k in D for i in D[k]}
    files = ["index.html"] + sorted(
        os.path.relpath(f, ROOT) for d in ("pages", "services", "products", "industries", "legal", "blog") for f in glob.glob(os.path.join(ROOT, d, "*.html"))
    ) + sorted(os.path.relpath(f, ROOT) for f in glob.glob(os.path.join(ROOT, "industry", "*", "*.html")))
    for p in list(by_page) + list(META):
        assert p in files, p
    for rel in files:
        path = os.path.join(ROOT, rel)
        with open(path, encoding="utf-8", newline="") as f:
            old = h = f.read()
        title, desc = META.get(rel, (None, None))
        if rel in by_page:
            kind, ind = by_page[rel]
            n, (_, label, pat, _) = NAMES[ind], K[kind]
            h = add_section(h, rel, kind, ind)
            title = pat.format(n=n) if pat else get_title(h)
            if len(title) > 60:
                title = title.removesuffix(" Business")
            if len(title) > 60:
                notes.append(f"title {len(title)}: {title}")
            desc = f"{label} for {n} businesses in India: {D[kind][ind][0]}."
            tail = " Get a free quote from Pixelate Nest." if kind in ("app", "software", "web", "content", "marketing") else " Book a free demo."
            desc += tail if len(desc + tail) <= 160 else " Free quote." if len(desc) <= 147 else ""
        h = apply_meta(h, title, desc)
        h = special(h, rel)
        if "noindex" not in (get_meta(h, "robots") or ""):
            h = fill_og(h, rel)
            if rel != "index.html":
                h = crumbs(h, rel)
        d = get_meta(h, "description") or ""
        if rel in by_page and not 105 <= len(d) <= 160:
            notes.append(f"desc {len(d)}: {rel}")
        if h != old:
            changed.append(rel)
            if not DRY:
                with open(path, "w", encoding="utf-8", newline="") as f:
                    f.write(h)
    print(len(changed), "files", "would change" if DRY else "changed")
    print("\n".join(notes))


main()
