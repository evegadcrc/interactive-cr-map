/* eslint-disable @typescript-eslint/no-require-imports */
// Helper for photo-sheets.py: 2 places across, 3 candidates each, 8 rows a sheet.
const sharp = require("sharp"), fs = require("fs");
const { rows, start, out } = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const W = 300, H = 200, L = 34, X = W * 3 + 20, esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
(async () => {
  for (let k = 0, n = start; k < rows.length; k += 12, n++) {
    const part = rows.slice(k, k + 12), layers = [];
    await Promise.all(part.map(async (r, i) => {
      const x = (i % 2) * X, y = Math.floor(i / 2) * (H + L);
      layers.push({ left: x, top: y, input: Buffer.from(`<svg width="${X}" height="${L}"><rect width="100%" height="100%" fill="#ffcd1f"/><text x="4" y="14" font-family="Arial" font-weight="bold" font-size="14">${esc(r.id)}</text>${r.items.map((t, j) => `<text x="${j * W + 4}" y="29" font-family="Arial" font-size="12">${esc(t.label)}</text>`).join("")}</svg>`) });
      for (const [j, t] of r.items.entries()) layers.push({ left: x + j * W, top: y + L, input: await sharp(t.file).resize(W - 4, H, { fit: "cover" }).toBuffer() });
    }));
    await sharp({ create: { width: X * 2, height: Math.ceil(part.length / 2) * (H + L), channels: 3, background: "#222" } }).composite(layers).jpeg({ quality: 80 }).toFile(`${out}/${String(n).padStart(2, "0")}.jpg`);
  }
})();
