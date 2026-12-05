// Reel 23: El día y el año en Venus (undatoenunminuto, acento violeta, 3D).
// Todo es función pura de t (segundos). Cero Math.random(), cero Date.now().
const PI = Math.PI, TAU = PI * 2;
const COL_VIO = 0xB388FF, COL_CREMA = 0xFFF3D6, COL_CREMA_O = 0xDFC48C,
      COL_AM = 0xFFC83D, COL_AZUL = 0x7FB8FF, COL_TINTA2 = 0x1E2550;

// ---------------------------------------------------------------- Campo estelar sutil en #fondo (bucle exacto)
const STARS = (() => {
  const r = seeded(2301), arr = [];
  for (let i = 0; i < 64; i++) {
    arr.push({
      x: 40 + r() * 1000,
      y: 525 + r() * 1320,
      rad: 1.0 + r() * 2.1,
      ph: r() * TAU,
      col: r() > 0.75 ? "#B388FF" : (r() > 0.45 ? "#FFF3D6" : "#7FB8FF"),
    });
  }
  return arr;
})();

function dibujarFondo(t) {
  const phase = (t / CFG.total) * TAU * 2;
  for (let i = 0; i < STARS.length; i++) {
    const s = STARS[i];
    const a = 0.22 + 0.26 * (0.5 + 0.5 * Math.sin(phase + s.ph));
    gf.globalAlpha = a;
    gf.fillStyle = s.col;
    gf.beginPath();
    gf.arc(s.x, s.y, s.rad, 0, TAU);
    gf.fill();
  }
  gf.globalAlpha = 1;
}

// ---------------------------------------------------------------- Textura procedural de Venus (sin costuras)
const venusTex = canvasTex(512, 256, (cx, w, h) => {
  const gr = cx.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0.00, "#7C648C");
  gr.addColorStop(0.14, "#C5A87E");
  gr.addColorStop(0.30, "#EBD4A4");
  gr.addColorStop(0.45, "#FFF3D6");
  gr.addColorStop(0.55, "#F2DFB4");
  gr.addColorStop(0.70, "#DFBE82");
  gr.addColorStop(0.86, "#B99464");
  gr.addColorStop(1.00, "#6E5880");
  cx.fillStyle = gr;
  cx.fillRect(0, 0, w, h);

  // Bandas nubosas suaves continuas (en todo el ancho para evitar costura en U=0/1)
  const r = seeded(2302);
  for (let i = 0; i < 36; i++) {
    const y = r() * h;
    const bh = 3 + r() * 11;
    cx.fillStyle = r() > 0.5 ? "rgba(255,243,214,0.18)" : "rgba(179,136,255,0.09)";
    cx.fillRect(0, y, w, bh);
  }
  // Remolinos sutiles cerrados en X (envueltos)
  for (let i = 0; i < 18; i++) {
    const x = r() * w, y = 26 + r() * (h - 52), rw = 36 + r() * 64, rh = 5 + r() * 9;
    cx.fillStyle = r() > 0.45 ? "rgba(255,243,214,0.20)" : "rgba(166,120,62,0.14)";
    for (const ox of [-w, 0, w]) {
      cx.beginPath();
      cx.ellipse(x + ox, y, rw, rh, 0, 0, TAU);
      cx.fill();
    }
  }
  // Banda ecuatorial sutil
  cx.fillStyle = "rgba(179,136,255,0.12)";
  cx.fillRect(0, h * 0.47, w, h * 0.06);
});

// ---------------------------------------------------------------- 1. Venus 3D principal
const venusRoot = new THREE.Group();
scene.add(venusRoot);

const venusTilt = new THREE.Group();
venusTilt.rotation.z = 0.045; // Eje casi vertical (177.4° -> inclinación 2.6° respecto a la normal)
venusRoot.add(venusTilt);

const venusMesh = new THREE.Mesh(
  new THREE.SphereGeometry(1.65, 56, 42),
  mat(0xFFFFFF, { map: venusTex, roughness: 0.58, metalness: 0.04 })
);
venusTilt.add(venusMesh);

// Atmósfera exterior sutil
const atmoMat = new THREE.MeshBasicMaterial({
  color: COL_VIO,
  transparent: true,
  opacity: 0.14,
  side: THREE.BackSide,
  depthWrite: false,
});
const atmoMesh = new THREE.Mesh(new THREE.SphereGeometry(1.79, 44, 32), atmoMat);
venusTilt.add(atmoMesh);

// Eje polar metálico fino (se muestra en escenas 1 y 5)
const axisMat = mat(COL_CREMA, { roughness: 0.35, metalness: 0.45, transparent: true, opacity: 0 });
const axisMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 3.72, 16), axisMat);
const axisCapTop = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.20, 16), axisMat);
axisCapTop.position.y = 1.92;
const axisCapBot = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), axisMat);
axisCapBot.position.y = -1.86;
venusTilt.add(axisMesh, axisCapTop, axisCapBot);

// Anillo ecuatorial violeta (siempre presente en pose de bucle)
const eqRingMat = new THREE.MeshBasicMaterial({ color: COL_VIO, transparent: true, opacity: 0.85 });
const eqRing = new THREE.Mesh(new THREE.TorusGeometry(2.12, 0.028, 16, 96), eqRingMat);
eqRing.rotation.x = PI / 2;
venusTilt.add(eqRing);

// Pulso luminoso que recorre el anillo ecuatorial en sentido horario (retrógrado)
const eqBeadMat = new THREE.MeshBasicMaterial({ color: COL_AM });
const eqBead = new THREE.Mesh(new THREE.SphereGeometry(0.095, 18, 14), eqBeadMat);
venusTilt.add(eqBead);

// Arco contador de 243 días (Escena 1)
const arcPts = [];
for (let i = 0; i <= 64; i++) {
  const a = -(i / 64) * TAU;
  arcPts.push(new THREE.Vector3(Math.cos(a) * 2.28, 0, Math.sin(a) * 2.28));
}
const arcCurve = new THREE.CatmullRomCurve3(arcPts);
const arcGeo = new THREE.TubeGeometry(arcCurve, 72, 0.048, 12, false);
const arcMat = new THREE.MeshBasicMaterial({ color: COL_VIO, transparent: true, opacity: 0 });
const arcMesh = new THREE.Mesh(arcGeo, arcMat);
venusTilt.add(arcMesh);

// ---------------------------------------------------------------- 2. Sol y órbita (Escenas 2, 5, 7)
const orbitGroup = new THREE.Group();
scene.add(orbitGroup);

const sunCoreMat = new THREE.MeshBasicMaterial({ color: COL_AM });
const sunCore = new THREE.Mesh(new THREE.SphereGeometry(0.72, 36, 28), sunCoreMat);
const sunHaloMat = new THREE.MeshBasicMaterial({ color: COL_AM, transparent: true, opacity: 0.25, depthWrite: false });
const sunHalo = new THREE.Mesh(new THREE.SphereGeometry(1.02, 32, 24), sunHaloMat);
const sunGroup = new THREE.Group();
sunGroup.add(sunCore, sunHalo);
orbitGroup.add(sunGroup);

// Trayectoria orbital de Venus (radio 2.75 en modo orbital)
const orbitTrackMat = new THREE.MeshBasicMaterial({ color: COL_VIO, transparent: true, opacity: 0.72 });
const orbitTrack = new THREE.Mesh(new THREE.TorusGeometry(2.75, 0.032, 14, 112), orbitTrackMat);
orbitTrack.rotation.x = PI / 2;
orbitGroup.add(orbitTrack);

// Trayectoria orbital exterior tenue (Tierra, radio 3.15, escena 5)
const earthOrbitMat = new THREE.MeshBasicMaterial({ color: COL_AZUL, transparent: true, opacity: 0.35 });
const earthOrbit = new THREE.Mesh(new THREE.TorusGeometry(3.15, 0.022, 12, 112), earthOrbitMat);
earthOrbit.rotation.x = PI / 2;
orbitGroup.add(earthOrbit);

// Planeta Tierra de referencia (escena 5)
const earthGroup = new THREE.Group();
const earthMesh = new THREE.Mesh(
  new THREE.SphereGeometry(0.62, 32, 24),
  mat(COL_AZUL, { roughness: 0.5, metalness: 0.08 })
);
const earthArrowMat = new THREE.MeshBasicMaterial({ color: COL_AZUL, transparent: true, opacity: 0.9 });
const earthRing = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.028, 12, 64, PI * 1.45), earthArrowMat);
earthRing.rotation.x = PI / 2;
const earthCone = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 12), earthArrowMat);
earthCone.position.set(Math.cos(PI * 1.45) * 0.92, 0, Math.sin(PI * 1.45) * 0.92);
earthCone.rotation.z = -PI / 2;
earthGroup.add(earthMesh, earthRing, earthCone);
orbitGroup.add(earthGroup);

// Rayo solar Sol -> Venus (escena 7: 117 días entre amaneceres)
const rayMat = new THREE.MeshBasicMaterial({ color: COL_AM, transparent: true, opacity: 0 });
const rayGeo = new THREE.CylinderGeometry(0.032, 0.032, 1, 12);
rayGeo.translate(0, 0.5, 0);
rayGeo.rotateX(PI / 2);
const rayMesh = new THREE.Mesh(rayGeo, rayMat);
orbitGroup.add(rayMesh);

// ---------------------------------------------------------------- 3. Tangente 6,5 km/h + Aro humano (Escenas 3 y 4)
const speedGroup = new THREE.Group();
scene.add(speedGroup);

const tanLineMat = new THREE.MeshBasicMaterial({ color: COL_VIO, transparent: true, opacity: 0.92 });
const tanBar = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.04, 0.04), tanLineMat);
tanBar.position.set(0, -0.15, 1.85);
speedGroup.add(tanBar);

// Flechas cortas móviles sobre la tangente
const tanArrows = [];
for (let i = 0; i < 3; i++) {
  const c = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.20, 12), tanLineMat);
  c.rotation.z = -PI / 2;
  c.position.set(-0.9 + i * 0.9, -0.15, 1.85);
  speedGroup.add(c);
  tanArrows.push(c);
}

// Aro comparativo escala humana (Escena 4)
const walkRingMat = new THREE.MeshBasicMaterial({ color: COL_CREMA, transparent: true, opacity: 0.8 });
const walkRing = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.03, 14, 72), walkRingMat);
walkRing.position.set(0, -0.25, 2.05);
const walkDot = new THREE.Mesh(new THREE.SphereGeometry(0.10, 16, 12), new THREE.MeshBasicMaterial({ color: COL_AM }));
speedGroup.add(walkRing, walkDot);

// ---------------------------------------------------------------- 4. Horizonte de Venus + Sol saliendo por el OESTE (Escena 6)
const horizonGroup = new THREE.Group();
scene.add(horizonGroup);

const horPlanet = new THREE.Mesh(
  new THREE.SphereGeometry(4.2, 56, 40),
  mat(0xFFFFFF, { map: venusTex, roughness: 0.65, metalness: 0.04 })
);
horPlanet.position.set(0, -4.65, 0);
horizonGroup.add(horPlanet);

const horAtmo = new THREE.Mesh(
  new THREE.SphereGeometry(4.36, 48, 32),
  new THREE.MeshBasicMaterial({ color: COL_VIO, transparent: true, opacity: 0.22, side: THREE.BackSide, depthWrite: false })
);
horAtmo.position.copy(horPlanet.position);
horizonGroup.add(horAtmo);

const horSun = new THREE.Mesh(new THREE.SphereGeometry(0.62, 32, 24), new THREE.MeshBasicMaterial({ color: COL_AM }));
const horSunHalo = new THREE.Mesh(
  new THREE.SphereGeometry(0.95, 28, 20),
  new THREE.MeshBasicMaterial({ color: COL_AM, transparent: true, opacity: 0.28, depthWrite: false })
);
const horSunGrp = new THREE.Group();
horSunGrp.add(horSun, horSunHalo);
horizonGroup.add(horSunGrp);

// Flecha cardinal OESTE en el horizonte izquierdo
const westArrowMat = new THREE.MeshBasicMaterial({ color: COL_VIO, transparent: true, opacity: 0.9 });
const westStem = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.045, 0.045), westArrowMat);
const westHead = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.24, 12), westArrowMat);
westHead.rotation.z = PI / 2;
westHead.position.x = -0.45;
const westGroup = new THREE.Group();
westGroup.add(westStem, westHead);
westGroup.position.set(-1.35, -0.35, 1.35);
horizonGroup.add(westGroup);

// ---------------------------------------------------------------- Keyframes de cámara (bucle exacto en t=0 y t=CFG.total)
const CAM_POSE_0 = [0, 2.4, 12.6], LOOK_0 = [0, 0.95, 0];
const CAM_KEYS = [
  [0.0,           CAM_POSE_0,          LOOK_0],
  [0.25,          CAM_POSE_0,          LOOK_0],
  [K.l1 - 0.15,   [0.45, 2.2, 12.4],   [0, 0.95, 0]],          // Escena 0: plano medio frontal
  [K.l1 + 0.9,    [0.45, 1.5, 13.8],   [0, 0.45, 0]],          // Escena 1: primer plano eje y 243 días (despeja .tag inferior)
  [K.l2 - 0.15,   [0.25, 1.4, 13.6],   [0, 0.45, 0]],
  [K.l2 + 1.0,    [0, 10.2, 13.8],     [0, 1.35, 0]],          // Escena 2: plano general orbital 225 días
  [K.l3 - 0.15,   [0.3, 10.0, 13.6],   [0, 1.35, 0]],
  [K.l3 + 0.9,    [0.15, 1.15, 11.4],  [0, 0.85, 0]],          // Escena 3: zoom rasante al ecuador 6,5 km/h
  [K.l4 - 0.15,   [-0.15, 1.10, 11.3], [0, 0.85, 0]],
  [K.l4 + 0.8,    [0.0, 1.05, 13.8],   [0, 0.42, 0]],          // Escena 4: escala humana (aro comparativo, despeja .tag)
  [K.l5 - 0.15,   [0.2, 1.05, 13.8],   [0, 0.42, 0]],
  [K.l5 + 0.9,    [0, 13.2, 10.6],     [0, 0.55, 0]],          // Escena 5: plano cenital Tierra vs Venus (arriba de .tag)
  [K.l6 - 0.15,   [0, 13.2, 10.6],     [0, 0.55, 0]],
  [K.l6 + 0.8,    [0, 1.45, 9.6],      [0, 0.85, 0]],          // Escena 6: horizonte, Sol por el oeste
  [K.l7 - 0.15,   [0, 1.45, 9.6],      [0, 0.85, 0]],
  [K.l7 + 0.9,    [1.6, 7.6, 13.0],    [0, 1.25, 0]],          // Escena 7: vista oblicua 117 días giro+órbita
  [K.l8 - 0.15,   [1.3, 7.4, 12.8],    [0, 1.25, 0]],
  [K.l8 + 1.4,    CAM_POSE_0,          LOOK_0],                // Escena 8: regreso exacto a pose de bucle
  [CFG.total,     CAM_POSE_0,          LOOK_0],
];

// ---------------------------------------------------------------- Función principal de dibujo (pura de t)
function dibujar(t) {
  // Fondo 2D + estrellas sutiles + halo violeta
  fondo3d(t, { halo: { x: 540, y: 950, r: 460, alpha: 0.22 } });

  // Cámara suave
  const [cp, cl] = camAt(CAM_KEYS, t);
  cam.position.set(cp[0], cp[1], cp[2]);
  cam.lookAt(cl[0], cl[1], cl[2]);

  // Rotación retrógrada exacta (2 vueltas horarias en CFG.total para bucle limpio)
  const prog = t / CFG.total;
  venusMesh.rotation.y = -prog * TAU * 2;

  // Pulso en anillo ecuatorial (4 vueltas en CFG.total, sentido horario)
  const beadAng = -prog * TAU * 4;
  eqBead.position.set(Math.cos(beadAng) * 2.12, 0, Math.sin(beadAng) * 2.12);

  // Ventanas de escena
  const wOrb2 = win(t, K.l2 + 0.15, K.l3 - 0.15, 0.45);
  const wSpd  = win(t, K.l3 + 0.15, K.l5 - 0.15, 0.35);
  const wWalk = win(t, K.l4 + 0.15, K.l5 - 0.15, 0.35);
  const wRev  = win(t, K.l5 + 0.15, K.l6 - 0.15, 0.40);
  const wHor  = win(t, K.l6 + 0.15, K.l7 - 0.15, 0.40);
  const w117  = win(t, K.l7 + 0.15, K.l8 - 0.15, 0.45);

  const inOrbitMode = Math.max(wOrb2, w117);

  // Venus principal: visible salvo en escena 6 (horizonte)
  const hideVenus = wHor;
  venusRoot.visible = hideVenus < 0.98;
  const baseScale = 1 - hideVenus * 0.99;
  const wCompact = Math.max(win(t, K.l1 + 0.2, K.l2 - 0.2, 0.4), wWalk);

  // En modo orbital (escenas 2 y 7) Venus orbita alrededor del Sol; en escena 5 está junto a la Tierra; resto centrado
  if (inOrbitMode > 0.05) {
    const orbAng = inOrbitMode === wOrb2
      ? eo((t - (K.l2 + 0.3)) / (K.l3 - K.l2 - 0.6)) * TAU
      : (t - K.l7) * 0.85;
    const rad = 2.75;
    const vx = Math.cos(orbAng) * rad * inOrbitMode;
    const vz = Math.sin(orbAng) * rad * inOrbitMode;
    venusRoot.position.set(vx, 0, vz);
    venusRoot.scale.setScalar(baseScale * lerp(1.0, 0.36, inOrbitMode));
  } else if (wRev > 0.05) {
    venusRoot.position.set(lerp(0, 1.55, wRev), 0, 0);
    venusRoot.scale.setScalar(baseScale * lerp(1.0, 0.58, wRev));
  } else {
    venusRoot.position.set(0, lerp(0, 0.56, wCompact), 0);
    venusRoot.scale.setScalar(baseScale * lerp(1.0, 0.68, wCompact));
  }

  // Eje polar y arco 243 días (Escena 1)
  const wAxis = Math.max(win(t, K.l1 + 0.2, K.l2 - 0.2, 0.35), wRev);
  axisMat.opacity = 0.88 * wAxis;

  const wArc1 = win(t, K.l1 + 0.3, K.l2 - 0.2, 0.35);
  arcMat.opacity = 0.92 * wArc1;
  arcMesh.rotation.y = -eo((t - (K.l1 + 0.3)) / 2.2) * TAU;

  // Grupo orbital (Sol + órbitas + Tierra + rayo 117 días)
  const wAnyOrb = Math.max(wOrb2, wRev, w117);
  orbitGroup.visible = wAnyOrb > 0.01;
  if (orbitGroup.visible) {
    sunGroup.visible = Math.max(wOrb2, w117) > 0.01;
    sunGroup.scale.setScalar(Math.max(0.001, Math.max(wOrb2, w117)));
    orbitTrackMat.opacity = 0.72 * Math.max(wOrb2, w117);
    earthOrbitMat.opacity = 0.45 * wRev;

    earthGroup.visible = wRev > 0.01;
    if (earthGroup.visible) {
      earthGroup.position.set(-1.55, 0, 0);
      earthGroup.scale.setScalar(Math.max(0.001, wRev * 1.28));
      earthGroup.rotation.y = (t - K.l5) * 2.1; // antihorario (positivo) frente a Venus horario
    }

    rayMat.opacity = 0.90 * w117;
    if (w117 > 0.01) {
      const vp = venusRoot.position;
      const dist = Math.max(0.1, Math.hypot(vp.x, vp.z));
      rayMesh.position.set(0, 0, 0);
      rayMesh.lookAt(vp.x, 0, vp.z);
      rayMesh.scale.set(1, 1, dist);
    }
  }

  // Escenas 3 y 4: Tangente 6,5 km/h + Aro escala humana
  speedGroup.visible = wSpd > 0.01;
  if (speedGroup.visible) {
    speedGroup.position.set(0, lerp(0, 0.56, wCompact), 0);
    speedGroup.scale.setScalar(lerp(1.0, 0.68, wCompact));
    tanLineMat.opacity = 0.92 * wSpd;
    const shift = ((t - K.l3) * 0.55) % 0.9;
    for (let i = 0; i < 3; i++) {
      tanArrows[i].position.x = -0.9 + ((i * 0.9 + shift) % 2.7);
    }
    walkRing.visible = wWalk > 0.01;
    walkDot.visible = wWalk > 0.01;
    if (wWalk > 0.01) {
      walkRingMat.opacity = 0.85 * wWalk;
      walkRing.scale.setScalar(wWalk);
      const wa = -(t - K.l4) * 1.6;
      walkDot.position.set(Math.cos(wa) * 0.85 * wWalk, -0.25 + Math.sin(wa) * 0.85 * wWalk, 2.05);
    }
  }

  // Escena 6: Horizonte de Venus + Sol saliendo por el oeste
  horizonGroup.visible = wHor > 0.01;
  if (horizonGroup.visible) {
    horizonGroup.scale.setScalar(Math.max(0.001, wHor));
    const rise = eo((t - (K.l6 + 0.35)) / 2.2);
    horSunGrp.position.set(lerp(-1.45, -0.90, rise), lerp(-0.85, 0.35, rise), -1.2);
    westGroup.position.set(-0.55, -0.25, 1.45);
    westArrowMat.opacity = 0.90 * wHor;
  }

  // Rótulos DOM por escena (todos en y=535 o y=1140, nunca en t=0 ni t >= CFG.total - 0.12)
  rotulo("t-dia-ano",  t, K.l0 + 0.35, K.e0 + 0.15);
  rotulo("t-243",      t, K.n243 - 0.25, K.e1 + 0.15);
  rotulo("t-243-sub",  t, K.n243 - 0.15, K.e1 + 0.15);
  rotulo("t-225",      t, K.orbita - 0.25, K.e2 + 0.15);
  rotulo("t-225-sub",  t, K.n225 - 0.25, K.e2 + 0.15);
  rotulo("t-65",       t, K.n65 - 0.30, K.e3 + 0.15);
  rotulo("t-camina",   t, K.ritmo - 0.25, K.e4 + 0.15);
  rotulo("t-camina-sub", t, K.caminas - 0.25, K.e4 + 0.15);
  rotulo("t-reves",    t, K.reves - 0.25, K.e5 + 0.15);
  rotulo("t-reves-sub", t, K.reves - 0.15, K.e5 + 0.15);
  rotulo("t-oeste",    t, K.salir - 0.25, K.e6 + 0.15);
  rotulo("t-oeste-sub", t, K.oeste - 0.25, K.e6 + 0.15);
  rotulo("t-117",      t, K.n117 - 0.25, K.e7 + 0.15);
  rotulo("t-117-sub",  t, K.combinarse - 0.25, K.e7 + 0.15);
  rotulo("t-reloj",    t, K.reloj - 0.25, CFG.total - 0.30);
}
