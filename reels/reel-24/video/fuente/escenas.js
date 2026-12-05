// Reel 24 — Cables submarinos de Internet (Three.js r149, acento coral #FF6B5E)
// Todo es función pura de t (segundos). Cero Math.random(), cero Date.now().
// Bucle exacto: cuadro(0) === cuadro(CFG.total).

const rng = seeded(2408);

// ---- Texturas procedurales
const texPoly = canvasTex(256, 256, (cx, w, h) => {
  cx.fillStyle = "#182042";
  cx.fillRect(0, 0, w, h);
  const r = seeded(301);
  for (let y = 0; y < h; y += 4) {
    cx.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.08)";
    cx.fillRect(0, y, w, 2);
  }
  cx.fillStyle = "rgba(255,107,94,0.22)";
  cx.fillRect(0, 120, w, 6);
}, true);

const texSeabed = canvasTex(512, 512, (cx, w, h) => {
  cx.fillStyle = "#121836";
  cx.fillRect(0, 0, w, h);
  cx.strokeStyle = "rgba(127,184,255,0.10)";
  cx.lineWidth = 2;
  for (let i = 0; i <= 512; i += 32) {
    cx.beginPath(); cx.moveTo(i, 0); cx.lineTo(i, h); cx.stroke();
    cx.beginPath(); cx.moveTo(0, i); cx.lineTo(w, i); cx.stroke();
  }
}, true);

// =====================================================================
// 1. LECHO MARINO ESTILIZADO + PARTÍCULAS DE AGUA (seabedGroup)
// =====================================================================
const seabedGroup = new THREE.Group();
seabedGroup.position.set(0, -0.82, 0);
scene.add(seabedGroup);

const bedGeo = new THREE.PlaneGeometry(5.6, 5.6, 28, 28);
bedGeo.rotateX(-Math.PI / 2);
const bedPos = bedGeo.attributes.position;
for (let i = 0; i < bedPos.count; i++) {
  const x = bedPos.getX(i);
  const z = bedPos.getZ(i);
  const h = 0.06 * Math.sin(x * 1.9 + 0.4) * Math.cos(z * 1.7) + 0.03 * Math.sin((x + z) * 3.1);
  bedPos.setY(i, h);
}
bedGeo.computeVertexNormals();
const bedMat = mat(0x161E42, { map: texSeabed, roughness: 0.92, metalness: 0.04 });
const bedMesh = new THREE.Mesh(bedGeo, bedMat);
seabedGroup.add(bedMesh);

// Burbujas / partículas abisales en bucle periódico
const waterParticles = [];
const wpGeo = new THREE.SphereGeometry(0.014, 8, 8);
const wpMat = new THREE.MeshBasicMaterial({ color: 0x7FB8FF, transparent: true, opacity: 0.35 });
for (let i = 0; i < 24; i++) {
  const m = new THREE.Mesh(wpGeo, wpMat);
  m.userData = {
    x: (rng() - 0.5) * 1.6,
    z: (rng() - 0.5) * 1.6,
    ph: rng(),
    cycles: 2 + Math.floor(rng() * 3), // entero -> bucle exacto en CFG.total
  };
  seabedGroup.add(m);
  waterParticles.push(m);
}

// =====================================================================
// 2. CABLE SUBMARINO 3D MULTICAPA (cableGroup) — PROTAGONISTA
// =====================================================================
const cableGroup = new THREE.Group();
scene.add(cableGroup);

// Sombra suave bajo el cable
const cableShadow = shadowDisc(0.95, 0.45);
cableShadow.position.set(0, -0.22, 0);
cableShadow.scale.set(1.2, 0.35, 1);
cableGroup.add(cableShadow);

// Capa 1: Cubierta exterior de polietileno (se desliza a la izquierda en exploded view)
const polyGroup = new THREE.Group();
cableGroup.add(polyGroup);
const polyMat = mat(0x1D264D, { map: texPoly, roughness: 0.48, metalness: 0.12 });
const polyMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 1.45, 32, 1, false), polyMat);
polyMesh.rotation.z = Math.PI / 2;
polyGroup.add(polyMesh);

// Anillo coral de acento en el borde del polietileno
const ringAccentMat = new THREE.MeshBasicMaterial({ color: 0xFF6B5E });
const polyRing = new THREE.Mesh(new THREE.TorusGeometry(0.116, 0.008, 12, 32), ringAccentMat);
polyRing.rotation.y = Math.PI / 2;
polyRing.position.x = 0.72;
polyGroup.add(polyRing);

// Capa 2: Corona de 12 hilos de acero
const steelGroup = new THREE.Group();
cableGroup.add(steelGroup);
const steelMat = mat(0xB8C5E2, { roughness: 0.25, metalness: 0.85 });
for (let i = 0; i < 12; i++) {
  const a = (i / 12) * Math.PI * 2;
  const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 1.38, 10), steelMat);
  wire.rotation.z = Math.PI / 2;
  wire.position.set(0, Math.cos(a) * 0.088, Math.sin(a) * 0.088);
  steelGroup.add(wire);
}

// Capa 3: Tubo de cobre
const copperGroup = new THREE.Group();
cableGroup.add(copperGroup);
const copperMat = mat(0xDF8448, { roughness: 0.28, metalness: 0.82 });
const copperMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 1.34, 28), copperMat);
copperMesh.rotation.z = Math.PI / 2;
copperGroup.add(copperMesh);

// Capa 4: Núcleo con 4 fibras de vidrio luminosas (coral y amarillo)
const fiberGroup = new THREE.Group();
cableGroup.add(fiberGroup);
const fiberColors = [0xFF6B5E, 0xFFC83D, 0xFF6B5E, 0xFFF3D6];
for (let i = 0; i < 4; i++) {
  const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
  const fMat = new THREE.MeshStandardMaterial({
    color: fiberColors[i],
    emissive: fiberColors[i],
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });
  const fMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.42, 12), fMat);
  fMesh.rotation.z = Math.PI / 2;
  fMesh.position.set(0, Math.cos(a) * 0.024, Math.sin(a) * 0.024);
  fiberGroup.add(fMesh);
}

// Pulsos de datos coral viajando a lo largo del cable (bucle periódico)
const cablePulses = [];
const pulseGeo = new THREE.SphereGeometry(0.026, 12, 12);
for (let i = 0; i < 5; i++) {
  const pMat = new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xFF6B5E : 0xFFC83D, transparent: true, opacity: 0.95 });
  const pm = new THREE.Mesh(pulseGeo, pMat);
  pm.userData = { offset: i / 5 };
  cableGroup.add(pm);
  cablePulses.push(pm);
}

// =====================================================================
// 3. NUBE GEOMÉTRICA 3D + PARTÍCULAS DESCENDENTES (cloudGroup, Escena 0)
// =====================================================================
const cloudGroup = new THREE.Group();
scene.add(cloudGroup);
const cloudMat = mat(0xE8EEFF, { roughness: 0.4, metalness: 0.05, transparent: true, opacity: 0.88 });
const puffSpecs = [
  [0, 0.05, 0, 0.22],
  [-0.22, -0.02, 0.02, 0.17],
  [0.22, -0.01, -0.02, 0.16],
  [-0.1, 0.12, 0.04, 0.15],
  [0.12, 0.1, 0.03, 0.14],
];
const cloudPuffs = [];
for (const [x, y, z, r] of puffSpecs) {
  const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 2), cloudMat);
  m.position.set(x, y, z);
  m.userData = { bx: x, by: y, bz: z };
  cloudGroup.add(m);
  cloudPuffs.push(m);
}

// Partículas coral que bajan de la nube al cable
const dropGroup = new THREE.Group();
scene.add(dropGroup);
const dropParticles = [];
const dropMat = new THREE.MeshBasicMaterial({ color: 0xFF6B5E, transparent: true, opacity: 0.9 });
for (let i = 0; i < 16; i++) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), dropMat);
  m.userData = {
    x0: (rng() - 0.5) * 0.55,
    z0: (rng() - 0.5) * 0.25,
    delay: rng() * 0.45,
  };
  dropGroup.add(m);
  dropParticles.push(m);
}

// =====================================================================
// 4. GLOBO TERRÁQUEO 3D + ARCOS SUBMARINOS + SATÉLITE (globeGroup, Esc. 1-2)
// =====================================================================
const globeGroup = new THREE.Group();
globeGroup.position.set(0, -0.52, 0);
scene.add(globeGroup);

const GLOBE_R = 0.66;
const globeBody = new THREE.Mesh(
  new THREE.SphereGeometry(GLOBE_R, 36, 36),
  mat(0x16204A, { roughness: 0.62, metalness: 0.15 })
);
globeGroup.add(globeBody);

// Malla de meridianos/paralelos sutil
const wireGlobe = new THREE.Mesh(
  new THREE.SphereGeometry(GLOBE_R + 0.005, 18, 12),
  new THREE.MeshBasicMaterial({ color: 0x2B3B78, wireframe: true, transparent: true, opacity: 0.45 })
);
globeGroup.add(wireGlobe);

// Continentes estilizados con parches de puntos crema/tinta3
const landMat = new THREE.MeshBasicMaterial({ color: 0x32458A });
const landCenters = [
  [-0.9, 0.5], [-0.7, 0.2], [-0.8, -0.3], // Américas
  [0.2, 0.65], [0.35, 0.2], [0.25, -0.2], // Europa / África
  [1.2, 0.5], [1.6, 0.35], [1.8, -0.35],  // Asia / Oceanía
];
for (const [lon, lat] of landCenters) {
  for (let k = 0; k < 10; k++) {
    const la = lat + (rng() - 0.5) * 0.36;
    const lo = lon + (rng() - 0.5) * 0.38;
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.028 + rng() * 0.02, 8, 8), landMat);
    dot.position.set(
      GLOBE_R * Math.cos(la) * Math.sin(lo),
      GLOBE_R * Math.sin(la),
      GLOBE_R * Math.cos(la) * Math.cos(lo)
    );
    globeGroup.add(dot);
  }
}

// Arcos de cables submarinos sobre el globo
function latLonToVec(lat, lon, r) {
  return new THREE.Vector3(
    r * Math.cos(lat) * Math.sin(lon),
    r * Math.sin(lat),
    r * Math.cos(lat) * Math.cos(lon)
  );
}

const arcPairs = [
  [[0.55, -0.85], [0.62, 0.05]],
  [[0.45, -0.80], [0.25, 0.15]],
  [[-0.25, -0.65], [0.15, 0.10]],
  [[0.35, 0.25], [0.42, 1.35]],
  [[0.15, 0.45], [-0.30, 1.75]],
  [[0.50, 1.45], [0.48, 2.35]],
  [[-0.35, 1.80], [0.40, -1.55]],
  [[0.32, -1.65], [0.50, -0.95]],
  [[0.10, -0.55], [-0.25, 0.30]],
  [[0.55, 0.20], [0.58, 1.15]],
  [[0.42, 2.40], [0.35, -2.10]],
  [[-0.15, 2.60], [0.25, -2.50]],
  [[0.55, -2.40], [0.48, -1.40]],
  [[-0.20, -2.80], [-0.10, 2.20]],
];

const submarineArcs = [];
const arcPackets = [];
for (let i = 0; i < arcPairs.length; i++) {
  const [pA, pB] = arcPairs[i];
  const vA = latLonToVec(pA[0], pA[1], GLOBE_R + 0.015);
  const vB = latLonToVec(pB[0], pB[1], GLOBE_R + 0.015);
  const mid = vA.clone().add(vB).multiplyScalar(0.5).normalize().multiplyScalar(GLOBE_R + 0.12);
  const curve = new THREE.QuadraticBezierCurve3(vA, mid, vB);
  const tubeGeo = new THREE.TubeGeometry(curve, 24, 0.016, 8, false);
  const tubeMat = new THREE.MeshBasicMaterial({
    color: i % 3 === 0 ? 0xFFC83D : 0xFF5244,
    transparent: true,
    opacity: 0.95,
  });
  const mesh = new THREE.Mesh(tubeGeo, tubeMat);
  mesh.userData = { idx: i, curve };
  globeGroup.add(mesh);
  submarineArcs.push(mesh);

  const pkt = new THREE.Mesh(
    new THREE.SphereGeometry(0.025, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xFFF3D6 })
  );
  pkt.userData = { curve, offset: i * 0.11 };
  globeGroup.add(pkt);
  arcPackets.push(pkt);
}

// Pequeño satélite tenue arriba-derecha del globo (representa el 1% restante)
const satGroup = new THREE.Group();
satGroup.position.set(0.56, 0.62, 0.15);
globeGroup.add(satGroup);
const satMat = mat(0x566294, { roughness: 0.4, metalness: 0.5 });
satGroup.add(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.06), satMat));
const wing1 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 0.008), satMat);
wing1.position.x = 0.12;
const wing2 = wing1.clone();
wing2.position.x = -0.12;
satGroup.add(wing1, wing2);

// =====================================================================
// 5. MANGUERA DE JARDÍN COMPARATIVA (hoseGroup, Escena 4)
// =====================================================================
const hoseGroup = new THREE.Group();
scene.add(hoseGroup);
const hoseMat = mat(0x28B89A, { roughness: 0.42, metalness: 0.08 });
const hoseMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.35, 28), hoseMat);
hoseMesh.rotation.z = Math.PI / 2;
hoseGroup.add(hoseMesh);

const brassMat = mat(0xFFC83D, { roughness: 0.25, metalness: 0.8 });
const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.12, 0.14, 24), brassMat);
nozzle.rotation.z = Math.PI / 2;
nozzle.position.x = 0.72;
hoseGroup.add(nozzle);

// =====================================================================
// 6. ANCLA + CHISPA DE AVERÍA + TIBURÓN LEJANO (Escena 6)
// =====================================================================
const anchorGroup = new THREE.Group();
scene.add(anchorGroup);
const anchorMat = mat(0xC8D3EA, { roughness: 0.3, metalness: 0.85 });

const shank = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.65, 16), anchorMat);
shank.position.y = 0.32;
anchorGroup.add(shank);

const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.32, 12), anchorMat);
crossbar.rotation.z = Math.PI / 2;
crossbar.position.y = 0.56;
anchorGroup.add(crossbar);

const anchorRing = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.015, 10, 20), anchorMat);
anchorRing.position.y = 0.68;
anchorGroup.add(anchorRing);

const flukeArc = new THREE.Mesh(
  new THREE.TorusGeometry(0.19, 0.026, 12, 24, Math.PI),
  anchorMat
);
flukeArc.rotation.z = Math.PI;
flukeArc.position.y = 0.19;
anchorGroup.add(flukeArc);

// Destello suave radial + anillo expansivo de corte en el cable
const texSpark = canvasTex(128, 128, (cx, w, h) => {
  const gr = cx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  gr.addColorStop(0, "rgba(255,243,214,0.95)");
  gr.addColorStop(0.28, "rgba(255,200,61,0.80)");
  gr.addColorStop(0.65, "rgba(255,107,94,0.28)");
  gr.addColorStop(1, "rgba(255,107,94,0)");
  cx.fillStyle = gr;
  cx.fillRect(0, 0, w, h);
});
const sparkGroup = new THREE.Group();
scene.add(sparkGroup);
const sparkMat = new THREE.MeshBasicMaterial({ map: texSpark, transparent: true, opacity: 0, depthWrite: false });
const sparkCore = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), sparkMat);
const sparkRingMat = new THREE.MeshBasicMaterial({ color: 0xFFC83D, transparent: true, opacity: 0, side: THREE.DoubleSide });
const sparkRing = new THREE.Mesh(new THREE.RingGeometry(0.08, 0.11, 28), sparkRingMat);
sparkGroup.add(sparkCore, sparkRing);

// Silueta de tiburón estilizada (pasa de largo al fondo)
const sharkGroup = new THREE.Group();
scene.add(sharkGroup);
const sharkMat = mat(0x2E3B70, { roughness: 0.65, metalness: 0.1 });
const sharkBody = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.75, 16), sharkMat);
sharkBody.rotation.z = -Math.PI / 2;
sharkGroup.add(sharkBody);
const sharkFin = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.22, 4), sharkMat);
sharkFin.position.set(-0.02, 0.14, 0);
sharkFin.rotation.z = 0.35;
sharkGroup.add(sharkFin);
const sharkTail = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 4), sharkMat);
sharkTail.position.set(-0.42, 0.02, 0);
sharkTail.rotation.z = Math.PI / 2;
sharkGroup.add(sharkTail);

// =====================================================================
// 7. DOS RUTAS PARALELAS DE DESVÍO DE RED (routesGroup, Escena 7)
// =====================================================================
const routesGroup = new THREE.Group();
routesGroup.position.set(0, -0.45, 0);
scene.add(routesGroup);

const routeMatA = new THREE.MeshBasicMaterial({ color: 0xFF5244, transparent: true, opacity: 0.85 });
const routeMatB = new THREE.MeshBasicMaterial({ color: 0xFF5244, transparent: true, opacity: 0.95 });
const routeMatBridge = new THREE.MeshBasicMaterial({ color: 0xFFC83D, transparent: true, opacity: 0.9 });

const curveA = new THREE.LineCurve3(new THREE.Vector3(-0.82, 0.22, 0), new THREE.Vector3(0.82, 0.22, 0));
const curveB = new THREE.LineCurve3(new THREE.Vector3(-0.82, -0.22, 0), new THREE.Vector3(0.82, -0.22, 0));
const curveBridge = new THREE.QuadraticBezierCurve3(
  new THREE.Vector3(-0.32, 0.22, 0),
  new THREE.Vector3(-0.08, 0.0, 0.08),
  new THREE.Vector3(0.18, -0.22, 0)
);

routesGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curveA, 16, 0.028, 12, false), routeMatA));
routesGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curveB, 16, 0.028, 12, false), routeMatB));
routesGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curveBridge, 16, 0.022, 10, false), routeMatBridge));

const faultNode = new THREE.Mesh(
  new THREE.SphereGeometry(0.065, 16, 16),
  new THREE.MeshBasicMaterial({ color: 0xFFC83D })
);
faultNode.position.set(0.26, 0.22, 0);
routesGroup.add(faultNode);

const routePackets = [];
for (let i = 0; i < 6; i++) {
  const pm = new THREE.Mesh(
    new THREE.SphereGeometry(0.042, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0xFFC83D })
  );
  pm.userData = { offset: i / 6 };
  routesGroup.add(pm);
  routePackets.push(pm);
}

// =====================================================================
// CÁMARA EN BUCLE EXACTO (CAM_KEYS[0] === CAM_KEYS[last])
// =====================================================================
const CAM_KEYS = [
  [0,        [0, 1.35, 6.2],  [0, -0.35, 0]],
  [K.l1,     [0, 1.15, 6.3],  [0, -0.35, 0]],
  [K.l2,     [0.2, 1.0, 6.2], [0, -0.38, 0]],
  [K.l3,     [0, 1.25, 6.1],  [0, -0.40, 0]],
  [K.l4,     [0.1, 1.15, 5.8], [0, -0.42, 0]],
  [K.l5,     [0, 1.05, 5.6],  [0, -0.40, 0]],
  [K.l6,     [0, 1.25, 6.0],  [0, -0.38, 0]],
  [K.l7,     [0, 1.55, 6.2],  [0, -0.42, 0]],
  [K.l8,     [0, 1.40, 6.2],  [0, -0.36, 0]],
  [CFG.total,[0, 1.35, 6.2],  [0, -0.35, 0]],
];

function dibujarFondo(t) {
  fondo3d(t, { halo: { x: 540, y: 1120, r: 520, color: C.acento, alpha: 0.20 } });
}

function dibujar(t) {
  const loopU = t / CFG.total;
  const [cp, cl] = camAt(CAM_KEYS, t);
  cam.position.set(cp[0], cp[1], cp[2]);
  cam.lookAt(cl[0], cl[1], cl[2]);

  // Partículas marinas siempre en bucle exacto
  for (const wp of waterParticles) {
    const ph = (loopU * wp.cycles + wp.ph) % 1;
    wp.position.set(
      wp.userData.x + 0.04 * Math.sin(ph * Math.PI * 2),
      0.1 + ph * 1.1,
      wp.userData.z
    );
    wp.scale.setScalar(Math.sin(ph * Math.PI));
  }

  // Visibilidad principal:
  // Cable protagonista en Escena 0, 3, 4, 5, 6, 8.
  // Globo en Escenas 1 y 2. Rutas paralelas en Escena 7.
  const globeVis = win(t, K.l1 - 0.1, K.l3 + 0.25, 0.35);
  const routesVis = win(t, K.l7 - 0.1, K.l8 + 0.15, 0.30);
  const cableVis = Math.max(0, 1 - globeVis - routesVis);

  seabedGroup.visible = globeVis < 0.95 && routesVis < 0.95;

  // ---- Cable 3D multicapa
  cableGroup.visible = cableVis > 0.02;
  if (cableGroup.visible) {
    const hoseFactor = win(t, K.l4, K.l5, 0.35);
    const explode = win(t, K.l5, K.l6, 0.45);

    // En Escena 4 (manguera) el cable sube un poco para dejar sitio a la manguera debajo
    cableGroup.position.set(0, lerp(-0.55, -0.22, hoseFactor), 0);
    cableGroup.rotation.set(
      lerp(0.06, 0.02, explode),
      lerp(-0.35, -0.12, explode),
      lerp(0.08, 0.0, explode)
    );
    cableGroup.scale.setScalar(lerp(0.95, 0.78, explode) * cableVis + 0.05);

    // Despiece telescópico en 4 capas (Escena 5)
    polyGroup.position.x = lerp(0, -0.28, explode);
    steelGroup.position.x = lerp(0, -0.08, explode);
    copperGroup.position.x = lerp(0, 0.12, explode);
    fiberGroup.position.x = lerp(0, 0.30, explode);

    // Pulsos coral por el núcleo en bucle exacto (6 vueltas por ciclo total)
    for (const pm of cablePulses) {
      const pu = (loopU * 6 + pm.userData.offset) % 1;
      pm.position.set(lerp(-0.70, 0.70, pu), 0, 0);
      pm.scale.setScalar(Math.sin(pu * Math.PI) * (1 - 0.3 * explode));
    }
  }

  // ---- Nube geométrica + gotas coral (Escena 0: t = 0.08 .. K.l1)
  const cloudIn = paso(t, 0.08, 0.45, eo);
  const cloudOut = paso(t, K.fondo0 - 0.2, 0.75, eio);
  const cloudOp = cloudIn * (1 - cloudOut);
  cloudGroup.visible = cloudOp > 0.02;
  if (cloudGroup.visible) {
    cloudGroup.position.set(0, 0.02 + 0.03 * Math.sin(loopU * Math.PI * 6), 0);
    cloudGroup.scale.setScalar(cloudOp);
    cloudMat.opacity = 0.88 * cloudOp;
    for (const pf of cloudPuffs) {
      pf.position.set(
        pf.userData.bx * (1 + 0.35 * cloudOut),
        pf.userData.by * (1 - 0.3 * cloudOut),
        pf.userData.bz
      );
    }
  }

  const dropWin = win(t, K.cielo, K.l1 - 0.1, 0.35);
  dropGroup.visible = dropWin > 0.02;
  if (dropGroup.visible) {
    for (const dp of dropParticles) {
      const du = clamp01((t - K.cielo - dp.userData.delay) / 1.4);
      dp.position.set(dp.userData.x0 * (1 - 0.4 * du), lerp(0.0, -0.55, du), dp.userData.z0);
      dp.scale.setScalar(dropWin * Math.sin(du * Math.PI));
    }
  }

  // ---- Globo terráqueo + arcos submarinos (Escenas 1 y 2)
  globeGroup.visible = globeVis > 0.02;
  if (globeGroup.visible) {
    globeGroup.scale.setScalar(globeVis);
    globeGroup.rotation.y = -0.3 + (t - K.l1) * 0.28;
    const moreArcs = paso(t, K.l2, 1.8, eio);
    for (let i = 0; i < submarineArcs.length; i++) {
      const a = submarineArcs[i];
      const show = i < 4 ? 1 : clamp01((moreArcs - (i - 4) * 0.12) / 0.25);
      a.visible = show > 0.02;
      a.material.opacity = 0.9 * show * globeVis;
    }
    for (const pkt of arcPackets) {
      const pu = (t * 0.65 + pkt.userData.offset) % 1;
      pkt.position.copy(pkt.userData.curve.getPoint(pu));
      pkt.scale.setScalar(globeVis * Math.sin(pu * Math.PI));
    }
    satGroup.rotation.y = t * 0.8;
  }

  // ---- Manguera comparativa (Escena 4)
  const hoseVis = win(t, K.l4, K.l5, 0.35);
  hoseGroup.visible = hoseVis > 0.02;
  if (hoseGroup.visible) {
    hoseGroup.position.set(0, -0.60, 0.12);
    hoseGroup.rotation.set(0.06, -0.35, 0.08);
    hoseGroup.scale.setScalar(0.95 * hoseVis);
  }

  // ---- Ancla + chispa + tiburón (Escena 6)
  const anchorWin = win(t, K.l6, K.l7, 0.3);
  anchorGroup.visible = anchorWin > 0.02;
  if (anchorGroup.visible) {
    const drop = paso(t, K.l6 + 0.6, 1.3, eio);
    anchorGroup.position.set(lerp(0.55, -0.22, drop), lerp(-0.32, -0.56, drop), 0.14);
    anchorGroup.rotation.z = lerp(-0.32, 0.18, drop);
    anchorGroup.scale.setScalar(anchorWin * 0.65);
  }

  const sparkPulse = Math.exp(-Math.pow((t - (K.anclas + 0.12)) / 0.38, 2));
  sparkGroup.visible = sparkPulse > 0.02;
  if (sparkGroup.visible) {
    sparkGroup.position.set(-0.20, -0.54, 0.16);
    sparkGroup.lookAt(cam.position);
    sparkCore.scale.setScalar(0.75 + 0.9 * sparkPulse);
    sparkRing.scale.setScalar(0.8 + 1.4 * (1 - sparkPulse * 0.5));
    sparkMat.opacity = sparkPulse * 0.95;
    sparkRingMat.opacity = sparkPulse * 0.65;
  }

  const sharkWin = win(t, K.c100, K.l7 - 0.1, 0.3);
  sharkGroup.visible = sharkWin > 0.02;
  if (sharkGroup.visible) {
    const su = clamp01((t - K.c100) / 3.4);
    sharkGroup.position.set(lerp(-1.15, 1.15, su), -0.15 + 0.04 * Math.sin(t * 4), -0.75);
    sharkGroup.scale.setScalar(sharkWin * 0.72);
  }

  // ---- Dos rutas paralelas con desvío automático (Escena 7)
  routesGroup.visible = routesVis > 0.02;
  if (routesGroup.visible) {
    routesGroup.scale.setScalar(routesVis);
    const reroute = paso(t, K.l7 + 0.35, 0.75, eio);
    const blink = 0.4 + 0.6 * Math.abs(Math.sin(t * 10));
    faultNode.scale.setScalar(reroute * blink);
    routeMatA.opacity = lerp(0.85, 0.35, reroute) * routesVis;
    routeMatBridge.opacity = reroute * routesVis;

    for (const rp of routePackets) {
      const pu = (t * 0.75 + rp.userData.offset) % 1;
      if (reroute < 0.35) {
        rp.position.copy(curveA.getPoint(pu));
      } else if (pu < 0.31) {
        rp.position.copy(curveA.getPoint(pu));
      } else if (pu < 0.61) {
        rp.position.copy(curveBridge.getPoint((pu - 0.31) / 0.30));
      } else {
        rp.position.copy(curveB.getPoint(pu));
      }
      rp.scale.setScalar(routesVis);
    }
  }

  // ---- RÓTULOS (.big / .tag)
  // En t = 0 y t >= CFG.total - 0.12 todos opacidad 0 -> bucle exacto
  rotulo("t-cielo",   t, 0.20,      K.l1 - 0.15);
  rotulo("t-99",      t, K.l1,      K.l2 - 0.15);
  rotulo("t-14m",     t, K.l2,      K.l3 - 0.15);
  rotulo("t-prof",    t, K.l3,      K.l4 - 0.15);
  rotulo("t-mang",    t, K.l4,      K.l5 - 0.15);
  rotulo("t-cota",    t, K.l4 + 0.15, K.l5 - 0.15);
  rotulo("t-capas",   t, K.l5,      K.l6 - 0.15);
  rotulo("t-averias", t, K.l6,      K.l7 - 0.15);
  rotulo("t-desvio",  t, K.l7,      K.l8 - 0.15);
  rotulo("t-cierre",  t, K.l8 + 0.2, K.end - 0.45);
}
