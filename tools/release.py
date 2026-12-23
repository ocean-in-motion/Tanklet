"""Release the tested beta to every player.

Copies the beta build back into index.html (removing the beta-only bits) and updates version.json,
so players get the "A new version of Tanklet is ready" bar.
Usage: python3 tools/release.py
"""
import os, re
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
s = open(os.path.join(root, 'beta', 'index.html'), encoding='utf-8').read()
s = re.sub(r'<head>\n<base href="\.\./">\n<script>window\.TANKLET_BETA=1</script>\n<style>#betaTag\{.*?</style>\n', '<head>', s, count=1, flags=re.S)
s = s.replace('<div id="betaTag">BETA</div>\n', '', 1)
s = s.replace("location.origin+location.pathname.replace(/beta\\/(index\\.html)?$/,'')", 'location.origin+location.pathname')
assert 'TANKLET_BETA=1' not in s and 'betaTag">BETA' not in s, 'beta bits still present'
open(os.path.join(root, 'index.html'), 'w', encoding='utf-8').write(s)
m = re.search(r"const BUILD='([^']+)'", s)
open(os.path.join(root, 'version.json'), 'w').write('{"v":"%s"}\n' % m.group(1))
print('Released version', m.group(1), 'to index.html')
