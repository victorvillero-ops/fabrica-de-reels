// Reel 25: El golpe del camarón mantis (undatoenunminuto, acento turquesa, 3D).
// Todo es función pura de t (segundos). Bucle exacto: cuadro(0) === cuadro(CFG.total).
const PI = Math.PI, TAU = PI * 2;
const COL_TURQ = 0x3FD6B8, COL_TURQ_O = 0x1E8C7A;
const COL_CREMA = 0xFFF3D6, COL_CREMA_O = 0xD9C391;
const COL_AM = 0xFFC83D, COL_CORAL = 0xFF6B5E;
const COL_TINTA2 = 0x1E2550, COL_BLANCO = 0xFFFFFF;

// ---------------------------------------------------------------- 1. Roca coralina base + sombra
const worldGroup = new THREE.Group();
scene.add(worldGroup);

const rockGroup = new THREE.Group();
rockGroup.position.set(0, -1.25, 0);
worldGroup.add(rockGroup);

const rockMat = mat(COL_TINTA2, { roughness: 0.85, metalness: 0.05 });
const rockRimMat = mat(COL_CREMA_O, { roughness: 0.78, metalness: 0.04 });
const rockBase = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.25, 0.65, 10), rockMat);
rockBase.scale.set(1.08, 1, 0.86);
rockGroup.add(rockBase);

const rockTop = new THREE.Mesh(new THREE.DodecahedronGeometry(0.92, 0), rockMat);
rockTop.position.set(-0.55, 0.22, -0.25);
rockTop.scale.set(1.3, 0.42, 0.95);
rockGroup.add(rockTop);

const coralBranch1 = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.85, 7), rockRimMat);
coralBranch1.position.set(-1.35, 0.45, -0.55);
coralBranch1.rotation.z = 0.28;
const coralBranch2 = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.62, 7), mat(COL_TURQ_O, { roughness: 0.6 }));
coralBranch2.position.set(1.28, 0.35, -0.45);
coralBranch2.rotation.z = -0.32;
rockGroup.add(coralBranch1, coralBranch2);

const mainShadow = shadowDisc(2.55, 0.52);
mainShadow.position.set(0, -0.34, 0.05);
rockGroup.add(mainShadow);

// ---------------------------------------------------------------- 2. Camarón mantis pavo real 3D procedural
const mantisGroup = new THREE.Group();
mantisGroup.position.set(0, -0.35, 0);
worldGroup.add(mantisGroup);

const shellTurqMat = mat(COL_TURQ, { roughness: 0.32, metalness: 0.14 });
const shellDarkMat = mat(COL_TURQ_O, { roughness: 0.42, metalness: 0.12 });
const stripeAmMat = mat(COL_AM, { roughness: 0.35, metalness: 0.1 });
const creamMat = mat(COL_CREMA, { roughness: 0.38, metalness: 0.08 });
const clubMat = mat(COL_CREMA, { roughness: 0.24, metalness: 0.18, emissive: 0x000000 });
const clubTipMat = mat(COL_CORAL, { roughness: 0.28, metalness: 0.16, emissive: 0x000000 });
const eyeMat = mat(COL_CREMA, { roughness: 0.22, metalness: 0.1 });
const pupilMat = mat(0x10142B, { roughness: 0.15, metalness: 0.25 });

// Cuerpo segmentado (6 segmentos dorsales curvos)
const bodyGroup = new THREE.Group();
mantisGroup.add(bodyGroup);
const segSpecs = [
  { z:  0.55, y: 0.42, r: 0.46, rx:  0.12 },
  { z:  0.08, y: 0.46, r: 0.49, rx:  0.04 },
  { z: -0.42, y: 0.43, r: 0.47, rx: -0.06 },
  { z: -0.92, y: 0.35, r: 0.43, rx: -0.14 },
  { z: -1.38, y: 0.24, r: 0.37, rx: -0.22 },
  { z: -1.78, y: 0.14, r: 0.30, rx: -0.28 },
];
segSpecs.forEach((s, idx) => {
  const seg = new THREE.Group();
  seg.position.set(0, s.y, s.z);
  seg.rotation.x = s.rx;
  const plate = new THREE.Mesh(
    new THREE.CylinderGeometry(s.r * 0.94, s.r, 0.56, 14),
    idx % 2 === 0 ? shellTurqMat : shellDarkMat
  );
  plate.rotation.x = PI / 2;
  plate.scale.set(1.12, 1, 0.82);
  seg.add(plate);

  const band = new THREE.Mesh(
    new THREE.TorusGeometry(s.r * 0.95, 0.045, 8, 18, PI * 1.15),
    idx % 2 === 0 ? stripeAmMat : creamMat
  );
  band.rotation.z = -PI * 0.075;
  band.position.z = 0.14;
  band.scale.set(1.06, 0.85, 1);
  seg.add(band);
  bodyGroup.add(seg);
});

// Cola en abanico (telson + urópodos)
const tailGroup = new THREE.Group();
tailGroup.position.set(0, 0.05, -2.12);
tailGroup.rotation.x = -0.35;
for (let i = -1; i <= 1; i++) {
  const fan = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.56), i === 0 ? shellTurqMat : stripeAmMat);
  fan.position.set(i * 0.28, 0, -0.18);
  fan.rotation.y = -i * 0.36;
  tailGroup.add(fan);
}
bodyGroup.add(tailGroup);

// Patas caminadoras laterales
for (let side = -1; side <= 1; side += 2) {
  for (let k = 0; k < 3; k++) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.025, 0.65, 8), creamMat);
    leg.position.set(side * 0.52, 0.02, 0.25 - k * 0.52);
    leg.rotation.z = side * 0.68;
    bodyGroup.add(leg);
  }
}

// Cabeza, ojos pedunculados y antenas
const headGroup = new THREE.Group();
headGroup.position.set(0, 0.44, 0.92);
mantisGroup.add(headGroup);

const headCap = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), shellTurqMat);
headCap.scale.set(1.05, 0.78, 1.15);
headGroup.add(headCap);

for (let side = -1; side <= 1; side += 2) {
  const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.32, 8), creamMat);
  stalk.position.set(side * 0.20, 0.32, 0.24);
  stalk.rotation.z = -side * 0.25;
  stalk.rotation.x = 0.22;
  headGroup.add(stalk);

  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), eyeMat);
  eye.position.set(side * 0.25, 0.48, 0.31);
  eye.scale.set(1.12, 0.92, 1.0);
  headGroup.add(eye);

  const band = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.045, 0.26), pupilMat);
  band.position.copy(eye.position);
  band.position.z += 0.03;
  headGroup.add(band);

  const ant = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.85, 6), stripeAmMat);
  ant.position.set(side * 0.34, 0.08, 0.68);
  ant.rotation.x = PI * 0.46;
  ant.rotation.y = side * 0.38;
  headGroup.add(ant);
}

// Mazas raptoriales articuladas (izquierda en guardia, derecha articulada para el golpe)
function buildClub(side) {
  const pivot = new THREE.Group();
  pivot.position.set(side * 0.48, 0.22, 0.86);

  const merus = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.62), shellDarkMat);
  merus.position.set(0, -0.05, 0.28);
  pivot.add(merus);

  const joint = new THREE.Group();
  joint.position.set(0, -0.08, 0.56);
  pivot.add(joint);

  const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 0.52, 10), shellTurqMat);
  forearm.rotation.x = PI / 2;
  forearm.position.set(0, -0.08, -0.14);
  joint.add(forearm);

  const dactyl = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), clubMat);
  dactyl.scale.set(0.88, 0.95, 1.28);
  dactyl.position.set(0, -0.14, 0.16);
  joint.add(dactyl);

  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), clubTipMat);
  tip.position.set(0, -0.14, 0.32);
  joint.add(tip);

  return { pivot, joint, tip };
}
const clubL = buildClub(-1);
const clubR = buildClub(1);
mantisGroup.add(clubL.pivot, clubR.pivot);

// ---------------------------------------------------------------- 3. Silueta de mano humana (Escena 0)
const handGroup = new THREE.Group();
handGroup.position.set(0, -0.1, -1.7);
worldGroup.add(handGroup);
const handMat = new THREE.MeshBasicMaterial({
  color: COL_TURQ, transparent: true, opacity: 0, depthWrite: false, wireframe: true
});
const palm = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.55, 0.28), handMat);
handGroup.add(palm);
for (let f = 0; f < 4; f++) {
  const fh = 1.15 - Math.abs(f - 1.3) * 0.22;
  const finger = new THREE.Mesh(new THREE.BoxGeometry(0.30, fh, 0.24), handMat);
  finger.position.set(-0.58 + f * 0.39, 0.78 + fh / 2, 0);
  handGroup.add(finger);
}
const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.95, 0.24), handMat);
thumb.position.set(0.98, 0.12, 0);
thumb.rotation.z = -0.58;
handGroup.add(thumb);

// ---------------------------------------------------------------- 4. Líneas de corriente y anillos de aceleración (Escenas 1 y 2)
const streamGroup = new THREE.Group();
worldGroup.add(streamGroup);
const streamMat = new THREE.MeshBasicMaterial({ color: COL_TURQ, transparent: true, opacity: 0.72 });
const streamLines = [];
{
  const rand = seeded(2501);
  for (let i = 0; i < 10; i++) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.1 + rand() * 0.9, 6), streamMat);
    m.rotation.x = PI / 2;
    streamLines.push({
      mesh: m,
      x: (rand() - 0.5) * 3.4,
      y: -0.2 + rand() * 1.4,
      phase: rand(),
      speed: 0.9 + rand() * 0.7,
    });
    streamGroup.add(m);
  }
}

const accelGroup = new THREE.Group();
worldGroup.add(accelGroup);
const accelRings = [];
for (let i = 0; i < 5; i++) {
  const m = new THREE.Mesh(
    new THREE.TorusGeometry(0.36 + i * 0.14, 0.028, 8, 32),
    new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? COL_AM : COL_TURQ, transparent: true, opacity: 0 })
  );
  accelRings.push(m);
  accelGroup.add(m);
}

// ---------------------------------------------------------------- 5. Corte mecánico: paraboloide hiperbólico + pestillo (Escena 3)
const mechGroup = new THREE.Group();
mechGroup.position.set(0.56, 0.05, 1.35);
worldGroup.add(mechGroup);

// Malla paramétrica z = 0.38 * (x^2 - y^2) (silla de montar)
const saddleGeo = new THREE.PlaneGeometry(1.5, 1.5, 18, 18);
const sPos = saddleGeo.attributes.position;
const sBaseZ = [];
for (let i = 0; i < sPos.count; i++) {
  const x = sPos.getX(i), y = sPos.getY(i);
  const z = 0.42 * (x * x - y * y);
  sBaseZ.push(z);
  sPos.setZ(i, z);
}
saddleGeo.computeVertexNormals();
const saddleMat = new THREE.MeshBasicMaterial({ color: COL_TURQ, wireframe: true, transparent: true, opacity: 0.92 });
const saddleMesh = new THREE.Mesh(saddleGeo, saddleMat);
saddleMesh.rotation.x = -0.35;
mechGroup.add(saddleMesh);

const latchGroup = new THREE.Group();
latchGroup.position.set(-0.55, 0.52, 0.28);
const latchArm = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.14, 0.18), mat(COL_AM, { emissive: 0x553A00 }));
latchArm.position.x = 0.26;
latchGroup.add(latchArm);
const latchPin = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.24, 12), creamMat);
latchPin.rotation.x = PI / 2;
latchGroup.add(latchPin);
mechGroup.add(latchGroup);

// ---------------------------------------------------------------- 6. Caparazón objetivo, cavitación, implosión, núcleo y ondas (Escenas 4-7)
const targetGroup = new THREE.Group();
targetGroup.position.set(0.85, -0.10, 2.25);
worldGroup.add(targetGroup);

const targetShell = new THREE.Mesh(
  new THREE.SphereGeometry(0.42, 18, 14),
  mat(COL_CREMA_O, { roughness: 0.45, metalness: 0.08 })
);
targetShell.scale.set(1.05, 0.85, 0.92);
const targetSpiral = new THREE.Mesh(
  new THREE.TorusGeometry(0.24, 0.07, 10, 24),
  mat(COL_CREMA, { roughness: 0.35 })
);
targetSpiral.position.set(0.14, 0.08, 0.22);
targetGroup.add(targetShell, targetSpiral);

// Fragmentos del caparazón al partirse (Escena 7)
const fragGroup = new THREE.Group();
fragGroup.position.copy(targetGroup.position);
worldGroup.add(fragGroup);
const FRAG_COUNT = 12;
const frags = [];
{
  const rand = seeded(2507);
  for (let i = 0; i < FRAG_COUNT; i++) {
    const m = new THREE.Mesh(
      new THREE.TetrahedronGeometry(0.18 + rand() * 0.10, 0),
      i % 2 === 0 ? creamMat : rockRimMat
    );
    const ang = (i / FRAG_COUNT) * TAU;
    frags.push({
      mesh: m,
      vx: Math.cos(ang) * (1.2 + rand() * 0.8),
      vy: 0.4 + rand() * 1.1,
      vz: Math.sin(ang) * (0.9 + rand() * 0.7),
      rx: (rand() - 0.5) * 6,
      ry: (rand() - 0.5) * 6,
    });
    fragGroup.add(m);
  }
}

// Burbuja de cavitación + microburbujas + núcleo térmico + ondas de choque
const cavPos = new THREE.Vector3(0.55, -0.05, 1.72);
const cavBubbleMat = new THREE.MeshStandardMaterial({
  color: COL_TURQ, emissive: COL_TURQ_O, emissiveIntensity: 0.45,
  roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.72
});
const cavBubble = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 18), cavBubbleMat);
cavBubble.position.copy(cavPos);
worldGroup.add(cavBubble);

const MICRO_COUNT = 28;
const microMat = new THREE.MeshBasicMaterial({ color: COL_CREMA, transparent: true, opacity: 0.85 });
const microMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 8, 8), microMat, MICRO_COUNT);
const microData = [];
{
  const rand = seeded(2504);
  for (let i = 0; i < MICRO_COUNT; i++) {
    const a = rand() * TAU, b = (rand() - 0.5) * PI;
    microData.push({ a, b, r: 0.45 + rand() * 0.55, sp: 1.5 + rand() * 2.2, sc: 0.5 + rand() * 0.9 });
  }
}
worldGroup.add(microMesh);

const coreMat = new THREE.MeshBasicMaterial({ color: COL_BLANCO, transparent: true, opacity: 0 });
const coreMesh = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), coreMat);
coreMesh.position.copy(cavPos);
const coreHaloMat = new THREE.MeshBasicMaterial({ color: COL_AM, transparent: true, opacity: 0 });
const coreHalo = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), coreHaloMat);
coreHalo.position.copy(cavPos);
worldGroup.add(coreMesh, coreHalo);

const shockRing1Mat = new THREE.MeshBasicMaterial({ color: COL_TURQ, transparent: true, opacity: 0, side: THREE.DoubleSide });
const shockRing1 = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.58, 36), shockRing1Mat);
shockRing1.position.copy(cavPos);
const shockRing2Mat = new THREE.MeshBasicMaterial({ color: COL_AM, transparent: true, opacity: 0, side: THREE.DoubleSide });
const shockRing2 = new THREE.Mesh(new THREE.RingGeometry(0.48, 0.64, 36), shockRing2Mat);
shockRing2.position.copy(cavPos);
worldGroup.add(shockRing1, shockRing2);

// ---------------------------------------------------------------- 7. Cristal de acuario + grietas radiales (Escena 7)
const glassGroup = new THREE.Group();
glassGroup.position.set(0.55, 0.05, 2.35);
worldGroup.add(glassGroup);

const glassPane = new THREE.Mesh(
  new THREE.BoxGeometry(2.3, 1.85, 0.08),
  new THREE.MeshStandardMaterial({ color: COL_TURQ, roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.34 })
);
const glassFrame = new THREE.Mesh(
  new THREE.BoxGeometry(2.36, 1.91, 0.09),
  new THREE.MeshBasicMaterial({ color: COL_CREMA, wireframe: true, transparent: true, opacity: 0.45 })
);
glassGroup.add(glassPane, glassFrame);

const crackMat = new THREE.MeshBasicMaterial({ color: COL_BLANCO, transparent: true, opacity: 0.95 });
const crackGroup = new THREE.Group();
crackGroup.position.z = 0.05;
for (let i = 0; i < 12; i++) {
  const ang = (i / 12) * TAU + (i % 2) * 0.12;
  const len = 0.55 + (i % 3) * 0.28;
  const ray = new THREE.Mesh(new THREE.BoxGeometry(len, 0.025, 0.02), crackMat);
  ray.position.set(Math.cos(ang) * len * 0.5, Math.sin(ang) * len * 0.5, 0);
  ray.rotation.z = ang;
  crackGroup.add(ray);
}
glassGroup.add(crackGroup);

// ---------------------------------------------------------------- 8. Partículas marinas periódicas (bucle exacto)
const BIO_COUNT = 36;
const bioMat = new THREE.MeshBasicMaterial({ color: COL_TURQ, transparent: true, opacity: 0.42 });
const bioMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.032, 6, 6), bioMat, BIO_COUNT);
const bioData = [];
{
  const rand = seeded(2599);
  for (let i = 0; i < BIO_COUNT; i++) {
    bioData.push({
      x: (rand() - 0.5) * 6.5,
      y: -1.4 + rand() * 3.0,
      z: (rand() - 0.5) * 4.5,
      ph: rand() * TAU,
      cyc: 1 + Math.floor(rand() * 3),
      sc: 0.6 + rand() * 0.9,
    });
  }
}
worldGroup.add(bioMesh);

// ---------------------------------------------------------------- 9. Cámara (pose 0 === pose final)
const CAM_POSE_0 = [0, 2.15, 11.4], LOOK_0 = [0, 0.35, 0];
const CAM_KEYS = [
  [0.0,            CAM_POSE_0,           LOOK_0],
  [0.25,           CAM_POSE_0,           LOOK_0],
  [K.l1 - 0.15,    [0.2, 2.05, 11.1],    [0, 0.35, 0]],         // Escena 0: frente + mano
  [K.l1 + 1.0,     [5.6, 2.35, 10.2],    [0, 0.30, -0.2]],      // Escena 1: órbita 35° a perfil
  [K.l2 - 0.15,    [5.3, 2.25, 9.9],     [0, 0.30, -0.2]],
  [K.l2 + 0.85,    [3.35, 1.45, 7.8],    [0.25, 0.22, 0.75]],   // Escena 2: primer plano maza
  [K.l3 - 0.15,    [3.15, 1.40, 7.6],    [0.25, 0.22, 0.80]],
  [K.l3 + 0.9,     [2.85, 1.65, 7.8],    [0.25, 0.18, 0.75]],   // Escena 3: corte técnico resorte
  [K.l4 - 0.15,    [2.75, 1.60, 7.6],    [0.25, 0.18, 0.75]],
  [K.l4 + 0.85,    [3.95, 1.55, 8.9],    [0.30, 0.15, 1.05]],   // Escena 4: burbuja cavitación
  [K.l5 - 0.15,    [3.95, 1.55, 8.9],    [0.30, 0.15, 1.05]],
  [K.l5 + 0.8,     [4.15, 1.65, 9.2],    [0.35, 0.15, 1.10]],   // Escena 5: implosión + 2ª onda
  [K.l6 + 0.9,     [2.65, 1.15, 6.8],    [0.55, 0.05, 1.55]],   // Escena 6: zoom núcleo térmico
  [K.l7 + 0.65,    [4.25, 1.65, 9.4],    [0.35, 0.15, 1.20]],   // Escena 7: caparazón + cristal
  [K.l8 + 1.4,     CAM_POSE_0,           LOOK_0],               // Escena 8: regreso exacto al bucle
  [CFG.total,      CAM_POSE_0,           LOOK_0],
];

const _dummy = new THREE.Object3D();

// ---------------------------------------------------------------- Función principal de dibujo (pura de t)
function dibujar(t) {
  fondo3d(t, { halo: { x: 540, y: 920, r: 440, alpha: 0.22 } });

  const [cp, cl] = camAt(CAM_KEYS, t);
  cam.position.set(cp[0], cp[1], cp[2]);
  cam.lookAt(cl[0], cl[1], cl[2]);

  // Respiración periódica exacta (0 en t=0 y t=CFG.total)
  const breath = Math.sin((t / CFG.total) * TAU * 4);
  mantisGroup.position.y = -0.35 + breath * 0.04;
  headGroup.rotation.y = Math.sin((t / CFG.total) * TAU * 2) * 0.08;

  // Partículas marinas en bucle exacto
  for (let i = 0; i < BIO_COUNT; i++) {
    const b = bioData[i];
    const ang = (t / CFG.total) * TAU * b.cyc + b.ph;
    _dummy.position.set(
      b.x + Math.sin(ang) * 0.28,
      b.y + Math.cos(ang) * 0.22,
      b.z + Math.sin(ang * 0.5) * 0.18
    );
    _dummy.scale.setScalar(b.sc);
    _dummy.updateMatrix();
    bioMesh.setMatrixAt(i, _dummy.matrix);
  }
  bioMesh.instanceMatrix.needsUpdate = true;

  // Modo rayos X en escena 3 (resorte)
  const wMech = win(t, K.l3 + 0.2, K.l4 - 0.15, 0.35);
  shellTurqMat.wireframe = wMech > 0.35;
  shellDarkMat.wireframe = wMech > 0.35;
  rockGroup.visible = wMech < 0.75;

  // Animación de la maza derecha (carga y golpes sincronizados con cues.json)
  let armCharge = 0;
  let clubGlow = 0;
  if (t < K.l1) {
    // Escena 0: carga hacia atrás y primer golpe en t=2.00
    const ch = win(t, 0.25, 1.95, 0.35);
    const hit = pulso(t, 1.95, 0.32);
    armCharge = ch * 0.55 - hit * 1.15;
    clubGlow = ch * 0.65 + hit * 0.9;
  } else if (t < K.l2) {
    // Escena 1: disparo rápido en t=8.9
    const hit1 = pulso(t, K.v80 - 0.1, 0.35);
    armCharge = -hit1 * 1.1;
    clubGlow = hit1 * 0.85;
  } else if (t < K.l3) {
    // Escena 2: cámara lenta bullet-time
    const uSlow = clamp01((t - K.l2) / (K.l3 - K.l2 - 0.3));
    armCharge = lerp(0.45, -0.95, eio(uSlow));
    clubGlow = 0.75 * Math.sin(uSlow * PI);
  } else if (t < K.l4) {
    // Escena 3: carga del resorte y disparo al soltar pestillo (19.95)
    const uLoad = clamp01((t - K.l3) / Math.max(0.2, K.pestillo - K.l3));
    const hitLatch = eo((t - K.pestillo) / 0.22);
    armCharge = lerp(0.15, 0.65, uLoad) - hitLatch * 1.35;
    clubGlow = 0.4 + hitLatch * 0.6;
  } else if (t < K.l7 + 1.5) {
    // Escenas 4-7: maza extendida frente al objetivo / cristal
    const hit2 = pulso(t, K.caparazones - 0.2, 0.35) + pulso(t, K.cristales - 0.2, 0.35);
    armCharge = -0.35 - hit2 * 0.75;
    clubGlow = 0.25 + hit2 * 0.7;
  } else {
    // Escena 8: regreso suave a pose 0
    const back = eio((t - (K.l7 + 1.5)) / 1.4);
    armCharge = lerp(-0.35, 0, back);
    clubGlow = lerp(0.25, 0, back);
  }
  clubR.pivot.rotation.x = -armCharge * 0.55;
  clubR.joint.rotation.x = armCharge * 1.15;
  clubL.pivot.rotation.x = breath * 0.04;
  clubMat.emissive.setHex(COL_TURQ);
  clubMat.emissiveIntensity = clubGlow * 0.55;
  clubTipMat.emissive.setHex(COL_AM);
  clubTipMat.emissiveIntensity = clubGlow * 0.45;

  // Escena 0: silueta mano humana
  const wHand = win(t, 0.35, K.l1 - 0.35, 0.4);
  handGroup.visible = wHand > 0.01;
  handMat.opacity = 0.28 * wHand;

  // Escena 1: líneas de corriente
  const wStream = win(t, K.l1 + 0.3, K.l2 - 0.2, 0.3);
  streamGroup.visible = wStream > 0.01;
  if (streamGroup.visible) {
    streamMat.opacity = 0.68 * wStream;
    for (let i = 0; i < streamLines.length; i++) {
      const s = streamLines[i];
      const u = (s.phase + t * s.speed) % 1;
      s.mesh.position.set(s.x, s.y, lerp(3.0, -3.2, u));
    }
  }

  // Escena 2: anillos de aceleración
  const wAccel = win(t, K.l2 + 0.15, K.l3 - 0.2, 0.3);
  accelGroup.visible = wAccel > 0.01;
  if (accelGroup.visible) {
    const uA = clamp01((t - K.l2) / (K.l3 - K.l2));
    for (let i = 0; i < accelRings.length; i++) {
      const r = accelRings[i];
      const ru = clamp01((uA * 1.4) - i * 0.14);
      r.position.set(0.55, 0.02, 0.8 + i * 0.26);
      r.scale.setScalar(0.5 + ru * 0.85);
      r.material.opacity = wAccel * Math.sin(ru * PI) * 0.88;
    }
  }

  // Escena 3: paraboloide hiperbólico + pestillo
  mechGroup.visible = wMech > 0.01;
  if (mechGroup.visible) {
    const uLoad = clamp01((t - K.l3) / Math.max(0.2, K.pestillo - K.l3));
    const uRel = eo((t - K.pestillo) / 0.22);
    const comp = 1.0 - 0.42 * uLoad + 0.48 * uRel;
    for (let i = 0; i < sPos.count; i++) {
      sPos.setZ(i, sBaseZ[i] * comp);
    }
    sPos.needsUpdate = true;
    saddleMat.opacity = 0.92 * wMech;
    latchGroup.rotation.z = lerp(0.0, 0.95, uRel);
  }

  // Escenas 4-7: caparazón objetivo + fragmentos al partirse
  const wTarget = win(t, K.l4 + 0.1, K.rompe - 0.1, 0.3);
  const wBreak = t >= K.caparazones - 0.2 && t < K.l8 + 0.4;
  targetGroup.visible = wTarget > 0.01 && t < K.caparazones - 0.1;
  targetGroup.scale.setScalar(Math.max(0.001, wTarget));

  fragGroup.visible = wBreak && t < K.l8 + 0.3;
  if (fragGroup.visible) {
    const uF = clamp01((t - (K.caparazones - 0.2)) / 1.4);
    const fadeF = 1 - eo((t - (K.l8 - 0.2)) / 0.45);
    for (let i = 0; i < FRAG_COUNT; i++) {
      const f = frags[i];
      f.mesh.position.set(f.vx * uF, f.vy * uF - 0.9 * uF * uF, f.vz * uF);
      f.mesh.rotation.set(f.rx * uF, f.ry * uF, 0);
      f.mesh.scale.setScalar(Math.max(0.001, fadeF));
    }
  }

  // Escenas 4-6: burbuja de cavitación + microburbujas + implosión
  const wCav = win(t, K.l4 + 0.3, K.l7 - 0.1, 0.3);
  cavBubble.visible = wCav > 0.01;
  microMesh.visible = wCav > 0.01;
  if (cavBubble.visible) {
    const grow = eo((t - (K.l4 + 0.3)) / 0.7);
    const collapse = t > K.segunda - 0.4 ? (1 - 0.85 * eo((t - (K.segunda - 0.4)) / 0.25)) : 1;
    const sc = Math.max(0.06, grow * collapse * wCav);
    cavBubble.scale.setScalar(sc);
    cavBubbleMat.opacity = 0.72 * wCav;
    for (let i = 0; i < MICRO_COUNT; i++) {
      const m = microData[i];
      const rad = m.r * (0.65 + 0.35 * Math.sin(t * m.sp + i)) * collapse;
      _dummy.position.set(
        cavPos.x + Math.cos(m.a + t * 0.8) * Math.cos(m.b) * rad,
        cavPos.y + Math.sin(m.b) * rad,
        cavPos.z + Math.sin(m.a + t * 0.8) * Math.cos(m.b) * rad
      );
      _dummy.scale.setScalar(m.sc * wCav);
      _dummy.updateMatrix();
      microMesh.setMatrixAt(i, _dummy.matrix);
    }
    microMesh.instanceMatrix.needsUpdate = true;
  }

  // Ondas de choque (1ª en l4, 2ª tras implosión en l5) — radio acotado y desvanecimiento rápido
  const uShock1 = clamp01((t - (K.l4 + 0.35)) / 0.75);
  shockRing1.visible = uShock1 > 0 && uShock1 < 1;
  if (shockRing1.visible) {
    shockRing1.scale.setScalar(0.45 + uShock1 * 1.25);
    shockRing1Mat.opacity = (1 - uShock1) * (1 - uShock1) * 0.85;
  }
  const uShock2 = clamp01((t - (K.segunda - 0.1)) / 0.80);
  shockRing2.visible = uShock2 > 0 && uShock2 < 1;
  if (shockRing2.visible) {
    shockRing2.scale.setScalar(0.40 + uShock2 * 1.45);
    shockRing2Mat.opacity = (1 - uShock2) * (1 - uShock2) * 0.92;
  }

  // Escena 6: núcleo microscópico incandescente
  const wCore = win(t, K.l6 + 0.25, K.e6 + 0.1, 0.3);
  coreMesh.visible = wCore > 0.01;
  coreHalo.visible = wCore > 0.01;
  if (coreMesh.visible) {
    const pulse = 0.85 + 0.45 * Math.sin(t * 14);
    coreMesh.scale.setScalar(pulse * wCore);
    coreHalo.scale.setScalar((1.1 + 0.4 * Math.sin(t * 10)) * wCore);
    coreMat.opacity = 0.95 * wCore;
    coreHaloMat.opacity = 0.55 * wCore;
  }

  // Escena 7: cristal de acuario + telaraña de grietas
  const wGlass = win(t, K.rompe - 0.35, K.l8 + 0.25, 0.3);
  glassGroup.visible = wGlass > 0.01;
  if (glassGroup.visible) {
    glassGroup.scale.setScalar(eo((t - (K.rompe - 0.35)) / 0.35) * wGlass);
    const crackProg = eo((t - (K.cristales - 0.15)) / 0.28);
    crackGroup.visible = crackProg > 0.01;
    crackGroup.scale.setScalar(Math.max(0.001, crackProg));
  }

  // Rótulos DOM (nunca visibles en t=0 ni en t >= CFG.total - 0.2)
  rotulo("t-cal22",   t, K.calibre - 0.2,  K.e0 + 0.15);
  rotulo("t-80",      t, K.v80 - 0.2,      K.e1 + 0.15);
  rotulo("t-10k",     t, K.g10k - 0.2,     K.e2 + 0.15);
  rotulo("t-resorte", t, K.resorte - 0.2,  K.e3 + 0.15);
  rotulo("t-hierve",  t, K.hierve - 0.2,   K.e4 + 0.15);
  rotulo("t-cavit",   t, K.cavit - 0.2,    K.e4 + 0.15);
  rotulo("t-onda2",   t, K.segunda - 0.2,  K.e5 + 0.15);
  rotulo("t-grados",  t, K.miles - 0.2,    K.e6 + 0.15);
  rotulo("t-cristal", t, K.rompe - 0.2,    K.e7 + 0.15);
  rotulo("t-cierre",  t, K.cm10 - 0.2,     K.end - 0.25);
}
