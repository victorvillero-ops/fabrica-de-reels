// Mide todos los grupos de caption de compositions/subtitulos.html: alto, ancho, banda y 300-480 y tiempos de cada palabra.
//   node medir_captions.mjs <video/compositions/subtitulos.html>      (código 1 = algo se sale o dura poco)
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { createRequire } from "node:module";
const f = path.resolve(process.argv[2]), src = fs.readFileSync(f, "utf8");
function newest(dirs) { return dirs.filter(Boolean).sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs)[0]; }
function findPuppeteer() {
  const base = path.join(process.env.LOCALAPPDATA || "", "npm-cache", "_npx");
  const dirs = fs.existsSync(base) ? fs.readdirSync(base).map((d) => path.join(base, d, "node_modules")) : [];
  const globalNm = path.join(process.env.APPDATA || "", "npm", "node_modules", "hyperframes", "node_modules");
  const ok = [...dirs, globalNm].filter((d) => fs.existsSync(path.join(d, "puppeteer-core", "package.json")));
  const d = newest(ok);
  if (!d) throw new Error("No encuentro puppeteer-core en la caché de npx de HyperFrames (ejecuta un 'check' de HyperFrames una vez).");
  return createRequire(path.join(d, "x.js"))("puppeteer-core");
}
function findChrome() {
  const base = path.join(os.homedir(), ".cache", "hyperframes", "chrome");
  const found = [];
  const walk = (p, depth) => { if (depth > 5 || !fs.existsSync(p)) return;
    for (const e of fs.readdirSync(p, { withFileTypes: true })) {
      const q = path.join(p, e.name);
      if (e.isDirectory()) walk(q, depth + 1);
      else if (/^chrome(-headless-shell)?\.exe$/i.test(e.name)) found.push(q);
    } };
  walk(base, 0);
  const c = newest(found);
  if (!c) throw new Error("No encuentro chrome-headless-shell en ~/.cache/hyperframes/chrome.");
  return c;
}

const inner = src.match(/<template>([\s\S]*?)<script>/)[1];
const on = Object.fromEntries([...src.matchAll(/tl\.set\("#(su-\d+-\d+)", .*?, ([\d.]+)\);/g)].map((m) => [m[1], +m[2]]));
const browser = await findPuppeteer().launch({ executablePath: findChrome(), headless: true });
let malos = 0;
try {
  const page = await browser.newPage(); await page.setViewport({ width: 1080, height: 1920 });
  await page.setContent(`<body style="margin:0;position:relative;width:1080px;height:1920px">${inner}</body>`);
  await page.evaluate(() => document.fonts.ready);
  const gs = await page.evaluate(() => [...document.querySelectorAll(".grp")].map((e) => { const r = document.createRange(); r.selectNodeContents(e.firstElementChild); const b = r.getBoundingClientRect();
    return { t: e.textContent, ini: +e.dataset.start, d: +e.dataset.duration, x0: b.left, x1: b.right, y0: b.top, y1: b.bottom, w: [...e.querySelectorAll(".w")].map((s) => s.id) }; }));
  for (const c of gs) { const u = c.ini + c.d - Math.max(...c.w.map((i) => on[i])), m = [];
    if (c.y0 < 298 || c.y1 > 482) m.push(`alto y ${c.y0.toFixed(0)}-${c.y1.toFixed(0)}`); if (c.x0 < 90 || c.x1 > 990) m.push(`ancho x ${c.x0.toFixed(0)}-${c.x1.toFixed(0)}`);
    if (c.d < 0.5) m.push(`dura ${c.d.toFixed(2)} s`); if (u < 0.18) m.push(`última palabra ${u.toFixed(2)} s`);
    if (m.length) { malos++; console.log(`FALLA ${c.ini.toFixed(2)} s «${c.t}»: ${m.join(", ")}`); } }
  console.log(`${gs.length} grupos, ${malos} con fallos; duración mínima ${Math.min(...gs.map((c) => c.d)).toFixed(2)} s`);
} finally { await browser.close(); }
process.exit(malos ? 1 : 0);
