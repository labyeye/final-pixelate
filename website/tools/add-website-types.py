"""Add a "Types of Website Development in <Place>" section to every web-development location page:
  - locations/<state>/<city>/services/website-development-in-<city>.html
  - states/<state>/web-development.html
Inserted right after the "Industries We Serve" section. Safe to re-run (skips pages that have it).
Run from the website/ folder:  python tools/add-website-types.py [--dry]
"""
import glob, re, sys

DRY = '--dry' in sys.argv
MARK = 'id="webTypesGrid"'

TYPES = [
    ('fa-briefcase', 'Corporate &amp; Business Websites',
     'Professional websites for companies, startups and service businesses, with clear service pages, '
     'team and portfolio sections, lead forms and SEO-ready structure that build trust and bring enquiries.'),
    ('fa-champagne-glasses', 'Event &amp; Wedding Websites',
     'Elegant, mobile-friendly sites for weddings and events with schedules, venue maps, photo galleries, '
     'RSVP forms and shareable invitations that guests can use in seconds.'),
    ('fa-cart-shopping', 'Ecommerce &amp; Marketplace Websites',
     'Online stores and multi-vendor marketplaces with product catalogues, search and filters, secure '
     'payments and order tracking that make buying easy and selling scalable.'),
    ('fa-graduation-cap', 'Education &amp; School Portals',
     'Websites for schools, colleges and coaching institutes with admissions, notices, results, fee '
     'payments and student or parent logins in one place.'),
    ('fa-futbol', 'Sports &amp; Club Websites',
     'Websites for sports academies, clubs and teams with fixtures, member registration, event calendars, '
     'coach profiles and online fee collection.'),
    ('fa-laptop-code', 'Custom Web Applications',
     'Tailor-made web apps, dashboards and portals built around your workflow, with custom logins, '
     'integrations and automation when a ready-made website is not enough.'),
]


def section(place, nl):
    cards = '\n'.join(f'''            <div class="ind-card">
              <div class="ind-card-top">
                <span class="ind-num">{n:02d}</span>
                <span class="ind-arrow"><i class="fa-solid {ic}"></i></span>
              </div>
              <h3 class="ind-title">{h}</h3>
              <p class="ind-desc">{p}</p>
            </div>''' for n, (ic, h, p) in enumerate(TYPES, 1))
    html = f'''      <section class="crm-section">
        <div class="container">
          <div style="text-align: center; margin-bottom: 34px">
            <h2 class="crm-heading">Types of Website Development in {place}</h2>
            <p class="crm-subheading">
              The right kind of website for your goals &mdash; from corporate sites and online stores
              to education portals, event sites, sports platforms and custom web applications.
            </p>
          </div>
          <div class="ind-grid ind-cols-3" {MARK}>
{cards}
          </div>
        </div>
        <script>
          document.addEventListener("DOMContentLoaded", function () {{
            var c = document.querySelectorAll("#webTypesGrid .ind-card");
            if (!("IntersectionObserver" in window)) return c.forEach(function (x) {{ x.classList.add("is-visible"); }});
            var io = new IntersectionObserver(function (es) {{
              es.forEach(function (e) {{
                if (e.isIntersecting) {{ e.target.classList.add("is-visible"); io.unobserve(e.target); }}
              }});
            }}, {{ threshold: 0.15 }});
            c.forEach(function (x) {{ io.observe(x); }});
          }});
        </script>
      </section>
'''
    return html.replace('\n', nl)


files = sorted(glob.glob('locations/*/*/services/website-development-in-*.html')
               + glob.glob('states/*/web-development.html'))
done = skipped = failed = 0
for f in files:
    raw = open(f, encoding='utf-8', newline='').read()
    if MARK in raw:
        skipped += 1
        continue
    m = re.search(r'<h2[^>]*>\s*Industries We Serve(?: in ([^<]*?))?\s*</h2>', raw, re.S)
    if not m:
        print('NO ANCHOR', f); failed += 1; continue
    place = re.sub(r'\s+', ' ', m.group(1) or '').strip() or re.search(r'in-(.+)\.html$', f.replace(chr(92), '/')).group(1).replace('-', ' ').title()
    end = raw.index('</section>', m.end()) + len('</section>')
    nl = '\r\n' if '\r\n' in raw else '\n'
    new = raw[:end] + nl + nl + section(place, nl).rstrip('\r\n') + raw[end:]
    if not DRY:
        open(f, 'w', encoding='utf-8', newline='').write(new)
    done += 1
print(f'{"would update" if DRY else "updated"} {done}, already had it {skipped}, no anchor {failed}, total {len(files)}')
