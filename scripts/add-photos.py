"""Turn approved picks into site photos with credit.
Usage: python3 scripts/add-photos.py <candidates dir> <thumbs dir>. Reads data/photo-picks.json ({place id: candidate number, or [number, Spanish alt, English alt]}),
writes public/photos/<id>.webp and data/photos.json. Only pick a photo after looking at it."""
import hashlib, json, os, subprocess, sys
C, T = sys.argv[1:3]
picks = json.load(open("data/photo-picks.json")); names = {p["id"]: p["name"] for p in json.load(open("data/build/places.json"))}
out = json.load(open("data/photos.json")) if os.path.exists("data/photos.json") else {}
os.makedirs("public/photos", exist_ok=True)
jobs = []
for i, n in picks.items():
    if i in out: continue
    n, es, en = n if isinstance(n, list) else (n, names[i], names[i])
    assert i in names, f"unknown place {i}"
    c = json.load(open(f"{C}/{i}.json"))[n]
    src = f"{T}/{hashlib.sha1(c['title'].encode()).hexdigest()[:12]}.jpg"
    jobs.append([src, f"public/photos/{i}.webp"])
    out[i] = {"src": f"/photos/{i}.webp", **{k: c[k] for k in ("author", "license", "license_url", "page_url")}, "alt_es": es, "alt_en": en}
    out[i]["author"] = c["author"].split("@")[0]  # some authors sign with an email address
js = 'const s=require("sharp");Promise.all(JSON.parse(process.argv[1]).map(async([a,b])=>{const r=await s(a).rotate().webp({quality:78}).toFile(b);return[b,r.width,r.height]})).then(x=>console.log(JSON.stringify(x)))'
for f, w, h in json.loads(subprocess.run(["node", "-e", js, json.dumps(jobs)], check=True, capture_output=True, text=True).stdout):
    out[os.path.basename(f)[:-5]].update(width=w, height=h)
json.dump(dict(sorted(out.items())), open("data/photos.json", "w"), ensure_ascii=False, indent=1)
print(len(jobs), "added,", len(out), "in total")
