// Reel 22 — Por qué las ventanas de avión son redondas (Three.js r149, acento azul)
// Todo es función pura de t (segundos). Cero Math.random(), cero Date.now().

const rng = seeded(2208);

// ---- Texturas procedurales satinadas
const texAlum = canvasTex(512, 512, (cx, w, h) => {
  cx.fillStyle = "#CFD8EA";
  cx.fillRect(0, 0, w, h);
  const r = seeded(101);
  for (let y = 0; y < h; y += 2) {
    const a = 0.03 + r() * 0.05;
    cx.fillStyle = r() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(30,37,80,${a})`;
    cx.fillRect(0, y, w, 1.5);
  }
  // sutiles líneas de panel
  cx.strokeStyle = "rgba(16,20,43,0.12)";
  cx.lineWidth = 2;
  cx.strokeRect(12, 12, w - 24, h - 24);
});

const texFuse = canvasTex(512, 512, (cx, w, h) => {
  cx.fillStyle = "#B6C3DC";
  cx.fillRect(0, 0, w, h);
  const r = seeded(202);
  for (let y = 0; y < h; y += 3) {
    cx.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.04)" : "rgba(16,20,43,0.05)";
    cx.fillRect(0, y, w, 2);
  }
  cx.strokeStyle = "rgba(30,37,80,0.22)";
  cx.lineWidth = 2;
  for (let x = 64; x < w; x += 128) {
    cx.beginPath(); cx.moveTo(x, 0); cx.lineTo(x, h); cx.stroke();
    cx.fillStyle = "rgba(255,243,214,0.35)";
    for (let y = 16; y < h; y += 28) {
      cx.beginPath(); cx.arc(x - 8, y, 2, 0, 7); cx.fill();
      cx.beginPath(); cx.arc(x + 8, y, 2, 0, 7); cx.fill();
    }
  }
}, true);

// ---- Geometría paramétrica de rectángulo redondeado (u in [0, 1))
function sampleRoundedRect(u, hw, hh, r) {
  r = Math.min(r, hw * 0.98, hh * 0.98);
  const sx = Math.max(0.001, hw - r);
  const sy = Math.max(0.001, hh - r);
  const Lx = 2 * sx, Ly = 2 * sy, Lc = 0.5 * Math.PI * r;
  const P = 2 * Lx + 2 * Ly + 4 * Lc;
  let d = ((u % 1) + 1) % 1 * P;

  // Empieza arriba centro-derecha y recorre sentido horario
  if (d < sx) return [d, hh];
  d -= sx;
  if (d < Lc) { const a = Math.PI * 0.5 - (d / Lc) * (Math.PI * 0.5); return [sx + r * Math.cos(a), sy + r * Math.sin(a)]; }
  d -= Lc;
  if (d < Ly) return [hw, sy - d];
  d -= Ly;
  if (d < Lc) { const a = -(d / Lc) * (Math.PI * 0.5); return [sx + r * Math.cos(a), -sy + r * Math.sin(a)]; }
  d -= Lc;
  if (d < Lx) return [sx - d, -hh];
  d -= Lx;
  if (d < Lc) { const a = -Math.PI * 0.5 - (d / Lc) * (Math.PI * 0.5); return [-sx + r * Math.cos(a), -sy + r * Math.sin(a)]; }
  d -= Lc;
  if (d < Ly) return [-hw, -sy + d];
  d -= Ly;
  if (d < Lc) { const a = Math.PI - (d / Lc) * (Math.PI * 0.5); return [-sx + r * Math.cos(a), sy + r * Math.sin(a)]; }
  d -= Lc;
  return [-sx + d, hh];
}

// =====================================================================
// 1. VENTANILLA PRINCIPAL PARAMÉTRICA (winGroup)
// =====================================================================
const winGroup = new THREE.Group();
scene.add(winGroup);

const N_SEG = 72;

// Marco 3D extruido (frente, interior, exterior, trasera) -> 4 * N_SEG * 2 triángulos
function makeRingGeo() {
  const geo = new THREE.BufferGeometry();
  const vCount = N_SEG * 4 * 2; // 4 quads por segmento -> mejor usar índices: 4 tiras x N_SEG
  const pos = new Float32Array(N_SEG * 8 * 3); // 4 pares de vértices (fIn, fOut, bIn, bOut) con normales por cara: usaremos 4 tiras independientes
  const idx = [];
  // 4 tiras: 0=frente (fIn->fOut), 1=interior (bIn->fIn), 2=exterior (fOut->bOut), 3=trasera (bOut->bIn)
  for (let s = 0; s < 4; s++) {
    const base = s * N_SEG * 2;
    for (let i = 0; i < N_SEG; i++) {
      const i0 = base + i * 2;
      const i1 = base + ((i + 1) % N_SEG) * 2;
      idx.push(i0, i0 + 1, i1, i1, i0 + 1, i1 + 1);
    }
  }
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setIndex(idx);
  return geo;
}

const frameGeo = makeRingGeo();
const frameMat = mat(0xD8E0F0, { map: texAlum, roughness: 0.32, metalness: 0.58 });
const frameMesh = new THREE.Mesh(frameGeo, frameMat);
winGroup.add(frameMesh);

// Contorno luminoso frontal
const rimPts = new Float32Array((N_SEG + 1) * 3);
const rimGeo = new THREE.BufferGeometry();
rimGeo.setAttribute("position", new THREE.BufferAttribute(rimPts, 3));
const rimMat = new THREE.LineBasicMaterial({ color: 0x7FB8FF, transparent: true, opacity: 0.9 });
const rimLine = new THREE.Line(rimGeo, rimMat);
winGroup.add(rimLine);

// 3 Capas acrílicas
const paneMeshes = [];
const paneEdges = [];
const paneColors = [0x99C8FF, 0x7FB8FF, 0xCFE4FF];
const paneOpacities = [0.28, 0.24, 0.32];

for (let p = 0; p < 3; p++) {
  const gPane = new THREE.BufferGeometry();
  const pos = new Float32Array((N_SEG + 1) * 3);
  const idx = [];
  for (let i = 0; i < N_SEG; i++) {
    idx.push(0, i + 1, ((i + 1) % N_SEG) + 1);
  }
  gPane.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  gPane.setIndex(idx);
  const mPane = new THREE.MeshStandardMaterial({
    color: paneColors[p],
    transparent: true,
    opacity: paneOpacities[p],
    roughness: 0.12,
    metalness: 0.08,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(gPane, mPane);
  winGroup.add(mesh);
  paneMeshes.push(mesh);

  const eGeo = new THREE.BufferGeometry();
  eGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array((N_SEG + 1) * 3), 3));
  const eLine = new THREE.Line(eGeo, new THREE.LineBasicMaterial({ color: 0xFFF3D6, transparent: true, opacity: 0.0 }));
  mesh.add(eLine);
  paneEdges.push(eLine);
}

// Remaches años 50 (aparecen cuando sq > 0.3)
const rivetGroup = new THREE.Group();
winGroup.add(rivetGroup);
const rivetMat = mat(0xFFF3D6, { roughness: 0.3, metalness: 0.85 });
const rivetMeshes = [];
for (let i = 0; i < 16; i++) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 8), rivetMat);
  rivetGroup.add(m);
  rivetMeshes.push(m);
}

// Agujero de purga en capa intermedia (paneMeshes[1])
const bleedGroup = new THREE.Group();
paneMeshes[1].add(bleedGroup);
const bleedRing = new THREE.Mesh(
  new THREE.TorusGeometry(0.048, 0.012, 10, 24),
  new THREE.MeshStandardMaterial({ color: 0xFFC83D, emissive: 0xFFC83D, emissiveIntensity: 0.55, roughness: 0.25 })
);
bleedGroup.add(bleedRing);
const bleedCore = new THREE.Mesh(
  new THREE.CircleGeometry(0.038, 20),
  new THREE.MeshBasicMaterial({ color: 0x10142B, side: THREE.DoubleSide })
);
bleedGroup.add(bleedCore);
const bleedHalo = new THREE.Mesh(
  new THREE.RingGeometry(0.06, 0.14, 28),
  new THREE.MeshBasicMaterial({ color: 0xFFC83D, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false })
);
bleedGroup.add(bleedHalo);

// Partículas de aire equilibrando presión por el agujero de purga
const airParticles = [];
const airGeo = new THREE.SphereGeometry(0.022, 8, 8);
const airMat = new THREE.MeshBasicMaterial({ color: 0x7FB8FF, transparent: true, opacity: 0.85 });
for (let i = 0; i < 20; i++) {
  const m = new THREE.Mesh(airGeo, airMat);
  m.userData = { phase: rng(), spreadX: (rng() - 0.5) * 0.28, spreadY: (rng() - 0.5) * 0.22, dir: i % 2 === 0 ? 1 : -1 };
  bleedGroup.add(m);
  airParticles.push(m);
}

// Fondo azul cielo sutil detrás de la ventanilla (para escenas 0 y 8)
const skyBackMat = new THREE.MeshBasicMaterial({ color: 0x243B7A, transparent: true, opacity: 0.72, side: THREE.DoubleSide });
const skyBackGeo = new THREE.BufferGeometry();
skyBackGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array((N_SEG + 1) * 3), 3));
const skyIdx = [];
for (let i = 0; i < N_SEG; i++) skyIdx.push(0, i + 1, ((i + 1) % N_SEG) + 1);
skyBackGeo.setIndex(skyIdx);
const skyBackMesh = new THREE.Mesh(skyBackGeo, skyBackMat);
skyBackMesh.position.z = -0.35;
winGroup.add(skyBackMesh);

// Nubes estilizadas pasando al fondo
const cloudsGroup = new THREE.Group();
cloudsGroup.position.z = -1.35;
winGroup.add(cloudsGroup);

const cloudMat1 = mat(0xFFF3D6, { roughness: 0.85, metalness: 0.0, transparent: true, opacity: 0.92 });
const cloudMat2 = mat(0xB8D6FF, { roughness: 0.85, metalness: 0.0, transparent: true, opacity: 0.85 });
const clouds = [];
const cloudSpecs = [
  { x0: 0.0, y: 0.22, s: 1.0, mat: cloudMat1 },
  { x0: 0.35, y: -0.28, s: 0.78, mat: cloudMat2 },
  { x0: 0.68, y: 0.42, s: 0.65, mat: cloudMat1 },
];
for (const sp of cloudSpecs) {
  const cg = new THREE.Group();
  const puffs = [[-0.26, 0, 0.22], [0, 0.08, 0.28], [0.28, 0.01, 0.21], [0.1, -0.06, 0.19]];
  for (const [px, py, pr] of puffs) {
    const sph = new THREE.Mesh(new THREE.SphereGeometry(pr * sp.s, 14, 12), sp.mat);
    sph.position.set(px * sp.s, py * sp.s, 0);
    sph.scale.set(1.25, 0.85, 0.65);
    cg.add(sph);
  }
  cg.userData = { x0: sp.x0, y: sp.y };
  cloudsGroup.add(cg);
  clouds.push(cg);
}

function updateWindowGeo(sq, explode, skyOp) {
  const hw = lerp(0.68, 0.78, sq);
  const hh = lerp(0.96, 0.79, sq);
  const r = lerp(hw * 0.98, 0.12, sq);
  const thick = lerp(0.22, 0.26, sq);
  const zF = 0.13, zB = -0.13;

  const fPos = frameGeo.attributes.position.array;
  const rPos = rimGeo.attributes.position.array;
  const sPos = skyBackGeo.attributes.position.array;
  sPos[0] = 0; sPos[1] = 0; sPos[2] = 0;

  for (let p = 0; p < 3; p++) {
    const arr = paneMeshes[p].geometry.attributes.position.array;
    arr[0] = 0; arr[1] = 0; arr[2] = 0;
  }

  for (let i = 0; i < N_SEG; i++) {
    const u = i / N_SEG;
    const [ix, iy] = sampleRoundedRect(u, hw, hh, r);
    const [ox, oy] = sampleRoundedRect(u, hw + thick, hh + thick, r + thick * 0.75);

    // Strip 0: Frente (fIn -> fOut)
    let b0 = i * 2 * 3;
    fPos[b0] = ix; fPos[b0 + 1] = iy; fPos[b0 + 2] = zF;
    fPos[b0 + 3] = ox; fPos[b0 + 4] = oy; fPos[b0 + 5] = zF;

    // Strip 1: Interior (bIn -> fIn)
    let b1 = (N_SEG * 2 + i * 2) * 3;
    fPos[b1] = ix; fPos[b1 + 1] = iy; fPos[b1 + 2] = zB;
    fPos[b1 + 3] = ix; fPos[b1 + 4] = iy; fPos[b1 + 5] = zF;

    // Strip 2: Exterior (fOut -> bOut)
    let b2 = (N_SEG * 4 + i * 2) * 3;
    fPos[b2] = ox; fPos[b2 + 1] = oy; fPos[b2 + 2] = zF;
    fPos[b2 + 3] = ox; fPos[b2 + 4] = oy; fPos[b2 + 5] = zB;

    // Strip 3: Trasera (bOut -> bIn)
    let b3 = (N_SEG * 6 + i * 2) * 3;
    fPos[b3] = ox; fPos[b3 + 1] = oy; fPos[b3 + 2] = zB;
    fPos[b3 + 3] = ix; fPos[b3 + 4] = iy; fPos[b3 + 5] = zB;

    // Rim & sky
    rPos[i * 3] = ix * 1.02; rPos[i * 3 + 1] = iy * 1.02; rPos[i * 3 + 2] = zF + 0.012;
    sPos[(i + 1) * 3] = ix * 0.99; sPos[(i + 1) * 3 + 1] = iy * 0.99; sPos[(i + 1) * 3 + 2] = 0;

    for (let p = 0; p < 3; p++) {
      const pArr = paneMeshes[p].geometry.attributes.position.array;
      const eArr = paneEdges[p].geometry.attributes.position.array;
      const sc = 0.985;
      pArr[(i + 1) * 3] = ix * sc; pArr[(i + 1) * 3 + 1] = iy * sc; pArr[(i + 1) * 3 + 2] = 0;
      eArr[i * 3] = ix * sc; eArr[i * 3 + 1] = iy * sc; eArr[i * 3 + 2] = 0;
    }
  }
  rPos[N_SEG * 3] = rPos[0]; rPos[N_SEG * 3 + 1] = rPos[1]; rPos[N_SEG * 3 + 2] = rPos[2];
  for (let p = 0; p < 3; p++) {
    const eArr = paneEdges[p].geometry.attributes.position.array;
    eArr[N_SEG * 3] = eArr[0]; eArr[N_SEG * 3 + 1] = eArr[1]; eArr[N_SEG * 3 + 2] = eArr[2];
    paneEdges[p].geometry.attributes.position.needsUpdate = true;
    paneEdges[p].material.opacity = explode * 0.7;
    paneMeshes[p].geometry.attributes.position.needsUpdate = true;
    paneMeshes[p].geometry.computeVertexNormals();
  }

  frameGeo.attributes.position.needsUpdate = true;
  frameGeo.computeVertexNormals();
  rimGeo.attributes.position.needsUpdate = true;
  skyBackGeo.attributes.position.needsUpdate = true;
  skyBackMesh.visible = skyOp > 0.02;
  skyBackMat.opacity = skyOp * 0.72;

  // Posición Z de las 3 capas en exploded view
  paneMeshes[0].position.z = lerp(0.05, -1.05, explode);
  paneMeshes[1].position.z = 0.0;
  paneMeshes[2].position.z = lerp(-0.05, 1.05, explode);

  // Remaches en el marco cuando sq > 0.2
  const rOp = clamp01((sq - 0.2) / 0.5);
  rivetGroup.visible = rOp > 0.02;
  for (let i = 0; i < 16; i++) {
    const [rx, ry] = sampleRoundedRect(i / 16, hw + thick * 0.52, hh + thick * 0.52, r + thick * 0.35);
    rivetMeshes[i].position.set(rx, ry, zF + 0.01);
    rivetMeshes[i].scale.setScalar(rOp);
  }

  // Color del marco: moderno satinado -> aluminio clásico 50s
  frameMat.color.set(mezcla("#DCE4F4", "#8FA0BE", sq));
  frameMat.metalness = lerp(0.52, 0.75, sq);

  // Posición del agujero de purga en capa intermedia
  bleedGroup.position.set(0, -hh + 0.16, 0.015);

  return { hw, hh, r };
}

// =====================================================================
// 2. FUSELAJE CILÍNDRICO 3D (fuselageGroup) — Escenas 2 y 3
// =====================================================================
const fuselageGroup = new THREE.Group();
scene.add(fuselageGroup);

const fuseCyl = new THREE.Mesh(
  new THREE.CylinderGeometry(1.25, 1.25, 4.2, 48, 8, false),
  mat(0xC2CEE4, { map: texFuse, roughness: 0.38, metalness: 0.62 })
);
fuseCyl.rotation.z = Math.PI / 2;
fuselageGroup.add(fuseCyl);

// 3 ventanas cuadradas sobre el fuselaje
const fuseWinMat = mat(0x2A365C, { roughness: 0.2, metalness: 0.3 });
const fuseFrameMat = mat(0xFFF3D6, { roughness: 0.35, metalness: 0.5 });
for (let i = -1; i <= 1; i++) {
  const wg = new THREE.Group();
  wg.position.set(i * 1.12, 0.12, 1.24);
  const f = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 0.06), fuseFrameMat);
  const g = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.07), fuseWinMat);
  wg.add(f, g);
  fuselageGroup.add(wg);
}

// Grieta luminosa sobre el fuselaje (Escena 3: 1954 Mediterráneo)
const crackCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0.24, 0.36, 1.28),
  new THREE.Vector3(0.45, 0.65, 1.15),
  new THREE.Vector3(0.32, 0.92, 0.92),
  new THREE.Vector3(0.68, 1.12, 0.65),
  new THREE.Vector3(0.55, 1.26, 0.25),
]);
const fuseCrackMesh = new THREE.Mesh(
  new THREE.TubeGeometry(crackCurve, 32, 0.026, 8, false),
  new THREE.MeshBasicMaterial({ color: 0xFF6B5E, transparent: true, opacity: 0.95 })
);
fuselageGroup.add(fuseCrackMesh);

// Flechas radiales de presión (Escena 4: Presión de cabina)
const arrowsGroup = new THREE.Group();
fuselageGroup.add(arrowsGroup);
const pressArrows = [];
const arrowMat = new THREE.MeshStandardMaterial({ color: 0xFFC83D, emissive: 0xFFC83D, emissiveIntensity: 0.45, roughness: 0.3 });
for (let i = 0; i < 12; i++) {
  const ang = (i / 12) * Math.PI * 2;
  const xOff = ((i % 3) - 1) * 1.05;
  const ag = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.30, 10), arrowMat);
  shaft.position.y = 0.15;
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.16, 12), arrowMat);
  head.position.y = 0.36;
  ag.add(shaft, head);
  ag.position.set(xOff, Math.sin(ang) * 1.18, Math.cos(ang) * 1.18);
  ag.rotation.x = Math.PI / 2 - ang;
  arrowsGroup.add(ag);
  pressArrows.push(ag);
}

// =====================================================================
// 3. PANEL DE ALUMINIO + FLUJO DE TENSIÓN + MICROGRIETAS (Escenas 4, 5, 6)
// =====================================================================
const wallGroup = new THREE.Group();
winGroup.add(wallGroup);

// Placa metálica alrededor de la ventanilla (cubre todo el encuadre sin cortes)
const wallMat = mat(0x28325E, { map: texAlum, roughness: 0.48, metalness: 0.45, transparent: true, opacity: 0.92 });
const wallMesh = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), wallMat);
wallMesh.position.z = -0.15;
wallGroup.add(wallMesh);

// 8 líneas de flujo de tensión (4 arriba, 4 abajo) con colores por vértice (azul -> amarillo en esquinas)
const flowLines = [];
const FLOW_PTS = 44;
for (let l = 0; l < 8; l++) {
  const gFlow = new THREE.BufferGeometry();
  gFlow.setAttribute("position", new THREE.BufferAttribute(new Float32Array(FLOW_PTS * 3), 3));
  gFlow.setAttribute("color", new THREE.BufferAttribute(new Float32Array(FLOW_PTS * 3), 3));
  const mFlow = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.95 });
  const line = new THREE.Line(gFlow, mFlow);
  wallGroup.add(line);
  flowLines.push(line);
}

// Puntos de concentración de tensión en las 4 esquinas
const cornerGlows = [];
const glowGeo = new THREE.SphereGeometry(0.11, 14, 12);
for (let c = 0; c < 4; c++) {
  const m = new THREE.Mesh(glowGeo, new THREE.MeshBasicMaterial({ color: 0xFFC83D, transparent: true, opacity: 0.0, depthWrite: false }));
  wallGroup.add(m);
  cornerGlows.push(m);
}

// Microgrietas ramificadas en esquina superior derecha (Escena 6)
const microCrackGroup = new THREE.Group();
winGroup.add(microCrackGroup);
const crackBranches = [
  [[0.74, 0.75, 0.14], [0.92, 0.94, 0.14], [1.14, 1.02, 0.14], [1.34, 1.18, 0.14]],
  [[0.92, 0.94, 0.14], [0.98, 1.15, 0.14], [1.08, 1.32, 0.14]],
  [[1.14, 1.02, 0.14], [1.30, 0.96, 0.14], [1.48, 1.04, 0.14]],
  [[0.74, 0.75, 0.14], [0.82, 0.56, 0.14], [0.96, 0.42, 0.14]],
];
const microMeshes = crackBranches.map((pts, idx) => {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  const geo = new THREE.TubeGeometry(curve, 20, idx === 0 ? 0.022 : 0.015, 6, false);
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xFF6B5E, transparent: true, opacity: 0.95 }));
  microCrackGroup.add(mesh);
  return mesh;
});

function updateFlow(sq, t, flowOp) {
  wallGroup.visible = flowOp > 0.02;
  if (!wallGroup.visible) return;
  wallMat.opacity = flowOp * 0.9;

  const hw = lerp(0.68, 0.78, sq) + 0.16;
  const hh = lerp(0.96, 0.79, sq) + 0.16;
  const [ar, ag, ab] = hex("#7FB8FF");
  const [yr, yg, yb] = hex("#FFC83D");

  for (let l = 0; l < 8; l++) {
    const side = l < 4 ? 1 : -1;
    const band = (l % 4) + 1;
    const baseOffset = band * 0.125;
    const pos = flowLines[l].geometry.attributes.position.array;
    const col = flowLines[l].geometry.attributes.color.array;
    flowLines[l].material.opacity = flowOp * 0.95;

    for (let i = 0; i < FLOW_PTS; i++) {
      const u = i / (FLOW_PTS - 1);
      const x = lerp(-1.85, 1.85, u);
      // Desvío alrededor de la ventana
      const ax = Math.abs(x);
      let y = side * (hh * 0.35 + baseOffset);
      if (ax < hw + 0.55) {
        const k = clamp01(1 - (ax / (hw + 0.55)) ** 2);
        const targetY = side * (hh + baseOffset * lerp(0.85, 0.42, sq));
        y = lerp(y, targetY, smooth3d(k));
      }
      // Pequeña onda viajera en flujo
      const pulse = 0.02 * Math.sin(u * 14 - t * 5.0 + l);
      pos[i * 3] = x;
      pos[i * 3 + 1] = y + pulse;
      pos[i * 3 + 2] = 0.08;

      // Concentración amarilla cerca de los vértices cuando sq es alto
      const distCorner = Math.hypot(ax - hw, Math.abs(y) - hh);
      const stress = sq * clamp01(1 - distCorner / 0.65);
      col[i * 3] = lerp(ar, yr, stress) / 255;
      col[i * 3 + 1] = lerp(ag, yg, stress) / 255;
      col[i * 3 + 2] = lerp(ab, yb, stress) / 255;
    }
    flowLines[l].geometry.attributes.position.needsUpdate = true;
    flowLines[l].geometry.attributes.color.needsUpdate = true;
  }

  const cornerOp = flowOp * sq * (0.55 + 0.25 * Math.sin(t * 6.0));
  const corners = [[-hw, hh], [hw, hh], [-hw, -hh], [hw, -hh]];
  for (let c = 0; c < 4; c++) {
    cornerGlows[c].position.set(corners[c][0], corners[c][1], 0.11);
    cornerGlows[c].material.opacity = cornerOp;
    cornerGlows[c].scale.setScalar(0.85 + 0.25 * Math.sin(t * 6.0 + c));
  }
}

// =====================================================================
// 4. KEYFRAMES DE CÁMARA (bucle exacto en t=0 y t=K.end)
// =====================================================================
const CAM_KEYS = [
  [0.0,          [0.0, -0.10, 11.4],   [0.0, -0.10, 0.0]],     // Fotograma 0: frontal exacto
  [2.8,          [1.4, 0.15, 11.1],    [0.0, -0.10, 0.0]],     // Órbita suave derecha
  [K.l1,         [-0.9, -0.10, 11.2],  [0.0, -0.10, 0.0]],     // Escena 1: 1952 morphing cuadrada
  [K.cuadradas,  [0.4, 0.15, 10.9],    [0.0, -0.10, 0.0]],
  [K.l2,         [1.6, 0.40, 14.2],    [0.0, 0.05, 0.0]],      // Escena 2: 1954 retroceso fuselaje 3 ventanas
  [K.l3,         [-1.0, 0.35, 14.8],   [0.0, 0.25, 0.0]],      // Escena 3: Presión de cabina (espacio arriba)
  [K.l4,         [0.0, 0.12, 10.9],    [0.0, 0.12, 0.0]],       // Escena 4: Zoom tensión esquinas (centrada abajo)
  [K.l5 - 0.1,   [0.3, 0.18, 10.7],    [0.0, 0.12, 0.0]],
  [K.l5 + 0.8,   [0.95, 0.85, 7.2],    [0.65, 0.55, 0.0]],     // Escena 5: Primer plano esquina sup. derecha
  [K.l6,         [0.0, 0.12, 11.1],    [0.0, 0.12, 0.0]],       // Escena 6: Redondeo a óvalo, flujo uniforme
  [K.l7,         [6.2, 0.35, 8.6],     [0.0, -0.10, 0.0]],     // Escena 7: Giro 45° + exploded view 3 capas
  [K.l7 + 4.5,   [6.6, -0.10, 8.8],    [0.0, -0.10, 0.0]],
  [K.l8 + 1.2,   [1.2, 0.05, 11.2],    [0.0, -0.10, 0.0]],     // Escena 8: Reensamblaje y regreso
  [K.end - 0.5,  [0.0, -0.10, 11.4],   [0.0, -0.10, 0.0]],     // Pose final idéntica a Fotograma 0
  [K.end,        [0.0, -0.10, 11.4],   [0.0, -0.10, 0.0]],
];

// =====================================================================
// 5. BUCLE DE RENDERIZADO (función pura de t)
// =====================================================================
function dibujarFondo(t) {
  fondo3d(t, { halo: { x: 540, y: 960, r: 520, alpha: 0.22 } });
}

function dibujar(t) {
  // Cámara viva
  const [cp, cl] = camAt(CAM_KEYS, t);
  cam.position.set(cp[0], cp[1], cp[2]);
  cam.lookAt(cl[0], cl[1], cl[2]);

  // Factor de cuadratura sq: 0 (óvalo) <-> 1 (cuadrada)
  const sq =
    t < K.l1 ? 0 :
    t < K.l6 ? paso(t, K.l1, 1.4, eio) :
    t < K.l7 ? 1 - paso(t, K.l6, 1.4, eio) : 0;

  // Factor exploded view (Escena 7 -> Escena 8)
  const explode =
    t < K.l7 ? 0 :
    t < K.l8 ? paso(t, K.l7, 1.3, eio) :
    1 - paso(t, K.l8, 1.4, eio);

  // Visibilidad de fuselaje (Escenas 2 y 3)
  const fuseVis = win(t, K.l2 - 0.15, K.l4 + 0.1, 0.35);
  const winVis = 1 - fuseVis;

  winGroup.visible = winVis > 0.02;
  fuselageGroup.visible = fuseVis > 0.02;

  // Nubes periódicas dentro del óvalo en bucle perfecto (visibles en Escena 0 y Escena 8)
  const skyOp = t < K.l1 ? 1 - paso(t, K.l1 - 0.4, 0.4) : t > K.l8 ? paso(t, K.l8, 0.8) : 0;
  cloudsGroup.visible = skyOp > 0.02;
  for (const cg of clouds) {
    const ph = ((t / CFG.total + cg.userData.x0) % 1);
    cg.position.x = lerp(0.45, -0.45, ph);
    cg.position.y = cg.userData.y + 0.04 * Math.sin(ph * Math.PI * 2);
    cg.scale.setScalar(Math.max(0.01, 0.65 * Math.sin(ph * Math.PI) * skyOp));
  }

  // Actualizar ventanilla paramétrica
  const dims = updateWindowGeo(sq, explode, skyOp);

  // Color de contorno luminoso
  const rimStress = win(t, K.l4, K.l6, 0.3);
  rimMat.color.set(mezcla("#7FB8FF", "#FFC83D", rimStress));
  rimMat.opacity = 0.75 + 0.2 * Math.sin((t / CFG.total) * Math.PI * 4);

  // Fuselaje (Escena 2: grieta 1954; Escena 3: inflado + flechas)
  if (fuselageGroup.visible) {
    const pressOn = win(t, K.l3, K.l4, 0.3);
    const breath = pressOn * (0.075 * (0.5 - 0.5 * Math.cos((t - K.l3) * 2.8)));
    fuselageGroup.scale.set(1, 1 + breath, 1 + breath);
    fuselageGroup.rotation.y = 0.18 * Math.sin((t - K.l2) * 0.45);
    fuselageGroup.position.y = -0.45;

    const crackOn = win(t, K.l2 + 0.8, K.l3 + 0.2, 0.4);
    fuseCrackMesh.visible = crackOn > 0.02;
    fuseCrackMesh.material.opacity = crackOn * (0.75 + 0.25 * Math.sin(t * 8));

    arrowsGroup.visible = pressOn > 0.02;
    for (let i = 0; i < pressArrows.length; i++) {
      const pulse = 0.75 + 0.35 * (0.5 - 0.5 * Math.cos((t - K.l3) * 2.8));
      pressArrows[i].scale.setScalar(pressOn * pulse);
    }
  }

  // Flujo de tensión (Escenas 4, 5, 6)
  const flowOp = win(t, K.l4, K.l7, 0.35);
  updateFlow(sq, t, flowOp);

  // Microgrietas en esquina superior derecha (Escena 5)
  const microOp = win(t, K.l5, K.l6 + 0.2, 0.3);
  microCrackGroup.visible = microOp > 0.02;
  if (microCrackGroup.visible) {
    const grow = paso(t, K.l5 + 0.2, 3.2, eo);
    microMeshes.forEach((m, idx) => {
      const s = clamp01((grow - idx * 0.15) / 0.55);
      m.visible = s > 0.01;
      m.scale.setScalar(s);
      m.material.opacity = microOp;
    });
  }

  // Agujero de purga + partículas de aire (Escena 7)
  const bleedOn = win(t, K.l7 + 0.3, K.l8 + 0.1, 0.35);
  bleedHalo.material.opacity = bleedOn * (0.45 + 0.35 * Math.sin(t * 7));
  bleedHalo.scale.setScalar(1 + 0.35 * Math.sin(t * 7));
  for (const ap of airParticles) {
    ap.visible = bleedOn > 0.05;
    if (ap.visible) {
      const u = (t * 0.85 + ap.userData.phase) % 1;
      ap.position.set(
        ap.userData.spreadX * u,
        ap.userData.spreadY * u,
        ap.userData.dir * lerp(-0.35, 0.35, u)
      );
      ap.scale.setScalar(bleedOn * Math.sin(u * Math.PI));
    }
  }

  // ---- RÓTULOS (.big / .tag)
  // En t = 0 y t = K.end no hay rótulos visibles -> Fotograma 0 == Fotograma final (bucle exacto)
  rotulo("t-cero",   t, 0.35,       K.l1 - 0.15);
  rotulo("t-1952",   t, K.l1,       K.l2 - 0.15);
  rotulo("t-1954",   t, K.l2,       K.l3 - 0.15);
  rotulo("t-pres",   t, K.l3,       K.l4 - 0.15);
  rotulo("t-tens",   t, K.l4,       K.l5 - 0.15);
  rotulo("t-fatiga", t, K.l5,       K.l6 - 0.15);
  rotulo("t-flujo",  t, K.l6,       K.l7 - 0.15);
  rotulo("t-capas",  t, K.l7,       K.l8 - 0.15);
  rotulo("t-cierre", t, K.l8 + 0.25, K.end - 0.45);

  // Etiqueta pin3d señalando el agujero de purga en Escena 7 (justo debajo del marco)
  const purgaOp = win(t, K.agujerito - 0.2, K.l8 - 0.2, 0.25);
  const wp = new THREE.Vector3(0, -dims.hh + 0.16, 0.05);
  bleedGroup.getWorldPosition(wp);
  pin3d("t-purga", wp.x, wp.y - 0.72, wp.z, purgaOp);
}
