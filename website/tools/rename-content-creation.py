"""One-off: video-editing URLs -> content-creation (files, links, sitemap, redirects). Idempotent."""
import os, re, json, glob

PAGE = r'(-in-[a-z0-9-]+|-services-for-[a-z-]+-business)'
URLS = [
    (re.compile(r'video-editing' + PAGE + r'?\.html'), r'content-creation\1.html'),
    (re.compile(r'(services/(?:detailed/)?)video-editing(?![-.\w])'), r'\1content-creation'),
    (re.compile(r'video-editing(-in-:city)'), r'content-creation\1'),
    # link label: the service is called Content Creation
    (re.compile(r'(<a\b[^>]*content-creation[^>]*>(?:\s*<[^/a][^>]*>)*\s*)Video Editing(\s*<)'), r'\1Content Creation\2'),
]

def fix(s):
    for rx, to in URLS:
        s = rx.sub(to, s)
    return s

def rw(path, fn):
    s = open(path, encoding='utf-8', newline='').read()
    n = fn(s)
    if n != s:
        open(path, 'w', encoding='utf-8', newline='').write(n)
        return 1
    return 0

assert fix('/services/video-editing.html') == '/services/content-creation.html'
assert fix('/a/video-editing-in-patna.html') == '/a/content-creation-in-patna.html'
assert fix('nav/video-editing.webp') == 'nav/video-editing.webp'

changed = 0
for root, dirs, files in os.walk('.'):
    dirs[:] = [d for d in dirs if d not in ('node_modules', 'tools', 'purge-output')]
    for f in files:
        # redirect configs are handled below so old sources stay intact
        if f.endswith(('.html', '.xml', '.txt', '.js')):
            changed += rw(os.path.join(root, f), fix)

old = [p.replace('\\', '/') for p in glob.glob('**/video-editing*.html', recursive=True)]
for p in old:
    d, f = os.path.split(p)
    os.rename(p, os.path.join(d, f.replace('video-editing', 'content-creation', 1)))
if os.path.isdir('services/detailed/video-editing'):
    os.rename('services/detailed/video-editing', 'services/detailed/content-creation')

# --- redirects: retarget existing ones, then add old -> new
def dest(s):  # only rewrite destinations, never sources
    s = re.sub(r'("destination":\s*"[^"]*")', lambda m: fix(m[1]), s)
    s = re.sub(r'(?m)^(/\S+\s+)(\S+)(\s+30\d)', lambda m: m[1] + fix(m[2]) + m[3], s)
    return re.sub(r'(?m)^(RewriteRule \S+ )(\S+)', lambda m: m[1] + fix(m[2]), s)
for c in ('.htaccess', '_redirects', 'redirects.json'):
    rw(c, dest)

def htaccess(s):
    if 'content-creation$2' in s: return s
    nl = '\r\n' if '\r\n' in s else '\n'
    rule = ('# video-editing -> content-creation' + nl +
            'RewriteRule ^(.*services/(?:detailed/)?)video-editing' + PAGE + r'?(\.html|/)?$ /$1content-creation$2$3 [R=301,L]' + nl + nl)
    return s.replace('# === LEGACY REDIRECTS ===', rule + '# === LEGACY REDIRECTS ===', 1)

pairs = [('/' + p, '/' + p.replace('video-editing', 'content-creation')) for p in sorted(old)]
pairs += [(a[:-5], b) for a, b in pairs if a.startswith('/services/')]
pairs += [('/services/detailed/video-editing/', '/services/detailed/content-creation/')]
def netlify(s):
    if not old or '# video-editing -> content-creation' in s: return s
    return '# video-editing -> content-creation\n' + ''.join(f'{a}  {b}  301\n' for a, b in pairs) + s

def vercel(s):
    if 'video-editing-in-:slug' in s: return s
    r = [('/locations/:state/:city/services/video-editing-in-:slug.html', '/locations/:state/:city/services/content-creation-in-:slug.html'),
         ('/services/video-editing-services-for-:slug.html', '/services/content-creation-services-for-:slug.html'),
         ('/services/video-editing.html', '/services/content-creation.html'),
         ('/services/video-editing', '/services/content-creation.html'),
         ('/services/detailed/video-editing/', '/services/detailed/content-creation/')]
    add = ''.join('\n' + json.dumps({"source": a, "destination": b, "statusCode": 301}, indent=2) + ',' for a, b in r)
    n = re.sub(r'("redirects":\s*\[)', lambda m: m[1] + add, s, count=1)
    json.loads(n)
    return n

rw('.htaccess', htaccess); rw('_redirects', netlify); rw('redirects.json', vercel)
print('edited', changed, 'renamed', len(old))
