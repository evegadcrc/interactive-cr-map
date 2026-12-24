// Usage: node scripts/make-terrain.mjs [--all]
// For places without a photo: a shaded relief picture of the real land around them, about 30 km wide.
// Also makes the small round-pin crops for places with one. Elevation: AWS Terrain Tiles.
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import sharp from "sharp";
const Z = 12, W = 800, H = 600, T = 256, all = process.argv.includes("--all");
const places = JSON.parse(readFileSync("data/build/places.json", "utf8"));
mkdirSync("public/terrain", { recursive: true }); mkdirSync("public/pins", { recursive: true });
const cache = new Map();
const tile = (x, y) => {
  const k = `${x}/${y}`;
  if (!cache.has(k)) cache.set(k, (async () => {
    for (let n = 0; ; n++) try {
      const r = await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${k}.png`);
      if (!r.ok) throw new Error(`${r.status} ${k}`);
      const d = await sharp(Buffer.from(await r.arrayBuffer())).removeAlpha().raw().toBuffer(), e = new Float32Array(T * T);
      for (let i = 0; i < e.length; i++) e[i] = d[i * 3] * 256 + d[i * 3 + 1] + d[i * 3 + 2] / 256 - 32768;
      return e;
    } catch (err) { if (n === 2) throw err; }
  })());
  return cache.get(k);
};
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
async function relief(p) {
  const f = `public/terrain/${p.id}.webp`;
  if (existsSync(f) && !all) return;
  const n = 2 ** Z * T, r = (p.lat * Math.PI) / 180;
  const x0 = Math.round(((p.lon + 180) / 360) * n - W / 2) - 1, y0 = Math.round(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n - H / 2) - 1;
  const w = W + 2, h = H + 2, e = new Float32Array(w * h), jobs = [];
  for (let ty = Math.floor(y0 / T); ty <= Math.floor((y0 + h - 1) / T); ty++) for (let tx = Math.floor(x0 / T); tx <= Math.floor((x0 + w - 1) / T); tx++)
    jobs.push(tile(tx, ty).then((d) => { for (let y = Math.max(y0, ty * T); y < Math.min(y0 + h, (ty + 1) * T); y++) for (let x = Math.max(x0, tx * T); x < Math.min(x0 + w, (tx + 1) * T); x++) e[(y - y0) * w + x - x0] = d[(y - ty * T) * T + x - tx * T]; }));
  await Promise.all(jobs);
  const out = Buffer.alloc(W * H * 3), m = 37.4 * 2, sun = [-0.58, -0.58, 0.57];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y + 1) * w + x + 1, z = e[i];
    let c;
    const sea = mix([104, 140, 146], [58, 96, 106], Math.min(1, Math.max(0, -z) / 400));
    // Elevation this close to zero is noise along the coast, so fade it into the sea.
    const land = Math.min(1, Math.max(0, (z - 1.5) / 3));
    if (land === 0) c = sea;
    else {
      const dx = ((e[i + 1] - e[i - 1]) / m) * 2.6, dy = ((e[i + w] - e[i - w]) / m) * 2.6, l = Math.hypot(dx, dy, 1);
      const s = Math.max(0, (-dx * sun[0] - dy * sun[1] + sun[2]) / l);
      const base = z < 1200 ? mix([112, 132, 104], [92, 120, 92], z / 1200) : mix([92, 120, 92], [150, 146, 122], Math.min(1, (z - 1200) / 2200));
      c = mix(sea, base.map((v) => v * (0.42 + s * 0.98)), land);
    }
    for (let k = 0; k < 3; k++) out[(y * W + x) * 3 + k] = Math.min(255, c[k]);
  }
  await sharp(out, { raw: { width: W, height: H, channels: 3 } }).resize(1200).webp({ quality: 72 }).toFile(f);
}
const queue = [...places], fail = [];
await Promise.all(Array.from({ length: 6 }, async () => {
  for (let p; (p = queue.shift()); ) try {
    if (!p.photo) await relief(p);
    else if (all || !existsSync(`public/pins/${p.id}.webp`)) await sharp(`public${p.photo.src}`).resize(96, 96, { fit: "cover", position: "attention" }).webp({ quality: 75 }).toFile(`public/pins/${p.id}.webp`);
  } catch (e) { fail.push(`${p.id}: ${e.message}`); }
}));
console.log(places.length - fail.length, "done", fail.length, "failed", fail.slice(0, 5));
