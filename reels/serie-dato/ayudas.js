// «undatoenunminuto»: ayudas de dibujo. Todo es función pura de t (segundos). g = contexto 2D de 1080x1920.
const g = document.getElementById("lienzo").getContext("2d");
const C = { tinta: "#10142B", tinta2: "#1E2550", tinta3: "#2C3570", crema: "#FFF3D6", cremaO: "#D9C391",
  amarillo: "#FFC83D", amarilloO: "#C28F12", acento: CFG.acento };
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const lerp = (a, b, u) => a + (b - a) * u;
const eo = (x) => 1 - Math.pow(1 - clamp01(x), 3);                       // salida
const eio = (x) => { x = clamp01(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const eb = (x) => { x = clamp01(x); const s = 1.5; return 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2); }; // rebote
const paso = (t, a, d, e) => (e || eio)((t - a) / d);                    // 0 -> 1 desde a, durante d
const win = (t, a, b, f) => clamp01(Math.min((t - a) / (f || 0.18), (b - t) / (f || 0.18)));
const golpe = (t, a, d) => (t < a ? 0 : Math.exp(-(t - a) * (d || 9)) * Math.sin((t - a) * 48)); // sacudida que se apaga
const pulso = (t, a, d) => { const x = (t - a) / (d || 0.3); return x <= 0 || x >= 1 ? 0 : Math.sin(Math.PI * x); };
const azar = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };      // pseudoazar fijo
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mezcla = (a, b, u) => { const A = hex(a), B = hex(b); return "#" + A.map((v, i) => Math.round(lerp(v, B[i], clamp01(u))).toString(16).padStart(2, "0")).join(""); };
const oscuro = (c, u) => mezcla(c, C.tinta, u === undefined ? 0.32 : u);
// transforma un objeto de números y colores #rrggbb en otro
const entre = (a, b, u) => { if (u <= 0) return a; const o = {};
  for (const k in b) o[k] = typeof b[k] === "number" ? lerp(a[k], b[k], u) : typeof b[k] === "string" ? mezcla(a[k], b[k], eio((u - 0.3) / 0.4)) : b[k]; return o; };
// poses([[t, pose, duración del paso hacia esta pose, ease], …]) -> función que da la pose en t (el objeto se transforma, no se corta)
const poses = (lista) => (t) => { let p = lista[0][1]; for (let i = 1; i < lista.length; i++) { const [a, q, d, e] = lista[i]; if (t >= a) p = entre(p, q, (e || eio)((t - a) / (d || 0.5))); } return p; };
function rr(x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); g.beginPath(); g.roundRect(x, y, Math.max(0, w), Math.max(0, h), r); }
// bloque con canto inferior (la «tecla» de la identidad): alto = grosor del canto, hundido 0..1
function bloque(x, y, w, h, r, color, alto, hundido) { if (w < 2 || h < 2) return; alto = Math.min(alto === undefined ? 12 : alto, h / 3); const d = alto * 0.8 * (hundido || 0);
  g.fillStyle = oscuro(color); rr(x, y + d, w, h - d, r); g.fill(); g.fillStyle = color; rr(x, y + d, w, h - alto, r); g.fill(); }
function disco(x, y, r, color) { if (r <= 0) return; g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
// texto-objeto del lienzo (cifras de teclas, reglas…). Los RÓTULOS van en .big/.tag para que preflight los mida.
function cifra(s, x, y, px, color, alfa) { if (px < 3 || alfa <= 0) return; g.save(); g.globalAlpha *= alfa === undefined ? 1 : alfa; g.fillStyle = color; g.font = `400 ${px}px "Archivo Black"`;
  g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillText(s, x, y + px * 0.355); g.restore(); }
// rótulo: visible en [a, b], entra con un golpe de escala. o.cero -> ya está puesto en a (fotograma 0); o.dx/o.dy -> desplazado
const $t = {};
function rotulo(id, t, a, b, o) { o = o || {}; const el = $t[id] || ($t[id] = document.getElementById(id));
  const u = o.cero ? 1 : clamp01((t - a) / 0.16), s = clamp01((b - t) / 0.12), op = t < a || t > b ? 0 : Math.min(u, s);
  el.style.opacity = op.toFixed(3);
  el.style.transform = `translate(${o.dx || 0}px, ${(o.dy || 0).toFixed(1)}px) scale(${(o.cero ? 1 : lerp(0.82, 1, eb((t - a) / 0.26))).toFixed(4)})`; }
// fondo tinta con trama de puntos que deriva despacio (da la vuelta justa en la duración: no salta en el bucle)
function fondo(t) { g.fillStyle = C.tinta; g.fillRect(0, 0, 1080, 1920); g.fillStyle = C.tinta2; const d = 60, o = (t * 1200 / CFG.total) % d;
  g.beginPath(); for (let y = 510; y < 1960; y += d) for (let x = 0; x < 1200; x += d) g.rect(x - o + 3, y, 6, 6); g.fill(); }
// barra del minuto: 60 marcas, y 235-262, x 110-970. La marca k se enciende en el segundo k (la 0 ya en el fotograma 0).
// En CFG.tSobran se encienden en el acento las que el vídeo no llega a usar.
function barra(t) { const p = 860 / 60, hechas = Math.floor(t + 1e-6) + 1, uso = 60 - CFG.n, dt = t - CFG.tSobran;
  for (let k = 0; k < 60; k++) { const x = 110 + k * p, on = k < hechas && k < uso, sob = CFG.n > 0 && k >= uso && dt >= 0;
    const pop = on && k === hechas - 1 && t > 1 ? 9 * (1 - eo((t - k) / 0.35)) : sob ? 14 * (1 - eo((dt - (k - uso) * 0.02) / 0.4)) : 0;
    g.fillStyle = sob ? C.acento : on ? C.amarillo : C.tinta3; rr(x, 235 - pop * 0.5, p - 5, 27 + pop, 3); g.fill(); }
  if (CFG.n >= 1) rotulo("sobran", t, CFG.tSobran, CFG.total + 1); }
// transición: cortina diagonal del color que cruza la zona de escena (y >= 505), centrada en t0, d segundos
function cortina(t, t0, d, color) { const u = (t - t0) / d + 0.5; if (u <= 0 || u >= 1) return; const x = lerp(-1900, 1900, u);
  g.save(); g.beginPath(); g.rect(0, 505, 1080, 1415); g.clip(); g.fillStyle = color || C.acento; g.beginPath();
  g.moveTo(x - 250, 505); g.lineTo(x + 1500, 505); g.lineTo(x + 1250, 1920); g.lineTo(x - 500, 1920); g.fill(); g.restore(); }
