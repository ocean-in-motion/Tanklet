"""Build the beta copy of Tanklet from index.html.

The beta lives at tanklet.app/beta/ and is where every change goes first.
It loads the same sounds and pictures as the real game, shows a BETA badge, and any links it makes
(shared maps, password reset) point at the real game.
Usage: python3 tools/beta.py            (writes beta/index.html and beta/version.json from index.html)
       python3 tools/beta.py SOURCE     (build from another file)
       python3 tools/beta.py --apex1    (beta with the original Operation Apex)
"""
import os, re, sys
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_a = [a for a in sys.argv[1:] if not a.startswith('--')]
src = _a[0] if _a else os.path.join(root, 'index.html')
s = open(src, encoding='utf-8').read()
inject = ('<base href="../">\n<script>window.TANKLET_BETA=1</script>\n'
          '<style>#betaTag{position:fixed;left:8px;bottom:8px;z-index:95;font:800 11px Outfit,system-ui,sans-serif;'
          'letter-spacing:.12em;color:#041417;background:#ffd34d;border-radius:6px;padding:3px 7px;pointer-events:none}</style>\n')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import apex2
# beta runs the Operation Apex rebuild; the live game keeps the original until it launches
if '--apex1' not in sys.argv:
    s = apex2.swap(s)
assert s.count('<head>') >= 1
s = s.replace('<head>', '<head>\n' + inject, 1)
s = s.replace('location.origin+location.pathname', "location.origin+location.pathname.replace(/beta\\/(index\\.html)?$/,'')")
s = s.replace('<body>', '<body>\n<div id="betaTag">BETA</div>', 1) if '<body>' in s else s.replace('<div class="app">', '<div id="betaTag">BETA</div>\n<div class="app">', 1)
os.makedirs(os.path.join(root, 'beta'), exist_ok=True)
open(os.path.join(root, 'beta', 'index.html'), 'w', encoding='utf-8').write(s)
m = re.search(r"const BUILD='([^']+)'", s)
open(os.path.join(root, 'beta', 'version.json'), 'w').write('{"v":"%s"}\n' % (m.group(1) if m else '0'))
print('beta/index.html built from', os.path.relpath(src, root), 'version', m.group(1) if m else '?')
