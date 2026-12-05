// Reel 21: los anillos de Saturno (undatoenunminuto, acento turquesa, 3D).
// Todo es función pura de t (segundos).
const PI = Math.PI, TAU = PI * 2;
const COL_TURQ = 0x3FD6B8, COL_CREMA = 0xFFF3D6, COL_CREMA_O = 0xD9C391, COL_AM = 0xFFC83D, COL_TINTA2 = 0x1E2550;

// ---------------------------------------------------------------- Texturas procedurales (canvasTex)
const planetTex = canvasTex(512, 256, (cx, w, h) => {
  const gr = cx.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0.00, "#2C3570");
  gr.addColorStop(0.14, "#8E877E");
  gr.addColorStop(0.28, "#D9C391");
  gr.addColorStop(0.42, "#FFF3D6");
  gr.addColorStop(0.50, "#EBD4A4");
  gr.addColorStop(0.58, "#FFF3D6");
  gr.addColorStop(0.72, "#CBB27D");
  gr.addColorStop(0.86, "#70788A");
  gr.addColorStop(1.00, "#1E2550");
  cx.fillStyle = gr;
  cx.fillRect(0, 0, w, h);
  // Bandas atmosféricas sutiles
  const rand = seeded(2100);
  for (let i = 0; i < 28; i++) {
    const y = rand() * h;
    const bh = 2 + rand() * 8;
    cx.fillStyle = rand() > 0.5 ? "rgba(255,243,214,0.16)" : "rgba(30,37,80,0.14)";
    cx.fillRect(0, y, w, bh);
  }
  cx.fillStyle = "rgba(63,214,184,0.10)";
  cx.fillRect(0, h * 0.46, w, h * 0.08);
});

const ringTex = canvasTex(512, 32, (cx, w, h) => {
  cx.clearRect(0, 0, w, h);
  const rand = seeded(2102);
  for (let x = 0; x < w; x++) {
    const u = x / w; // 0 = borde interior, 1 = borde exterior
    let alpha = 0.0;
    let col = "#FFF3D6";
    if (u > 0.03 && u < 0.24) {
      // Anillo C (tenue)
      alpha = 0.28 + 0.14 * Math.sin(u * 90);
      col = "#7FB8FF";
    } else if (u >= 0.24 && u < 0.60) {
      // Anillo B (denso y brillante)
      alpha = 0.78 + 0.18 * Math.sin(u * 140) * rand();
      col = u > 0.42 ? "#FFF3D6" : "#E8D2A2";
    } else if (u >= 0.60 && u < 0.67) {
      // División de Cassini (hueco oscuro casi vacío)
      alpha = 0.05;
      col = "#10142B";
    } else if (u >= 0.67 && u < 0.96) {
      // Anillo A
      alpha = 0.58 + 0.18 * Math.cos(u * 120);
      col = u > 0.80 ? "#3FD6B8" : "#FFF3D6";
    }
    cx.fillStyle = col;
    cx.globalAlpha = clamp01(alpha);
    cx.fillRect(x, 0, 1, h);
  }
});

// ---------------------------------------------------------------- 1. Saturno y anillos principales
const saturnGroup = new THREE.Group();
scene.add(saturnGroup);

const planetMesh = new THREE.Mesh(
  new THREE.SphereGeometry(1.75, 56, 42),
  mat(0xFFFFFF, { map: planetTex, roughness: 0.62, metalness: 0.04 })
);
planetMesh.scale.set(1, 0.90, 1);
saturnGroup.add(planetMesh);

// Re-mapeo UV radial para RingGeometry
const ringGeo = new THREE.RingGeometry(2.25, 4.15, 128, 4);
const rPos = ringGeo.attributes.position;
const rUv = ringGeo.attributes.uv;
for (let i = 0; i < rPos.count; i++) {
  const vx = rPos.getX(i), vy = rPos.getY(i);
  const r = Math.sqrt(vx * vx + vy * vy);
  const u = (r - 2.25) / (4.15 - 2.25);
  rUv.setXY(i, clamp01(u), 0.5);
}
ringGeo.rotateX(-PI / 2);

const ringMat = new THREE.MeshStandardMaterial({
  map: ringTex,
  transparent: true,
  opacity: 0.95,
  side: THREE.DoubleSide,
  roughness: 0.48,
  metalness: 0.08,
  depthWrite: false,
});
const ringMesh = new THREE.Mesh(ringGeo, ringMat);
saturnGroup.add(ringMesh);

// Filo brillante cuando se ve de perfil (escena 0)
const edgeLineMat = new THREE.MeshBasicMaterial({ color: COL_TURQ, transparent: true, opacity: 0 });
const edgeLine = new THREE.Mesh(new THREE.CylinderGeometry(4.18, 4.18, 0.025, 96, 1, true), edgeLineMat);
saturnGroup.add(edgeLine);

// Partículas de hielo orbitando en el plano del anillo (InstancedMesh)
const RING_P_COUNT = 260;
const ringPartMat = mat(0xFFFFFF, { roughness: 0.35, metalness: 0.15, transparent: true, opacity: 0.9 });
const ringPartMesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.042, 0), ringPartMat, RING_P_COUNT);
const ringPartData = [];
{
  const rand = seeded(2101);
  const dummy = new THREE.Object3D();
  const c1 = new THREE.Color(COL_CREMA), c2 = new THREE.Color(COL_TURQ);
  for (let i = 0; i < RING_P_COUNT; i++) {
    let rad = 2.4 + rand() * 1.72;
    if (rad > 3.38 && rad < 3.55) rad += 0.22; // evita Cassini
    const ang = rand() * TAU;
    const yOff = (rand() - 0.5) * 0.05;
    const sc = 0.55 + rand() * 0.95;
    ringPartData.push({ rad, ang, yOff, sc });
    ringPartMesh.setColorAt(i, rand() > 0.42 ? c1 : c2);
    dummy.position.set(Math.cos(ang) * rad, yOff, Math.sin(ang) * rad);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    ringPartMesh.setMatrixAt(i, dummy.matrix);
  }
  ringPartMesh.instanceColor.needsUpdate = true;
}
saturnGroup.add(ringPartMesh);

// ---------------------------------------------------------------- 2. Cotas 3D (Escena 1: 282.000 km vs 120.500 km)
const cotaGroup = new THREE.Group();
scene.add(cotaGroup);
function makeCota(width, col, zPos) {
  const grp = new THREE.Group();
  const m = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.95 });
  const bar = new THREE.Mesh(new THREE.BoxGeometry(width, 0.06, 0.06), m);
  const capL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.36), m);
  capL.position.x = -width / 2;
  const capR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.36), m);
  capR.position.x = width / 2;
  grp.add(bar, capL, capR);
  grp.position.set(0, 0.12, zPos);
  return grp;
}
const cotaAnillo = makeCota(8.3, COL_TURQ, 4.55);
const cotaPlaneta = makeCota(3.5, COL_AM, 1.85);
cotaGroup.add(cotaAnillo, cotaPlaneta);

// ---------------------------------------------------------------- 3. Zoom al borde del anillo + edificio 3 plantas (Escena 2)
const edgeGroup = new THREE.Group();
scene.add(edgeGroup);
edgeGroup.position.set(3.55, 0, 0);

// Corte transversal del anillo (grosor 0.32 = 10 m a escala del plano)
const slabMesh = new THREE.Mesh(
  new THREE.BoxGeometry(1.1, 0.32, 0.8),
  mat(COL_TURQ, { roughness: 0.42, metalness: 0.12 })
);
slabMesh.position.set(-0.20, 0, 0);
edgeGroup.add(slabMesh);

// Capa superior de hielo crema
const slabTop = new THREE.Mesh(
  new THREE.BoxGeometry(1.1, 0.05, 0.8),
  mat(COL_CREMA, { roughness: 0.45 })
);
slabTop.position.set(-0.20, 0.165, 0);
edgeGroup.add(slabTop);

// Edificio estilizado de 3 plantas (altura exacta 0.32 = 10 m)
const bldGroup = new THREE.Group();
bldGroup.position.set(0.60, 0, 0.12);
const bldBody = new THREE.Mesh(
  new THREE.BoxGeometry(0.36, 0.32, 0.32),
  mat(COL_CREMA, { roughness: 0.55 })
);
const bldRoof = new THREE.Mesh(
  new THREE.BoxGeometry(0.39, 0.03, 0.35),
  mat(COL_AM, { roughness: 0.4 })
);
bldRoof.position.y = 0.17;
bldGroup.add(bldBody, bldRoof);
// 3 filas de ventanas
const winMat = mat(COL_TINTA2, { roughness: 0.3 });
for (let row = 0; row < 3; row++) {
  for (let col = -1; col <= 1; col++) {
    const winM = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.045, 0.02), winMat);
    winM.position.set(col * 0.1, -0.095 + row * 0.095, 0.165);
    bldGroup.add(winM);
  }
}
const bldShadow = shadowDisc(0.35, 0.45);
bldShadow.position.set(0, -0.17, 0);
bldGroup.add(bldShadow);
edgeGroup.add(bldGroup);

// ---------------------------------------------------------------- 4. Hoja DIN A4 translúcida (Escena 3)
const folioGroup = new THREE.Group();
scene.add(folioGroup);

const a4Plane = new THREE.Mesh(
  new THREE.BoxGeometry(2.1, 0.05, 2.97),
  new THREE.MeshStandardMaterial({ color: COL_CREMA, transparent: true, opacity: 0.78, roughness: 0.5 })
);
const a4Border = new THREE.Mesh(
  new THREE.BoxGeometry(2.14, 0.048, 3.01),
  new THREE.MeshBasicMaterial({ color: COL_CREMA_O, wireframe: true, transparent: true, opacity: 0.35 })
);
// Lámina ultra-delgada representando el anillo a escala frente al papel
const thinRingSlice = new THREE.Mesh(
  new THREE.BoxGeometry(2.4, 0.006, 0.55),
  new THREE.MeshBasicMaterial({ color: COL_TURQ })
);
thinRingSlice.position.set(0, 0.12, 1.25);
const folioShadow = shadowDisc(2.1, 0.35);
folioShadow.position.set(0, -0.25, 0);
folioGroup.add(a4Plane, a4Border, thinRingSlice, folioShadow);

// ---------------------------------------------------------------- 5. Macro de fragmentos de hielo (Escena 4)
const macroGroup = new THREE.Group();
scene.add(macroGroup);
const MACRO_COUNT = 130;
const macroMat = mat(0xFFFFFF, { roughness: 0.25, metalness: 0.18 });
const macroMesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.14, 0), macroMat, MACRO_COUNT);
const macroData = [];
{
  const rand = seeded(2104);
  const c1 = new THREE.Color(COL_CREMA), c2 = new THREE.Color(COL_TURQ);
  for (let i = 0; i < MACRO_COUNT; i++) {
    macroData.push({
      x: (rand() - 0.5) * 3.2,
      y: -0.55 + (rand() - 0.5) * 0.85,
      z: (rand() - 0.5) * 2.4,
      sx: 0.42 + rand() * 0.95,
      sy: 0.42 + rand() * 0.95,
      sz: 0.42 + rand() * 0.95,
      rx: rand() * TAU,
      ry: rand() * TAU,
      sp: 0.4 + rand() * 1.0,
    });
    macroMesh.setColorAt(i, rand() > 0.45 ? c1 : c2);
  }
  macroMesh.instanceColor.needsUpdate = true;
}
macroGroup.add(macroMesh);

// ---------------------------------------------------------------- 6. Arcos magnéticos + Lluvia de anillos (Escenas 6 y 7)
const rainGroup = new THREE.Group();
scene.add(rainGroup);

const arcCurves = [];
const arcMat = new THREE.MeshBasicMaterial({ color: COL_TURQ, transparent: true, opacity: 0.36 });
for (let i = 0; i < 8; i++) {
  const a = (i / 8) * TAU + 0.25;
  const rStart = 2.55;
  const p0 = new THREE.Vector3(Math.cos(a) * rStart, 0, Math.sin(a) * rStart);
  const p1 = new THREE.Vector3(Math.cos(a) * 2.15, i % 2 === 0 ? 1.55 : -1.55, Math.sin(a) * 2.15);
  const p2 = new THREE.Vector3(Math.cos(a) * 0.92, i % 2 === 0 ? 1.32 : -1.32, Math.sin(a) * 0.92);
  const curve = new THREE.CatmullRomCurve3([p0, p1, p2]);
  arcCurves.push(curve);
  const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.028, 8, false), arcMat);
  rainGroup.add(tube);
}

const RAIN_COUNT = 80;
const rainPartMat = new THREE.MeshBasicMaterial({ color: COL_CREMA });
const rainPartMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.048, 8, 8), rainPartMat, RAIN_COUNT);
const rainSeeds = [];
{
  const rand = seeded(2106);
  for (let i = 0; i < RAIN_COUNT; i++) {
    rainSeeds.push({ arc: i % arcCurves.length, phase: rand(), speed: 0.35 + rand() * 0.25 });
  }
}
rainGroup.add(rainPartMesh);

// ---------------------------------------------------------------- 7. Piscina olímpica 3D (Escena 7)
const poolGroup = new THREE.Group();
scene.add(poolGroup);
poolGroup.position.set(1.15, -0.85, 2.8);
poolGroup.rotation.y = -0.32;

const poolFrame = new THREE.Mesh(
  new THREE.BoxGeometry(2.3, 0.65, 1.35),
  mat(COL_CREMA, { roughness: 0.5 })
);
const poolInner = new THREE.Mesh(
  new THREE.BoxGeometry(2.05, 0.55, 1.12),
  mat(COL_TINTA2, { roughness: 0.7 })
);
poolInner.position.y = 0.08;
const poolWaterMat = mat(COL_TURQ, { roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.88 });
const poolWater = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.52, 1.09), poolWaterMat);
const poolShadow = shadowDisc(1.65, 0.45);
poolShadow.position.y = -0.35;
poolGroup.add(poolFrame, poolInner, poolWater, poolShadow);

// ---------------------------------------------------------------- Keyframes de cámara (bucle exacto en t=0 y t=CFG.total)
const CAM_POSE_0 = [0, 4.1, 15.6], LOOK_0 = [0, 0.35, 0];
const CAM_KEYS = [
  [0.0,            CAM_POSE_0,       LOOK_0],
  [0.25,           CAM_POSE_0,       LOOK_0],
  [2.2,            [0, 0.0, 15.6],   [0, 0.35, 0]],           // Escena 0: perfil exacto
  [K.l1 - 0.1,     [0, 0.0, 15.6],   [0, 0.35, 0]],
  [K.l1 + 1.2,     [0, 22.8, 11.2],  [0, 0.0, -0.35]],         // Escena 1: cenital 282.000 km
  [K.l2 - 0.1,     [0, 22.4, 11.6],  [0, 0.0, -0.35]],
  [K.l2 + 0.9,     [3.55, 0.85, 6.2], [3.55, 0.25, 0]],       // Escena 2: zoom borde 10 m
  [K.l3 - 0.1,     [3.55, 0.78, 6.0], [3.55, 0.25, 0]],
  [K.l3 + 0.9,     [0.2, 1.9, 8.8],  [0, 0.15, 0]],           // Escena 3: folio DIN A4
  [K.l4 - 0.1,     [-0.2, 1.75, 8.5],[0, 0.15, 0]],
  [K.l4 + 0.8,     [0, 0.55, 6.2],   [0, 0.15, 0]],           // Escena 4: macro hielo
  [K.l5 - 0.1,     [0.25, 0.5, 6.0], [0, 0.15, 0]],
  [K.l5 + 1.0,     [0, 4.4, 15.8],   [0, 0.40, 0]],           // Escena 5: deshaciendo
  [K.l6 + 0.8,     [-1.8, 4.4, 17.0],[0, 0.55, 0]],           // Escena 6: arcos y lluvia
  [K.l7 + 0.8,     [0.6, 3.8, 16.5], [0.25, 0.25, 0.2]],      // Escena 7: piscina y < 100M
  [K.l8 + 1.5,     CAM_POSE_0,       LOOK_0],                 // Escena 8: regreso a bucle
  [CFG.total,      CAM_POSE_0,       LOOK_0],
];

const _dummy = new THREE.Object3D();
const _v = new THREE.Vector3();

// ---------------------------------------------------------------- Función principal de dibujo (pura de t)
function dibujar(t) {
  // Fondo 2D sutil con halo turquesa
  fondo3d(t, { halo: { x: 540, y: 920, r: 470, alpha: 0.22 } });

  // Cámara suave
  const [cp, cl] = camAt(CAM_KEYS, t);
  cam.position.set(cp[0], cp[1], cp[2]);
  cam.lookAt(cl[0], cl[1], cl[2]);

  // Rotación periódica exacta (3 vueltas en CFG.total para bucle limpio)
  const rotAnillo = (t / CFG.total) * TAU * 3;
  saturnGroup.rotation.y = rotAnillo * 0.25;
  ringMesh.rotation.y = rotAnillo;
  ringPartMesh.rotation.y = rotAnillo;

  // Visibilidad de Saturno (se oculta suavemente en escenas 3 y 4)
  const hideSat = Math.max(win(t, K.l3 + 0.2, K.l5 - 0.2, 0.45), 0);
  const satScale = 1 - hideSat;
  saturnGroup.visible = satScale > 0.03;
  saturnGroup.scale.setScalar(Math.max(0.001, satScale));

  // Filo brillante en escena 0 (de perfil)
  edgeLineMat.opacity = 0.85 * win(t, 1.5, K.l1 - 0.2, 0.45);

  // Degradación progresiva del anillo en escenas 5-7, recuperación en escena 8
  let ringDensity = 1.0;
  if (t >= K.l5 && t < K.l8) {
    ringDensity = lerp(1.0, 0.36, clamp01((t - K.l5) / (K.l8 - K.l5 - 0.5)));
  } else if (t >= K.l8) {
    ringDensity = lerp(0.36, 1.0, eio((t - K.l8) / 2.2));
  }
  ringMat.opacity = 0.95 * ringDensity * (1 - hideSat);
  ringPartMat.opacity = 0.90 * ringDensity * (1 - hideSat);

  // Escena 1: Cotas 3D
  const wCota = win(t, K.l1 + 0.4, K.l2 - 0.25, 0.35);
  cotaGroup.visible = wCota > 0.01;
  cotaAnillo.scale.x = eo((t - (K.l1 + 0.5)) / 0.6) * wCota;
  cotaPlaneta.scale.x = eo((t - (K.l1 + 1.2)) / 0.5) * wCota;
  pin3d("t-planeta", 0, 0.35, 0.85, wCota);

  // Escena 2: Zoom al borde + edificio de 3 plantas
  const wEdge = win(t, K.l2 + 0.2, K.l3 - 0.25, 0.3);
  edgeGroup.visible = wEdge > 0.01;
  if (edgeGroup.visible) {
    riseIn(bldGroup, t, K.l2 + 0.6, 0.55);
  }
  pin3d("t-3p", 4.15, -0.35, 0.12, wEdge * eo((t - (K.l2 + 0.7)) / 0.3));

  // Escena 3: Folio DIN A4 translúcido
  const wFolio = win(t, K.l3 + 0.2, K.l4 - 0.2, 0.35);
  folioGroup.visible = wFolio > 0.01;
  if (folioGroup.visible) {
    folioGroup.rotation.x = 0.18 + 0.08 * Math.sin(t * 1.2);
    folioGroup.rotation.y = -0.25 + 0.12 * Math.cos(t * 0.9);
    folioGroup.scale.setScalar(eo((t - (K.l3 + 0.2)) / 0.45) * wFolio);
  }
  pin3d("t-a4", 0.95, 0.35, 0.9, wFolio * eo((t - (K.l3 + 0.5)) / 0.3));

  // Escena 4: Macro fragmentos de hielo
  const wMacro = win(t, K.l4 + 0.15, K.l5 - 0.2, 0.35);
  macroGroup.visible = wMacro > 0.01;
  if (macroGroup.visible) {
    for (let i = 0; i < MACRO_COUNT; i++) {
      const d = macroData[i];
      _dummy.position.set(d.x + Math.sin(t * d.sp + i) * 0.15, d.y + Math.cos(t * d.sp * 0.8 + i) * 0.08, d.z);
      _dummy.rotation.set(d.rx + t * d.sp * 0.5, d.ry + t * d.sp * 0.4, 0);
      _dummy.scale.set(d.sx * wMacro, d.sy * wMacro, d.sz * wMacro);
      _dummy.updateMatrix();
      macroMesh.setMatrixAt(i, _dummy.matrix);
    }
    macroMesh.instanceMatrix.needsUpdate = true;
  }

  // Escenas 6 y 7: Arcos magnéticos + Lluvia de anillos
  const wRain = win(t, K.l6 + 0.1, K.l8 + 0.8, 0.45);
  rainGroup.visible = wRain > 0.01;
  if (rainGroup.visible) {
    arcMat.opacity = 0.36 * wRain;
    for (let i = 0; i < RAIN_COUNT; i++) {
      const s = rainSeeds[i];
      const u = (s.phase + t * s.speed) % 1;
      arcCurves[s.arc].getPointAt(u, _v);
      _dummy.position.copy(_v);
      const sc = Math.sin(u * PI) * 1.15 * wRain;
      _dummy.scale.setScalar(Math.max(0.001, sc));
      _dummy.updateMatrix();
      rainPartMesh.setMatrixAt(i, _dummy.matrix);
    }
    rainPartMesh.instanceMatrix.needsUpdate = true;
  }

  // Escena 7: Piscina olímpica 3D llenándose + contador < 100 M
  const wPool = win(t, K.l7 + 0.2, K.l8 + 0.6, 0.4);
  poolGroup.visible = wPool > 0.01;
  if (poolGroup.visible) {
    const fill = clamp01((t - (K.l7 + 0.5)) / 4.2);
    const hWater = Math.max(0.02, 0.52 * fill);
    poolWater.scale.y = hWater / 0.52;
    poolWater.position.y = -0.18 + hWater / 2;
    poolGroup.scale.setScalar(0.85 * eo((t - (K.l7 + 0.2)) / 0.45) * wPool);
    const anos = Math.round(lerp(120, 100, fill));
    const elCnt = document.getElementById("cnt");
    if (elCnt) elCnt.textContent = (fill > 0.85 ? "< " : "") + anos + " M AÑOS";
  }
  rotulo("cnt", t, K.l7 + 0.4, K.l8 - 0.1);

  // Rótulos DOM por escena (todos en y=532 o y=1145, sin solapar captions)
  rotulo("t-inv",    t, K.perfil - 0.2, K.e0 + 0.15);
  rotulo("t-282",    t, K.km282 - 0.2,  K.e1 + 0.15);
  rotulo("t-2x",     t, K.doble - 0.2,  K.e1 + 0.15);
  rotulo("t-10m",    t, K.m10 - 0.2,    K.e2 + 0.15);
  rotulo("t-folio",  t, K.folio - 0.2,  K.e3 + 0.15);
  rotulo("t-hielo",  t, K.l4 + 0.5,     K.e4 + 0.15);
  rotulo("t-desh",   t, K.l5 + 0.3,     K.e5 + 0.15);
  rotulo("t-lluvia", t, K.lluvia - 0.3, K.e6 + 0.15);
  rotulo("t-100m",   t, K.m100 - 0.3,   K.e7 + 0.15);
  rotulo("t-4000",   t, K.l8 + 0.3,     K.end - 0.25);
}
