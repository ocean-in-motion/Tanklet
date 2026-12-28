"""Release to every player.

index.html is the live game and the source for everything. Beta is built from it (tools/beta.py),
so releasing only updates version.json, which makes players get the "A new version of Tanklet is ready" bar.
(The beta copy differs from the live game while the Operation Apex rebuild is being tested; see tools/apex2.py.)
Usage: python3 tools/release.py
"""
import os, re
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
s = open(os.path.join(root, 'index.html'), encoding='utf-8').read()
assert 'TANKLET_BETA=1' not in s and 'betaTag">BETA' not in s, 'beta bits in index.html'
m = re.search(r"const BUILD='([^']+)'", s)
open(os.path.join(root, 'version.json'), 'w').write('{"v":"%s"}\n' % m.group(1))
print('Released version', m.group(1))
