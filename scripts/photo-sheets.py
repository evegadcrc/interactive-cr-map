"""Download photo candidates and lay them out in labeled sheets for a visual check.
Usage: python3 scripts/photo-sheets.py <candidates dir> <thumbs dir> <sheets dir>. Only new places are added each run."""
import concurrent.futures as cf, glob, hashlib, json, os, subprocess, sys, time, urllib.error, urllib.request
C, T, O = sys.argv[1:4]
done_f = f"{O}/done.json"; done = set(json.load(open(done_f))) if os.path.exists(done_f) else set()
def load(f):
    try: return json.load(open(f))
    except ValueError: return []   # still being written by the search
ids = [i for i in (os.path.basename(f)[:-5] for f in sorted(glob.glob(f"{C}/*.json"))) if i not in done and load(f"{C}/{i}.json")]
end = time.time() + 55
def fetch(c):
    f = f"{T}/{hashlib.sha1(c['title'].encode()).hexdigest()[:12]}.jpg"
    if not os.path.exists(f) and time.time() < end:
        try: b = urllib.request.urlopen(urllib.request.Request(c["thumb"], headers={"User-Agent": "photo-credit-tool/1.0"}), timeout=20).read(); open(f, "wb").write(b)
        except urllib.error.HTTPError as e: print(e.code, c["title"][:50]); time.sleep(3)
        except Exception as e: print("skip", e)
    return f
rows = []
with cf.ThreadPoolExecutor(2) as ex:
    jobs = {i: [ex.submit(fetch, c) for c in load(f"{C}/{i}.json")[:3]] for i in ids}
    for i, js in jobs.items():
        cs = load(f"{C}/{i}.json"); r = [{"file": j.result(), "label": f"{n} {c['title'][5:42]}"} for n, (j, c) in enumerate(zip(js, cs)) if os.path.exists(j.result())]
        if r: rows.append({"id": i, "items": r}); done.add(i)
start = len(glob.glob(f"{O}/*.jpg"))
json.dump({"rows": rows, "start": start, "out": O}, open(f"{O}/job.json", "w"))
subprocess.run(["node", "scripts/photo-sheets.js", f"{O}/job.json"], check=True)
json.dump(sorted(done), open(done_f, "w"))
print(len(rows), "places on sheets")
