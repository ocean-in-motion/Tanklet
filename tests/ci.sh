#!/usr/bin/env bash
# Runs Tanklet's two main test suites against the game in this repo.
# Used by GitHub Actions on every push (see .github/workflows/tests.yml). Exits non-zero if any check fails.
set -u
REPO="$(cd "$(dirname "$0")/.." && pwd)"
# the tests expect the game at /home/claude/tankie and work in /tmp/shots
sudo mkdir -p /home/claude && sudo ln -sfn "$REPO" /home/claude/tankie
mkdir -p /tmp/shots/srv2 && cp "$REPO"/tests/*.py /tmp/shots/ && cp -r "$REPO"/. /tmp/shots/srv2/
cd /tmp/shots
# keep the tests offline: block the real servers so the built-in stand-ins are used
for f in verify.py suite.py; do sed -i "s|'--no-sandbox'|'--no-sandbox','--host-resolver-rules=MAP cdn.jsdelivr.net 0.0.0.0, MAP *.supabase.co 0.0.0.0, MAP accounts.google.com 0.0.0.0'|" "$f"; done
(cd /tmp/shots/srv2 && python3 -m http.server 8769 >/dev/null 2>&1 &)
sleep 2
fails=0
# the live game, then the beta copy (built fresh from index.html)
(cd "$REPO" && python3 tools/beta.py) && cp -r "$REPO"/beta/. /tmp/shots/srv2/beta/
for which in live beta; do
  echo "=== Testing the $which game ==="
  if [ "$which" = beta ]; then TANKLET_BETA=1 python3 make_t.py; else python3 make_t.py; fi
  python3 verify.py | tee verify.log
  python3 suite.py | tee suite.log
  grep -q "SUMMARY [0-9]* passed, 0 failed" verify.log || fails=1
  grep -q "SUMMARY: [0-9]* passed, 0 failed" suite.log || fails=1
done
if [ "$fails" = 1 ]; then echo "::error::Some Tanklet checks failed. See the logs above."; exit 1; fi
echo "All Tanklet checks passed."
