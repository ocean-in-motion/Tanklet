# Copies every sound changed in Admin > Sounds into sfx/ so it becomes the game's original.
# The volume is built into the new file. Admin clears its own changes once it sees them here.
import json, os, subprocess, sys, tempfile, urllib.request

SB = "https://ecdtrsffsqnlykwesond.supabase.co"
KEY = "sb_publishable_DrOARyTj_6sxfwrKohUE_w_CWe7C_s0"  # public key, same one the game uses
OK_PREFIX = SB + "/storage/v1/object/public/sounds/"

req = urllib.request.Request(SB + "/rest/v1/rpc/tk_sounds_get", data=b"{}", method="POST",
    headers={"apikey": KEY, "Authorization": "Bearer " + KEY, "Content-Type": "application/json"})
changes = json.load(urllib.request.urlopen(req)) or {}
manifest = json.load(open("sfx/sounds.json"))
kinds = {s["key"]: s["kind"] for g in manifest["groups"] for s in g["sounds"]}
baked_path = "sfx/baked.json"
baked = json.load(open(baked_path)) if os.path.exists(baked_path) else {}

only = os.environ.get("ONLY", "").strip()
file_ = os.environ.get("FILE", "").strip()
if only and file_:
    if not file_.startswith(only + "/") or ".." in file_:
        sys.exit("file must be in that sound's own folder")
    changes = {only: {"url": OK_PREFIX + file_, "vol": float(os.environ.get("VOL") or 1)}}
done = []
for key, c in sorted(changes.items()):
    if only and key != only:
        continue
    if key not in kinds or not key.replace("_", "").isalnum():
        print("skip unknown", key); continue
    url, vol = c.get("url"), float(c.get("vol") if c.get("vol") is not None else 1)
    out = f"sfx/{key}.mp3"
    with tempfile.TemporaryDirectory() as td:
        if url:
            if not url.startswith(OK_PREFIX):
                print("skip odd url", key); continue
            src = os.path.join(td, "src")
            urllib.request.urlretrieve(url, src)
        elif os.path.exists(out):
            src = os.path.join(td, "src.mp3"); open(src, "wb").write(open(out, "rb").read())
        else:
            baked[key] = {"src": None, "vol": vol, "file": False, "volonly": True}  # built-in sound: keep its new volume
            done.append(key); continue
        q = "4" if kinds[key] == "music" else "3"
        r = subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", src, "-map", "0:a", "-af", f"volume={vol}",
                            "-codec:a", "libmp3lame", "-q:a", q, out])
        if r.returncode != 0:
            print("could not convert", key); continue
    baked[key] = {"src": url, "vol": vol, "file": kinds[key] in ("code", "pack")}
    done.append(key)

json.dump(baked, open(baked_path, "w"), indent=1, sort_keys=True)
print("Saved as originals:", ", ".join(done) or "nothing")
