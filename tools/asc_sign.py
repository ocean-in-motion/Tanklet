"""Signing for the cloud iPhone build (GitHub Actions), using the App Store Connect API key.

  python3 tools/asc_sign.py setup     makes a temporary Apple Distribution certificate and App Store
                                      profiles for the app and its widget, installs them in a temporary
                                      keychain and sets them on the Xcode project
  python3 tools/asc_sign.py cleanup   deletes those profiles and revokes the certificate

Needs: ASC_KEY_ID, ASC_ISSUER_ID, APPLE_TEAM_ID and the key file at ~/private_keys/AuthKey_<id>.p8.
Nothing secret is printed.
"""
import base64, json, os, re, subprocess, sys, time, uuid, urllib.request, urllib.error
import jwt  # PyJWT

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PROJ = os.path.join(ROOT, 'app/ios/App/App.xcodeproj/project.pbxproj')
STATE = os.path.expanduser('~/asc_sign_state.json')
KC = os.path.expanduser('~/Library/Keychains/tanklet-ci.keychain-db')
KC_PW = uuid.uuid4().hex
BUNDLES = {'app.tanklet': '504EC3031FED79650016851F', 'app.tanklet.TankletWidget': '7A11E700000000000000A00B'}
KID, ISS, TEAM = os.environ['ASC_KEY_ID'], os.environ['ASC_ISSUER_ID'], os.environ['APPLE_TEAM_ID']
KEY = open(os.path.expanduser(f'~/private_keys/AuthKey_{KID}.p8')).read()


def token():
    now = int(time.time())
    return jwt.encode({'iss': ISS, 'iat': now, 'exp': now + 1100, 'aud': 'appstoreconnect-v1'}, KEY,
                      algorithm='ES256', headers={'kid': KID, 'typ': 'JWT'})


def api(method, path, body=None):
    req = urllib.request.Request('https://api.appstoreconnect.apple.com' + path, method=method,
                                 data=json.dumps(body).encode() if body is not None else None,
                                 headers={'Authorization': 'Bearer ' + token(), 'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(req) as r:
            t = r.read()
            return json.loads(t) if t else {}
    except urllib.error.HTTPError as e:
        msg = e.read().decode(errors='replace')
        sys.exit(f'App Store Connect said {e.code} for {method} {path.split("?")[0]}: {msg[:600]}')


def sh(*a, **k):
    return subprocess.run(a, check=True, capture_output=True, text=True, **k).stdout


def setup():
    st = {'profiles': [], 'cert': None}
    tmp = os.path.expanduser('~/asc_tmp'); os.makedirs(tmp, exist_ok=True)
    # 1. a temporary distribution certificate
    sh('openssl', 'req', '-new', '-newkey', 'rsa:2048', '-nodes', '-keyout', f'{tmp}/k.pem', '-out', f'{tmp}/c.csr',
       '-subj', '/CN=Tanklet CI/O=OIM COLLECTIVE LLC/C=US')
    csr = open(f'{tmp}/c.csr').read()
    r = api('POST', '/v1/certificates', {'data': {'type': 'certificates', 'attributes': {'certificateType': 'DISTRIBUTION', 'csrContent': csr}}})
    st['cert'] = r['data']['id']; json.dump(st, open(STATE, 'w'))
    open(f'{tmp}/c.cer', 'wb').write(base64.b64decode(r['data']['attributes']['certificateContent']))
    sh('openssl', 'x509', '-inform', 'DER', '-in', f'{tmp}/c.cer', '-out', f'{tmp}/c.crt')
    p12pw = uuid.uuid4().hex
    base = ['openssl', 'pkcs12', '-export', '-inkey', f'{tmp}/k.pem', '-in', f'{tmp}/c.crt', '-out', f'{tmp}/c.p12', '-passout', 'pass:' + p12pw]
    # OpenSSL 3 needs -legacy for a .p12 the macOS keychain can read; LibreSSL has no such option
    if subprocess.run(base[:3] + ['-legacy'] + base[3:], capture_output=True).returncode != 0:
        sh(*base)
    # 2. a temporary keychain holding it
    subprocess.run(['security', 'delete-keychain', KC], capture_output=True)
    sh('security', 'create-keychain', '-p', KC_PW, KC)
    sh('security', 'set-keychain-settings', '-lut', '21600', KC)
    sh('security', 'unlock-keychain', '-p', KC_PW, KC)
    sh('security', 'import', f'{tmp}/c.p12', '-P', p12pw, '-A', '-t', 'cert', '-f', 'pkcs12', '-k', KC)
    sh('security', 'set-key-partition-list', '-S', 'apple-tool:,apple:,codesign:', '-s', '-k', KC_PW, KC)
    kcs = [l.strip().strip('"') for l in sh('security', 'list-keychains', '-d', 'user').splitlines() if l.strip()]
    sh('security', 'list-keychains', '-d', 'user', '-s', KC, *kcs)
    # Apple's intermediate certificate, so the identity is valid
    ok = subprocess.run(['curl', '-fsSL', '-o', f'{tmp}/wwdr.cer', 'https://www.apple.com/certificateauthority/AppleWWDRCAG3.cer'])
    if ok.returncode == 0:
        subprocess.run(['security', 'import', f'{tmp}/wwdr.cer', '-k', KC, '-A'], capture_output=True)
    for f in ('k.pem', 'c.p12'):
        os.remove(f'{tmp}/{f}')
    print('Temporary distribution certificate installed')
    # 3. App Store profiles for the app and the widget
    pdirs = [os.path.expanduser('~/Library/MobileDevice/Provisioning Profiles'),
             os.path.expanduser('~/Library/Developer/Xcode/UserData/Provisioning Profiles')]
    for d in pdirs: os.makedirs(d, exist_ok=True)
    names = {}
    for bid in BUNDLES:
        found = api('GET', '/v1/bundleIds?filter[identifier]=' + bid + '&limit=20')['data']
        m = [b for b in found if b['attributes']['identifier'] == bid]
        if not m: sys.exit(f'Bundle ID {bid} is not registered in your Apple developer account')
        name = f'Tanklet CI {bid} {int(time.time())}'
        p = api('POST', '/v1/profiles', {'data': {'type': 'profiles', 'attributes': {'name': name, 'profileType': 'IOS_APP_STORE'},
                'relationships': {'bundleId': {'data': {'type': 'bundleIds', 'id': m[0]['id']}},
                                  'certificates': {'data': [{'type': 'certificates', 'id': st['cert']}]}}}})
        st['profiles'].append(p['data']['id']); json.dump(st, open(STATE, 'w'))
        raw = base64.b64decode(p['data']['attributes']['profileContent'])
        puuid = p['data']['attributes']['uuid']
        for d in pdirs: open(os.path.join(d, puuid + '.mobileprovision'), 'wb').write(raw)
        names[bid] = name
        print('Profile ready for', bid)
    # 4. manual signing on the project's Release settings for each target
    s = open(PROJ).read()
    for bid, tgt in BUNDLES.items():
        lm = re.search(re.escape(tgt) + r' /\* [^*]+ \*/ = \{[^}]*?buildConfigurationList = (\w+)', s, re.S)
        cl = lm.group(1)
        block = re.search(re.escape(cl) + r' /\*[^*]*\*/ = \{.*?buildConfigurations = \((.*?)\);', s, re.S).group(1)
        for cid in re.findall(r'(\w{24}) /\* Release \*/', block):
            i = s.index(cid + ' /* Release */ = {')
            j = s.index('buildSettings = {', i) + len('buildSettings = {')
            e = s.index('\n\t\t\t};', j)
            body = s[j:e]
            body = re.sub(r'\n\t*"?(CODE_SIGN_STYLE|DEVELOPMENT_TEAM|CODE_SIGN_IDENTITY(\[sdk=iphoneos\*\])?|PROVISIONING_PROFILE_SPECIFIER)"? = [^;]*;', '', body)
            add = (f'\n\t\t\t\tCODE_SIGN_STYLE = Manual;\n\t\t\t\tDEVELOPMENT_TEAM = {TEAM};\n\t\t\t\tCODE_SIGN_IDENTITY = "Apple Distribution";'
                   f'\n\t\t\t\t"CODE_SIGN_IDENTITY[sdk=iphoneos*]" = "Apple Distribution";\n\t\t\t\tPROVISIONING_PROFILE_SPECIFIER = "{names[bid]}";')
            s = s[:j] + add + body + s[e:]
    s = s.replace('CODE_SIGN_IDENTITY = "iPhone Developer";', 'CODE_SIGN_IDENTITY = "Apple Distribution";')
    open(PROJ, 'w').write(s)
    opts = {'method': 'app-store-connect', 'destination': 'upload', 'signingStyle': 'manual', 'teamID': TEAM,
            'signingCertificate': 'Apple Distribution', 'provisioningProfiles': names, 'manageAppVersionAndBuildNumber': False,
            'uploadSymbols': True}
    import plistlib
    plistlib.dump(opts, open(os.path.expanduser('~/ExportOptions.plist'), 'wb'))
    print('Project set for App Store signing')


def cleanup():
    if not os.path.exists(STATE): return
    st = json.load(open(STATE))
    for pid in st.get('profiles', []):
        try: api('DELETE', '/v1/profiles/' + pid)
        except SystemExit as e: print('could not delete a profile:', e)
    if st.get('cert'):
        try: api('DELETE', '/v1/certificates/' + st['cert']); print('Temporary certificate revoked')
        except SystemExit as e: print('could not revoke the certificate:', e)
    subprocess.run(['security', 'delete-keychain', KC], capture_output=True)
    os.remove(STATE)


if __name__ == '__main__':
    {'setup': setup, 'cleanup': cleanup}[sys.argv[1]]()
