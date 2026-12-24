"""Find openly licensed photo candidates on Wikimedia Commons for every researched place.
Usage: python3 scripts/find-photos.py <out dir>. Skips places already searched. Candidates still need a visual check."""
import glob, html, json, os, re, sys, time, urllib.error, urllib.parse, urllib.request
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
UA = {"User-Agent": "photo-credit-tool/1.0"}
OK = re.compile(r"^(cc0|public domain|pd|cc by(-sa)? [1-4]\.[05])", re.I)
BAD = re.compile(r"\b(map|mapa|logo|escudo|flag|bandera|diagram|plano|stamp|satellite|landsat|sentinel|iss0|specimen)\b", re.I)
def get(url):
    """One request at a time, waiting as long as Wikimedia asks when it says to slow down."""
    for n in range(4):
        time.sleep(1.5)
        try: return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=15).read()
        except urllib.error.HTTPError as e:
            if e.code != 429 or n == 3: raise
            time.sleep(int(e.headers.get("retry-after") or 60) + 2)
def search(p):
    f = f"{OUT}/{p['id']}.json"
    if os.path.exists(f): return p["id"], "cached"
    found = {}
    name = re.sub(r"\(.*?\)|,.*", "", p["name"]).strip()
    # By name first. If that finds nothing, by photos geotagged close to the place.
    tries = [{"generator": "search", "gsrsearch": f"{name} Costa Rica filetype:bitmap", "gsrnamespace": 6, "gsrlimit": 12}]
    if p["coord_quality"] != "approx": tries.append({"generator": "geosearch", "ggscoord": f"{p['lat']}|{p['lon']}", "ggsradius": 1500, "ggsnamespace": 6, "ggslimit": 20})
    for how in tries:
        if found: break
        u = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode({"action": "query", "format": "json", **how, "prop": "imageinfo", "iiprop": "url|size|extmetadata", "iiurlwidth": 1280})
        for x in sorted(json.loads(get(u)).get("query", {}).get("pages", {}).values(), key=lambda x: x.get("index", 0)):
            if "imageinfo" not in x: continue
            i = x["imageinfo"][0]; m = i["extmetadata"]; g = lambda k: html.unescape(re.sub(r"<[^>]+>", "", m.get(k, {}).get("value", ""))).strip()
            if i["width"] < 1200 or i["width"] < i["height"] * .7 or not OK.match(g("LicenseShortName")) or BAD.search(x["title"]) or not g("Artist"): continue
            found.setdefault(x["title"], {"title": x["title"], "thumb": i["thumburl"], "page_url": i["descriptionurl"], "author": g("Artist")[:80], "license": g("LicenseShortName"), "license_url": g("LicenseUrl") or i["descriptionurl"], "desc": g("ImageDescription")[:200], "by": how["generator"]})
    json.dump(list(found.values())[:4], open(f, "w"), ensure_ascii=False, indent=1)
    return p["id"], len(found)
places = [p for f in sorted(glob.glob("data/research/places/*.json")) for p in json.load(open(f))]
for p in places:
    try: r = search(p); print(*r, flush=True)
    except Exception as e: print("failed:", p["id"], e, flush=True)
print(len(places), "places")
