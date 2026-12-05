// Measures every .tag, .big and #cnt of a GTA-series mundo.html in headless Chrome, frame by frame.
//   node medir_etiquetas.mjs <video/compositions/mundo.html> [step_s=0.2]
// Prints JSON {frames, elementos, hallazgos:[{tipo, detalle, t0, t1, grave}]}. grave = blocks the render:
// text < 24 px, > 10 px into the caption band, below y 1248, outside the frame, or an overlap of 30x30 px or more.
// The rest (text 24-31 px, near-touches) are warnings. Used by preflight.py video.
// Uses the puppeteer-core and chrome-headless-shell that HyperFrames already downloaded (npx cache and
// ~/.cache/hyperframes/chrome): nothing new is installed and nothing is sent anywhere except the CDN
// requests for gsap/three that the composition itself makes.
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const MIN_FONT = 32, GRAVE_FONT = 24, BAND = [300, 490], BOTTOM = 1248, VISIBLE = 0.5;
const mundo = path.resolve(process.argv[2]);
const step = parseFloat(process.argv[3] || "0.2");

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

const src = fs.readFileSync(mundo, "utf8");
const inner = (src.match(/<template>([\s\S]*)<\/template>/) || [, src])[1];
const index = path.join(path.dirname(mundo), "..", "index.html");
const libs = fs.existsSync(index) ? (fs.readFileSync(index, "utf8").match(/<script src="[^"]+"><\/script>/g) || []).join("\n") : "";
const html = `<!doctype html><html><head><meta charset="utf-8"><base href="${pathToFileURL(path.dirname(mundo) + path.sep).href}">
<script>window.__timelines = {};</script>${libs}</head>
<body style="margin:0;width:1080px;height:1920px;position:relative;overflow:hidden">${inner}</body></html>`;

const puppeteer = findPuppeteer();
const browser = await puppeteer.launch({ executablePath: findChrome(), headless: true,
  args: ["--allow-file-access-from-files", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
try {
  const page = await browser.newPage();
  page.on("console", (m) => process.stderr.write("[consola] " + m.text() + "\n"));
  page.on("pageerror", (e) => process.stderr.write("[error de página] " + e.message + "\n"));
  await page.setViewport({ width: 1080, height: 1920 });
  await page.setContent(html, { waitUntil: "networkidle0", timeout: 120000 });
  await new Promise((r) => setTimeout(r, 3000));
  const diag = await page.evaluate(() => ({ gsap: typeof gsap, three: typeof THREE, tl: Object.keys(window.__timelines || {}) }));
  process.stderr.write("[diag] " + JSON.stringify(diag) + "\n");
  for (let k = 0; k < 120 && !(await page.evaluate(() => !!(window.__timelines && window.__timelines.mundo))); k++)
    await new Promise((r) => setTimeout(r, 250));
  const res = await page.evaluate((step, MIN_FONT, GRAVE_FONT, BAND, BOTTOM, VISIBLE) => {
    const tl = window.__timelines.mundo, dur = tl.duration();
    const els = [...document.querySelectorAll(".tag, .big, #cnt")];
    const name = (e) => "#" + (e.id || e.className);
    const opac = (e) => { let o = 1; for (let n = e; n && n.nodeType === 1; n = n.parentElement) o *= parseFloat(getComputedStyle(n).opacity); return o; };
    const box = (e) => { const r = document.createRange(); r.selectNodeContents(e); const b = r.getBoundingClientRect();
      return b.width ? b : e.getBoundingClientRect(); };
    const minFont = (e) => { let m = Infinity, who = "";
      const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
      for (let n = w.nextNode(); n; n = w.nextNode()) { if (!n.textContent.trim()) continue;
        const p = n.parentElement, f = parseFloat(getComputedStyle(p).fontSize);
        const sc = p.getBoundingClientRect().height / (p.offsetHeight || 1);   // gsap scale on the way in
        const v = f * (sc > 0.2 && sc < 3 ? sc : 1);
        if (v < m) { m = v; who = n.textContent.trim().slice(0, 30); } }
      return [m, who]; };
    const found = {};
    const add = (tipo, key, detalle, t, grave) => { const k = tipo + key; const f = found[k];
      if (f) { f.t1 = t; f.grave = f.grave || grave; } else found[k] = { tipo, detalle, t0: t, t1: t, grave }; };
    let frames = 0;
    for (let t = 0; t <= dur + 1e-6; t += step) {
      tl.seek(t, false); frames++;
      const vis = [];
      for (const e of els) {
        if (opac(e) < VISIBLE) continue;
        const b = box(e), id = name(e);
        vis.push([id, b]);
        const [mf, who] = minFont(e);
        if (mf < MIN_FONT - 0.5) add("texto pequeño", id, `${id} «${who}» a ${mf.toFixed(0)} px (mínimo ${MIN_FONT})`, t, mf < GRAVE_FONT);
        if (b.bottom > BAND[0] && b.top < BAND[1]) add("banda de subtítulos", id, `${id} ocupa y ${b.top.toFixed(0)}–${b.bottom.toFixed(0)} (banda ${BAND[0]}–${BAND[1]})`, t, Math.min(b.bottom, BAND[1]) - Math.max(b.top, BAND[0]) > 10);
        if (b.bottom > BOTTOM) add("zona inferior", id, `${id} llega a y ${b.bottom.toFixed(0)} (> ${BOTTOM})`, t, true);
        if (b.left < 0 || b.right > 1080) add("borde", id, `${id} sale del cuadro (x ${b.left.toFixed(0)}–${b.right.toFixed(0)})`, t, true);
      }
      for (let i = 0; i < vis.length; i++) for (let j = i + 1; j < vis.length; j++) {
        const [a, A] = vis[i], [c, C] = vis[j];
        const ix = Math.min(A.right, C.right) - Math.max(A.left, C.left), iy = Math.min(A.bottom, C.bottom) - Math.max(A.top, C.top);
        if (ix > 4 && iy > 4) add("solape", a + c, `${a} y ${c} se pisan (${ix.toFixed(0)}×${iy.toFixed(0)} px)`, t, ix >= 30 && iy >= 30);
      }
    }
    return { frames, elementos: els.length, hallazgos: Object.values(found).map((f) => ({ ...f, t0: +f.t0.toFixed(2), t1: +f.t1.toFixed(2) })) };
  }, step, MIN_FONT, GRAVE_FONT, BAND, BOTTOM, VISIBLE);
  console.log(JSON.stringify(res));
} finally {
  await browser.close();
}
