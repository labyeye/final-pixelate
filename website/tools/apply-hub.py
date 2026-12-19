"""Replace the 6-screenshot grid (.nh-methods-grid) with the 3D glass hub on every page of a product.

Usage (from website/):  python tools/apply-hub.py attendance [--dry]
Needs the product's image at assets/images/hub/<image>; CSS lives in css/products.css (.nh-hub).
Card text, links and screenshots are taken from each page, so city/industry wording is kept.
Slot order = left-top, left-mid, left-bottom, right-top, right-mid, right-bottom; must match the
object placement in the 3D image (see tools/HUB-IMAGE-PROMPTS.md).
"""
import glob, os, re, sys

# product: (screenshot dir, hub image, [(screenshot stem, fa icon) x6 in slot order], alt)
P = {
    "attendance": ("attendance-details/", "hub-attendance.webp", [("attendance", "fingerprint"), ("home", "chart-line"), ("employee", "id-card"), ("payroll", "indian-rupee-sign"), ("departments", "sitemap"), ("employee-self", "mobile-screen")], "Nest HR connects attendance, dashboard, employees, payroll, departments and the mobile app"),
    "leads": ("leads-generation/", "hub-leads.webp", [("lead-deashboard", "chart-line"), ("website-api-page", "magnet"), ("followup-calendar", "filter"), ("integration-page", "star"), ("leads-page", "bell"), ("reports-page", "chart-column")], "Nest Leads connects lead capture, pipeline, scoring, follow-ups and analytics"),
    "academy": ("sports-manage/", "hub-academy.webp", [("dashboard", "chart-line"), ("student-manage", "id-card"), ("student-attendance", "clipboard-check"), ("empployee-attendance", "user-check"), ("facilities-manage", "building"), ("coaching-plans-manage", "clipboard-list")], "Nest Academy connects students, attendance, coaches, facilities and plans"),
    "clinic": ("nest-doc/", "hub-clinic.webp", [("dashboard", "chart-line"), ("appointments", "calendar-check"), ("patients", "folder-open"), ("consultation", "stethoscope"), ("billing", "receipt"), ("pharmacy", "pills")], "Nest Doc connects appointments, patients, consultation, billing and pharmacy"),
    "counter": ("counter-billing-details/", "hub-counter.webp", [("dashboard", "chart-line"), ("billing", "barcode"), ("inventory", "boxes-stacked"), ("customers", "id-card"), ("gst-reports", "percent"), ("sales-reports", "chart-column")], "Counter billing connects billing, inventory, customers and GST reports"),
    "fmcg": ("fmcg-details/", "hub-fmcg.webp", [("dashboard", "chart-line"), ("orders", "cart-shopping"), ("inventory", "warehouse"), ("schemes", "tags"), ("beats", "route"), ("analytics", "chart-pie")], "FMCG software connects orders, warehouse, schemes, beats and analytics"),
    "gst": ("gst-billing-details/", "hub-gst.webp", [("dashboard", "chart-line"), ("invoice", "file-invoice"), ("gstr-reports", "percent"), ("ledger", "book"), ("eway-bill", "truck"), ("reports", "chart-column")], "GST billing connects invoicing, returns, ledger, e-way bills and reports"),
    "gym": ("gym-details/", "hub-gym.webp", [("dashboard", "chart-line"), ("members", "id-card"), ("memberships", "star"), ("invoices", "receipt"), ("classes", "dumbbell"), ("reports", "chart-column")], "Nest Gym connects members, plans, invoices, classes and reports"),
    "hotel": ("hotel-details/", "hub-hotel.webp", [("dashboard", "chart-line"), ("room-chart", "key"), ("reservations", "calendar-check"), ("housekeeping", "broom"), ("billing", "receipt"), ("reports", "chart-column")], "Hotel software connects rooms, reservations, housekeeping, billing and revenue"),
    "library": ("library-details/", "hub-library.webp", [("dashboard", "chart-line"), ("catalogue", "book"), ("members", "id-card"), ("issue-return", "right-left"), ("fines", "hourglass-half"), ("reports", "chart-pie")], "Library software connects catalogue, members, issue-return, fines and reports"),
    "school": ("school-details/", "hub-school.webp", [("dashboard", "chart-line"), ("students", "id-card"), ("attendance", "clipboard-check"), ("fees", "receipt"), ("exams", "file-lines"), ("whatsapp", "comment-dots")], "School software connects students, attendance, fees, exams and WhatsApp"),
    "transport": ("transport-details/", "hub-transport.webp", [("dashboard", "chart-line"), ("vehicles", "truck"), ("routes", "route"), ("trips", "clipboard-list"), ("tracking", "location-dot"), ("reports", "chart-column")], "Transport software connects vehicles, routes, trips, tracking and reports"),
}
CARD = re.compile(r"nhDashOpen\(\s*'([^']*)',\s*'([^']*)',?\s*\).*?<p>(.*?)</p>\s*<span[^>]*>(.*?)</span\s*>", re.S)
MARK = "<!-- Dashboard preview modal -->"
ws = lambda t: re.sub(r"\s+", " ", t).strip()


def node(src, title, p, span, icon, right):
    i = f'<i class="fas fa-{icon}"></i>'
    label = f"{ws(p)}{i}" if right else f"{i}{ws(p)}"
    return f"""    <div class="nh-hub-node" onclick="nhDashOpen('{src}','{title}')"><p>{label}</p><span>{ws(span)}</span></div>\n"""


def build(s, cfg):
    d, img, slots, alt = cfg
    a = s.find('<div class="nh-methods-grid">')
    b = s.find(MARK, a)
    if a < 0 or b < 0 or d not in s[a:b]:
        return None
    cards = {os.path.splitext(m.group(1).rsplit("/", 1)[1])[0]: m.groups() for m in CARD.finditer(s[a:b])}
    order = [cards[stem] + (icon,) for stem, icon in slots]  # KeyError = page doesn't match config
    pre = order[0][0].split("assets/")[0]
    L = "".join(node(*c, False) for c in order[:3])
    R = "".join(node(*c, True) for c in order[3:])
    hub = (f'<div class="nh-hub slide-up">\n  <div class="nh-hub-col">\n{L}  </div>\n'
           f'  <div class="nh-hub-mid"><img class="nh-hub-img" src="{pre}assets/images/hub/{img}" alt="{alt}" width="1672" height="941" loading="lazy" /></div>\n'
           f'  <div class="nh-hub-col r">\n{R}  </div>\n</div>\n\n          ')
    return s[:a] + hub + s[b:]


def main():
    key, dry = sys.argv[1], "--dry" in sys.argv
    cfg = P[key]
    assert os.path.exists("assets/images/hub/" + cfg[1]), "missing image assets/images/hub/" + cfg[1]
    done = skip = 0
    for f in glob.glob("**/*.html", recursive=True):
        s = open(f, encoding="utf-8", newline="").read()
        if "nh-methods-grid" not in s:
            continue
        try:
            out = build(s, cfg)
        except KeyError as e:
            print("SKIP (card missing", e, ")", f); skip += 1; continue
        if out is None:
            continue
        if not dry:
            open(f, "w", encoding="utf-8", newline="").write(out)
        done += 1
    print(f"{key}: updated {done}, skipped {skip}{' (dry run)' if dry else ''}")


if __name__ == "__main__":
    main()
