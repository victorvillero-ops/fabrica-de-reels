// «undatoenunminuto»: ayudas 3D (Three.js r149). Todo es función pura de t (segundos).
const gf = document.getElementById("fondo").getContext("2d");

function fondo3d(t, opts) {
  opts = opts || {};
  gf.fillStyle = C.tinta;
  gf.fillRect(0, 0, 1080, 1920);
  gf.fillStyle = C.tinta2;
  const d = 60, o = (t * 1200 / CFG.total) % d;
  gf.beginPath();
  for (let y = 510; y < 1960; y += d) {
    for (let x = 0; x < 1200; x += d) gf.rect(x - o + 3, y, 6, 6);
  }
  gf.fill();
  if (opts.halo) {
    const h = typeof opts.halo === "object" ? opts.halo : {};
    const hx = h.x !== undefined ? h.x : 540;
    const hy = h.y !== undefined ? h.y : 1120;
    const hr = h.r !== undefined ? h.r : 460;
    const [cr, cg, cb] = hex(h.color || C.acento);
    const ha = h.alpha !== undefined ? h.alpha : 0.22;
    const gr = gf.createRadialGradient(hx, hy, 0, hx, hy, hr);
    gr.addColorStop(0, `rgba(${cr},${cg},${cb},${ha})`);
    gr.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
    gf.fillStyle = gr;
    gf.fillRect(0, 505, 1080, 1415);
  }
}

// ---------------- renderer, escena, cámara y luces de estudio
const glCanvas = document.getElementById("gl");
const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(1080, 1920, false);
renderer.setClearColor(0x000000, 0);
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(36, 1080 / 1920, 0.1, 2000);

const LIGHTS = {
  hemi: new THREE.HemisphereLight(0xFFF3D6, 0x1E2550, 0.85),
  key: new THREE.DirectionalLight(0xFFF8E8, 1.35),
  rim: new THREE.DirectionalLight(CFG.acento, 0.75),
  bounce: new THREE.DirectionalLight(0xFFC83D, 0.35),
};
LIGHTS.key.position.set(8, 14, 12);
LIGHTS.rim.position.set(-10, 6, -8);
LIGHTS.bounce.position.set(0, -8, 6);
scene.add(LIGHTS.hemi, LIGHTS.key, LIGHTS.rim, LIGHTS.bounce);

// ---------------- utilidades 3D
function seeded(s) {
  let a = s >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvasTex(w, h, draw, rep) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.encoding = THREE.sRGBEncoding;
  if (rep) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
  }
  return t;
}

const smooth3d = (x) => x * x * (3 - 2 * x);
function camAt(keys, t) {
  if (keys.length === 1) return [keys[0][1], keys[0][2]];
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  const [t0, p0, l0] = keys[i], [t1, p1, l1] = keys[i + 1];
  const u = smooth3d(clamp01((t - t0) / Math.max(0.001, t1 - t0)));
  const vlerp = (a, b) => a.map((v, j) => v + (b[j] - v) * u);
  return [vlerp(p0, p1), vlerp(l0, l1)];
}

const v3 = new THREE.Vector3();
function pin3d(id, x, y, z, op) {
  const el = $t[id] || ($t[id] = document.getElementById(id));
  if (!el) return;
  cam.updateMatrixWorld(true);
  v3.set(x, y, z).project(cam);
  const sx = Math.min(Math.max((v3.x * 0.5 + 0.5) * 1080, 200), 880);
  const sy = Math.min(Math.max((-v3.y * 0.5 + 0.5) * 1920, 560), 1200);
  el.style.left = sx.toFixed(1) + "px";
  el.style.top = sy.toFixed(1) + "px";
  el.style.transform = "translate(-50%, -100%)";
  el.style.opacity = (v3.z < 1 ? (op === undefined ? 1 : op) : 0).toFixed(3);
}

function mat(color, opts) {
  return new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.55, metalness: 0.08 }, opts || {}));
}

function riseIn(obj, t, t0, d) {
  const u = eo((t - t0) / (d || 0.5));
  obj.scale.set(1, Math.max(0.001, u), 1);
  obj.visible = u > 0;
}

function shadowDisc(r, op) {
  const rad = r || 1;
  const tex = canvasTex(128, 128, (cx, w, h) => {
    const gr = cx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, "rgba(5,7,18,0.85)");
    gr.addColorStop(0.55, "rgba(5,7,18,0.35)");
    gr.addColorStop(1, "rgba(5,7,18,0)");
    cx.fillStyle = gr;
    cx.fillRect(0, 0, w, h);
  });
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(rad * 2, rad * 2),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: op === undefined ? 0.45 : op, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  return m;
}
