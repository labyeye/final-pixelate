"""Content creation pages: reels wheel (no logo wall) + client process section. Idempotent."""
import re, glob

def read(p): return open(p, encoding='utf-8', newline='').read()
def write(p, s): open(p, 'w', encoding='utf-8', newline='').write(s)

MAIN = 'services/content-creation.html'

# --- shared assets, built once from what already exists
m = read(MAIN).replace('\r\n', '\n')
if 'function renderReels' in m:
    a = m.index('        function renderReels'); b = m.index('        async function loadReels')
    fn = '\n'.join(l[8:] for l in m[a:b].split('\n')).rstrip()
    fn = fn.replace('<h2 class="faq-headline">', '<h2>')
    write('js/reels-arc.js', '/* Reels: rotating semicircle on desktop, linear carousel on mobile. */\n' + fn + '''

// pages without their own loader: <div id="reels-slider-container" data-auto>
(function () {
  const box = document.querySelector("#reels-slider-container[data-auto]");
  if (!box) return;
  fetch("https://backend.pixelatenest.com/api/reels")
    .then((r) => (r.ok ? r.json() : []))
    .then((all) => renderReels(all.filter(
      (r) => !r.category || r.category === "reel" || r.category === "digital-marketing")))
    .catch(() => {});
})();
''')
    css = m[m.index('      .reel-arc {'):m.index('    </style>\n  </head>')]
    loc = read('css/pages/service-locations.css').replace('\r\n', '\n')
    a = loc.index('.pn-section'); b = loc.index('/* cols-2 support */')
    write('css/content-creation.css', '\n'.join(l[6:] for l in css.split('\n')) +
          '#reels-slider-container { width: 100%; display: flex; justify-content: center; overflow: hidden; padding: 80px 0; }\n'
          '.reel-arc-text h2 { font-size: clamp(2rem, 4vw, 3.5rem); color: var(--primary-900); line-height: 1.2; margin: 0 0 12px; }\n'
          '@media (max-width: 767px) { #reels-slider-container { padding: 48px 0; } }\n\n/* process timeline */\n' + loc[a:b])

STEPS = [
    ('fa-comments', 'Brief &amp; Goals', 'We learn your business, audience and what each piece of content should achieve.'),
    ('fa-calendar-days', 'Content Plan &amp; Scripts', 'Ideas, hooks and scripts go into a content calendar that you approve.'),
    ('fa-video', 'Shoot &amp; Footage', 'We shoot with you, or work from the footage and photos you send us.'),
    ('fa-wand-magic-sparkles', 'Editing &amp; Design', 'Cuts, captions, motion graphics, colour and sound are put together.'),
    ('fa-eye', 'Your Review', 'You watch the draft, share feedback and we revise it.'),
    ('fa-paper-plane', 'Delivery &amp; Posting', 'Final files in the right size for each platform, ready to publish.'),
]
def step(i):
    ic, t, d = STEPS[i]
    return f'''              <div class="pn-step" data-index="{i}">
                <div class="pn-num">0{i+1}</div>
                <div class="pn-circle"><i class="fa-solid {ic}"></i></div>
                <h3 class="pn-label">{t}</h3>
                <p class="pn-desc">{d}</p>
              </div>
'''
PATHS = ''.join(f'              <path id="pn-path-{n}" fill="none" stroke="{c}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />\n'
                for n, c in (('bg', '#e5e7eb'), ('fg', '#f97316')))
PROCESS = ('''      <section class="pn-section" id="pn-section">
        <div class="pn-container">
          <div class="pn-header">
            <span class="pn-eyebrow">OUR PROCESS</span>
            <h2 style="margin-bottom: 30px; font-size: clamp(2rem, 4vw, 5rem); color: var(--primary-900); line-height: 1.2;">
              How We Create Content for You
            </h2>
            <p class="pn-subtext">From the first conversation to the published post.</p>
          </div>
          <div class="pn-snake" id="pn-snake">
            <svg id="pn-svg" class="pn-svg" aria-hidden="true">
''' + PATHS + '            </svg>\n            <div class="pn-row pn-ltr">\n' + ''.join(map(step, range(3))) +
    '            </div>\n            <div class="pn-row pn-rtl">\n' + ''.join(map(step, range(3, 6))) +
    '            </div>\n          </div>\n        </div>\n      </section>\n')

LOGOWALL = re.compile(r' *<div class="s-3b07db">.*?loadGallery\(\);\s*</script>\n', re.S)

def assets(s, up, snake):
    s = s.replace('</head>', f'<link rel="stylesheet" href="{up}css/content-creation.css" />\n</head>', 1)
    tags = f'<script src="{up}js/reels-arc.js"></script>\n'
    if snake: tags += f'    <script src="{up}js/location-webdev.js" defer></script>\n'
    return s.replace('</body>', '  ' + tags + '  </body>', 1)

def service_page(s):  # main + industry pages
    s = LOGOWALL.sub('', s)
    a = s.find('            // ── Render Reels (arc slider) ──')
    if a >= 0:
        b = s.index('            // ── Render Cinematic Videos', a)
        s = s[:a] + '            renderReels(reels);\n\n' + s[b:]
    a = s.find('        function renderReels(')
    if a >= 0:
        s = s[:a] + s[s.index('        async function loadReels', a):]
    s = re.sub(r' *<style>\s*\.reel-arc \{.*?</style>\n', '', s, flags=re.S)
    s = s.replace('      <section class="faq-section" aria-labelledby="video-faq-headline">',
                  PROCESS + '\n      <section class="faq-section" aria-labelledby="video-faq-headline">', 1)
    return assets(s, '../', True)

def location_page(s):
    s, n = re.subn(r' *<section class="pn-section" id="pn-section">.*?</section>\n', lambda _: PROCESS, s, count=1, flags=re.S)
    assert n, 'no process section'
    s, n = re.subn(r' *<section class="portfolio-works">.*?</section>\s*<script data-service="video-editing">.*?</script>\n',
                   '      <div id="reels-slider-container" data-auto></div>\n', s, count=1, flags=re.S)
    assert n, 'no portfolio section'
    return assets(s, '../../../../', False)  # location-webdev.js already loaded

pages = [(MAIN, service_page)]
pages += [(p, service_page) for p in glob.glob('services/content-creation-services-for-*.html')]
pages += [(p, location_page) for p in glob.glob('locations/*/*/services/content-creation-in-*.html')]
done, failed = 0, []
for p, fix in pages:
    raw = read(p)
    if 'reels-arc.js' in raw: continue
    crlf = '\r\n' in raw
    try:
        s = fix(raw.replace('\r\n', '\n'))
        assert 'css/content-creation.css' in s and 'reels-arc.js' in s and s.count('id="pn-section"') == 1 and 'loadGallery' not in s, 'check failed'
    except Exception as e:
        failed.append((p, str(e))); continue
    write(p, s.replace('\n', '\r\n') if crlf else s); done += 1
print(len(pages), 'pages,', done, 'updated,', len(failed), 'failed', failed[:5])
