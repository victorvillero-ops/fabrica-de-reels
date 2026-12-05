// Reel 20: el corazón de la ballena azul (undatoenunminuto, acento coral).
// Protagonista: corazón vectorial plano + onda ECG que se transforma escena a escena. Todo es función pura de t.
const PI = Math.PI, TAU = PI * 2;
const SEA = C.tinta2, OCEAN = "#1B3B6F", ABYSS = "#070B19", WHALE = "#4B8FE2", WHALE_O = "#2E62A6";

// Pulso periódico exacto para el bucle (N ciclos enteros en CFG.total: fotograma 0 == fotograma final)
const N_BEATS = Math.round(1.25 * CFG.total);
function latidoBase(t) {
  const ph = (N_BEATS * t / CFG.total) % 1;
  // Doble pico sistólico/diastólico (lub-dub)
  const p1 = Math.exp(-Math.pow((ph - 0.14) / 0.06, 2));
  const p2 = 0.55 * Math.exp(-Math.pow((ph - 0.30) / 0.055, 2));
  return p1 + p2;
}

// Pulso modulable por escena: vivo al principio y al final, casi detenido en 2 LPM y 1/30s, explosivo en 37 LPM
function pulsoCorazon(t) {
  if (t < K.l1 - 0.2) return latidoBase(t);
  if (t < K.l2) {
    // Frena hacia 2 LPM: un único latido lento en K.dos
    const u = clamp01((t - (K.l1 - 0.2)) / 0.6);
    const lento = Math.exp(-Math.pow((t - K.dos) / 0.28, 2)) * 1.15;
    return lerp(latidoBase(t), lento, u);
  }
  if (t < K.l5 - 0.1) {
    // Escala, sensor e inmersión: pulso suave y cada vez más lento
    const calm = 0.25 * Math.pow(0.5 + 0.5 * Math.sin(TAU * 0.5 * t), 4);
    return calm;
  }
  if (t < K.l6 - 0.1) {
    // Escena 5: 1 latido cada 30 s — único golpe profundo en K.latido (31.0 s)
    const p1 = Math.exp(-Math.pow((t - K.latido) / 0.22, 2)) * 1.25;
    const p2 = Math.exp(-Math.pow((t - (K.latido + 0.34)) / 0.18, 2)) * 0.65;
    return p1 + p2;
  }
  if (t < K.l8) {
    // Escenas 6-7: ascenso y límite 37 LPM — bombeo rápido y enérgico
    const u = clamp01((t - (K.l6 - 0.1)) / 0.5);
    const ph = ((t - K.l6) * 1.65) % 1;
    const fast = Math.exp(-Math.pow((ph - 0.16) / 0.07, 2)) + 0.55 * Math.exp(-Math.pow((ph - 0.34) / 0.06, 2));
    return fast * u;
  }
  // Escena 8: regresa exactamente a latidoBase(t) para un bucle perfecto
  const u = eio((t - K.l8) / 0.9);
  const ph = ((t - K.l6) * 1.65) % 1;
  const fast = Math.exp(-Math.pow((ph - 0.16) / 0.07, 2)) + 0.55 * Math.exp(-Math.pow((ph - 0.34) / 0.06, 2));
  return lerp(fast, latidoBase(t), u);
}

// ---------------------------------------------------------------- placa de fondo (sangre abajo en 1920)
const PL = poses([
  [0, { top: 1140, col: SEA, wav: 12 }],
  [K.l1 - 0.15, { top: 1180, col: SEA, wav: 6 }, 0.6],
  [K.l2 - 0.15, { top: 1030, col: C.tinta3, wav: 0 }, 0.6],
  [K.l3 - 0.20, { top: 550, col: OCEAN, wav: 10 }, 0.75],
  [K.l4 - 0.15, { top: 505, col: "#10254A", wav: 6 }, 0.8],
  [K.l5 - 0.20, { top: 505, col: ABYSS, wav: 0 }, 0.7],
  [K.l6 - 0.20, { top: 660, col: OCEAN, wav: 16 }, 0.65],
  [K.l7 - 0.20, { top: 1140, col: SEA, wav: 8 }, 0.7],
  [K.l8 - 0.15, { top: 1140, col: SEA, wav: 12 }, 0.8],
]);

function placa(top, col, wav, t) {
  g.fillStyle = col;
  g.beginPath();
  g.moveTo(-20, 2000);
  g.lineTo(-20, top);
  for (let x = 0; x <= 1100; x += 24) {
    const dy = wav ? wav * Math.sin(x * 0.012 + TAU * 3 * t / CFG.total) : 0;
    g.lineTo(x, top + dy);
  }
  g.lineTo(1100, 2000);
  g.closePath();
  g.fill();
}

// ---------------------------------------------------------------- onda ECG integrada
function ecg(cx, cy, amp, speed, alfa, col) {
  if (alfa <= 0.01) return;
  g.save();
  g.globalAlpha *= alfa;
  g.strokeStyle = col;
  g.lineWidth = 8;
  g.lineCap = "round";
  g.lineJoin = "round";
  g.beginPath();
  const x0 = 70, x1 = 1010, N = 160;
  for (let i = 0; i <= N; i++) {
    const u = i / N, x = lerp(x0, x1, u);
    const ph = ((u * 2.4 - speed) % 1 + 1) % 1;
    let spike = 0;
    if (amp > 0.02) {
      spike += 0.22 * Math.exp(-Math.pow((ph - 0.22) / 0.035, 2));
      spike -= 0.28 * Math.exp(-Math.pow((ph - 0.34) / 0.016, 2));
      spike += 1.00 * Math.exp(-Math.pow((ph - 0.38) / 0.018, 2));
      spike -= 0.42 * Math.exp(-Math.pow((ph - 0.42) / 0.018, 2));
      spike += 0.32 * Math.exp(-Math.pow((ph - 0.56) / 0.045, 2));
    }
    const y = cy - spike * 115 * amp;
    if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
  }
  g.stroke();
  g.restore();
}

// ---------------------------------------------------------------- dibujo del corazón plano y morfo a carrito de golf
function trazoCorazon(s) {
  g.beginPath();
  g.moveTo(0, 145 * s);
  g.bezierCurveTo(-195 * s, 25 * s, -210 * s, -135 * s, -95 * s, -155 * s);
  g.bezierCurveTo(-28 * s, -168 * s, 0, -108 * s, 0, -78 * s);
  g.bezierCurveTo(0, -108 * s, 28 * s, -168 * s, 95 * s, -155 * s);
  g.bezierCurveTo(210 * s, -135 * s, 195 * s, 25 * s, 0, 145 * s);
  g.closePath();
}

function carritoGolf(x, y, s, alfa) {
  if (alfa <= 0.01) return;
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.globalAlpha *= alfa;
  // sombra bajo ruedas
  g.fillStyle = "rgba(16,20,43,0.35)";
  rr(-165, 118, 330, 26, 13); g.fill();
  // chasis principal
  bloque(-175, 20, 350, 74, 24, C.crema, 14, 0);
  // franja acento lateral
  g.fillStyle = C.acento;
  rr(-155, 36, 310, 20, 10); g.fill();
  // asiento
  g.fillStyle = C.amarillo;
  rr(-65, -24, 120, 44, 14); g.fill();
  // postes y techo
  g.strokeStyle = C.cremaO;
  g.lineWidth = 14;
  g.lineCap = "round";
  g.beginPath();
  g.moveTo(-120, 22); g.lineTo(-108, -120);
  g.moveTo(95, 22); g.lineTo(75, -120);
  g.stroke();
  // parabrisas
  g.strokeStyle = "#7FB8FF";
  g.lineWidth = 10;
  g.beginPath();
  g.moveTo(85, -10); g.lineTo(72, -105);
  g.stroke();
  // techo
  bloque(-135, -136, 235, 28, 12, C.crema, 8, 0);
  // volante
  g.strokeStyle = C.tinta;
  g.lineWidth = 9;
  g.beginPath();
  g.moveTo(68, 20); g.lineTo(44, -18);
  g.stroke();
  // ruedas
  for (const wx of [-105, 105]) {
    disco(wx, 94, 42, C.tinta);
    disco(wx, 94, 20, C.cremaO);
  }
  g.restore();
}

function corazon(P, t) {
  const p = pulsoCorazon(t);
  const beat = 1 + 0.13 * p;
  const s = P.s * beat;
  const hAlfa = 1 - P.golf;

  // Halo de pulso en la oscuridad o en latido fuerte
  if (P.dark > 0.05 || p > 0.35) {
    const ha = Math.max(P.dark * 0.45, p * 0.25) * hAlfa;
    g.save();
    g.translate(P.x, P.y);
    g.globalAlpha *= ha;
    g.fillStyle = P.col;
    trazoCorazon(s * (1.14 + 0.08 * p));
    g.fill();
    g.restore();
  }

  if (hAlfa > 0.01) {
    g.save();
    g.translate(P.x, P.y);
    g.globalAlpha *= hAlfa;

    // Canto / sombra inferior (identidad de tecla plana)
    if (P.dark < 0.85) {
      g.save();
      g.translate(0, 16 * P.s);
      g.globalAlpha *= (1 - P.dark);
      g.fillStyle = oscuro(P.col, 0.36);
      trazoCorazon(s);
      g.fill();
      g.restore();
    }

    // Cuerpo del corazón
    g.fillStyle = mezcla(P.col, ABYSS, P.dark * 0.72);
    trazoCorazon(s);
    g.fill();

    // Contorno brillante en la oscuridad abisal
    if (P.dark > 0.05) {
      g.strokeStyle = C.acento;
      g.lineWidth = 10 * P.s;
      g.globalAlpha *= P.dark;
      trazoCorazon(s);
      g.stroke();
    } else {
      // Brillo especular plano
      g.fillStyle = "rgba(255,243,214,0.22)";
      g.beginPath();
      g.ellipse(-78 * s, -72 * s, 32 * s, 18 * s, -0.55, 0, TAU);
      g.fill();
    }
    g.restore();
  }

  // Carrito de golf (morph en escena 2)
  if (P.golf > 0.01) {
    carritoGolf(P.x, P.y + 10, P.s * 0.95, P.golf);
  }
}

// ---------------------------------------------------------------- ballena azul + ventosa (escenas 3-6)
function ballena(P, t) {
  if (P.whale <= 0.01) return;
  g.save();
  g.translate(P.wx, P.wy);
  g.rotate(P.wrot);
  g.scale(P.ws, P.ws);
  g.globalAlpha *= P.whale * (1 - 0.72 * P.dark);

  // Aleta caudal (cola)
  const tailWag = 10 * Math.sin(TAU * 2 * t / CFG.total);
  g.fillStyle = WHALE_O;
  g.beginPath();
  g.moveTo(-250, -8);
  g.quadraticCurveTo(-330, -70 + tailWag, -365, -92 + tailWag);
  g.quadraticCurveTo(-325, -18 + tailWag * 0.5, -310, 4 + tailWag * 0.3);
  g.quadraticCurveTo(-330, 45 + tailWag * 0.5, -360, 82 + tailWag);
  g.quadraticCurveTo(-310, 45 + tailWag * 0.3, -250, 22);
  g.closePath();
  g.fill();

  // Cuerpo principal de la ballena azul
  g.fillStyle = WHALE;
  g.beginPath();
  g.moveTo(-265, 6);
  g.bezierCurveTo(-180, -108, 45, -125, 225, -82);
  g.bezierCurveTo(325, -58, 365, -12, 362, 24);
  g.bezierCurveTo(355, 72, 235, 102, 75, 96);
  g.bezierCurveTo(-90, 90, -195, 48, -265, 6);
  g.closePath();
  g.fill();

  // Vientre claro estriado
  g.fillStyle = C.cremaO;
  g.beginPath();
  g.moveTo(352, 24);
  g.bezierCurveTo(342, 70, 225, 98, 70, 92);
  g.bezierCurveTo(-30, 88, -110, 66, -155, 46);
  g.bezierCurveTo(-40, 46, 150, 38, 352, 24);
  g.closePath();
  g.fill();

  // Aleta dorsal pequeña
  g.fillStyle = WHALE_O;
  g.beginPath();
  g.moveTo(-120, -76);
  g.quadraticCurveTo(-148, -118, -168, -110);
  g.quadraticCurveTo(-152, -78, -155, -62);
  g.closePath();
  g.fill();

  // Aleta pectoral izquierda
  g.fillStyle = WHALE_O;
  g.beginPath();
  g.moveTo(85, 58);
  g.quadraticCurveTo(25, 145, -32, 138);
  g.quadraticCurveTo(15, 86, 42, 54);
  g.closePath();
  g.fill();

  // Ojo
  disco(258, 12, 10, C.tinta);
  disco(261, 9, 3.5, C.crema);

  // Ventosa / sensor científico (2019)
  if (P.sensor > 0.01) {
    const sx = 68, sy = -104;
    g.save();
    g.globalAlpha *= P.sensor;
    // Ondas de señal
    for (let k = 0; k < 2; k++) {
      const rp = ((t * 1.1 + k * 0.5) % 1);
      g.strokeStyle = C.amarillo;
      g.lineWidth = 5;
      g.globalAlpha *= (1 - rp) * P.sensor;
      g.beginPath();
      g.arc(sx, sy - 16, 24 + rp * 58, -PI * 0.85, -PI * 0.15);
      g.stroke();
    }
    g.globalAlpha = P.sensor;
    // Ventosa plana
    g.fillStyle = C.amarillo;
    rr(sx - 24, sy - 22, 48, 22, 10); g.fill();
    g.fillStyle = C.acento;
    rr(sx - 12, sy - 38, 24, 20, 6); g.fill();
    g.restore();
  }

  g.restore();
}

// ---------------------------------------------------------------- poses del protagonista
const P0 = {
  x: 540, y: 820, s: 1.0, col: C.acento,
  golf: 0, whale: 0, wx: 540, wy: 820, ws: 1.0, wrot: 0,
  sensor: 0, ecgAmp: 1.0, dark: 0,
};

const P1 = { ...P0, y: 805, s: 1.48, ecgAmp: 0.08 };
const P2a = { ...P0, y: 825, s: 1.0, golf: 0, ecgAmp: 0.0 };
const P2b = { ...P2a, golf: 1 };
const P3 = { ...P0, x: 645, y: 828, s: 0.44, whale: 1, wx: 530, wy: 820, ws: 1.02, wrot: 0, sensor: 0, ecgAmp: 0.45 };
const P3s = { ...P3, sensor: 1 };
const P4 = { ...P3s, x: 605, y: 925, s: 0.42, wx: 510, wy: 875, ws: 0.96, wrot: 0.34, ecgAmp: 0.2 };
const P5 = { ...P0, x: 540, y: 825, s: 1.05, whale: 0.35, wx: 510, wy: 850, ws: 1.0, wrot: 0.08, sensor: 0, ecgAmp: 0.0, dark: 1 };
const P6 = { ...P3, x: 615, y: 755, s: 0.50, wx: 515, wy: 790, ws: 1.0, wrot: -0.30, ecgAmp: 1.35, dark: 0 };
const P7 = { ...P0, y: 865, s: 0.88, whale: 0, ecgAmp: 0.85, dark: 0 };

const estado = poses([
  [0, P0],
  [K.l1 - 0.1, P1, 0.7],
  [K.l2 - 0.15, P2a, 0.6],
  [K.carrito - 0.25, P2b, 0.55],
  [K.l3 - 0.2, P3, 0.7],
  [K.ventosa - 0.45, P3s, 0.4],
  [K.l4 - 0.15, P4, 0.85],
  [K.l5 - 0.15, P5, 0.75],
  [K.l6 - 0.15, P6, 0.7],
  [K.l7 - 0.15, P7, 0.65],
  [K.l8 - 0.1, P0, 0.85],
]);

// ---------------------------------------------------------------- elementos auxiliares de escena
// Báscula (escena 2)
function bascula(t) {
  const a = win(t, K.l2 - 0.1, K.l3 - 0.05, 0.22);
  if (a <= 0.01) return;
  const u = eo(paso(t, K.l2 - 0.1, 0.5));
  const dy = lerp(240, 0, u) + 320 * paso(t, K.l3 - 0.25, 0.35);
  g.save();
  g.globalAlpha = a;
  g.translate(0, dy);
  bloque(220, 1005, 640, 62, 20, C.amarillo, 14, 0);
  bloque(450, 1067, 180, 920, 16, C.tinta2, 0, 0);
  g.restore();
}

// Marcas de profundidad laterales (escena 4)
function marcasProfundidad(t) {
  const a = win(t, K.l4 - 0.05, K.l5 - 0.1, 0.25);
  if (a <= 0.01) return;
  const scroll = paso(t, K.l4, K.l5 - K.l4) * 380;
  g.save();
  g.globalAlpha = a;
  const marcas = [
    ["-50 m", 690],
    ["-100 m", 860],
    ["-180 m", 1030],
  ];
  for (const [txt, y0] of marcas) {
    const y = y0 - scroll * 0.45;
    if (y > 540 && y < 1180) {
      g.fillStyle = "rgba(255,243,214,0.35)";
      rr(860, y - 3, 140, 6, 3); g.fill();
      cifra(txt, 930, y - 24, 30, C.crema, 0.85);
    }
  }
  g.restore();
}

// Cronómetro circular de 30 s en oscuridad abisal (escena 5)
function cronometro30(t) {
  const a = win(t, K.l5 - 0.05, K.l6 - 0.15, 0.25);
  if (a <= 0.01) return;
  const cx = 540, cy = 825, R = 230;
  const prog = clamp01((t - K.l5) / (K.l6 - K.l5 - 0.3));
  g.save();
  g.globalAlpha = a;
  g.strokeStyle = "rgba(255,243,214,0.18)";
  g.lineWidth = 14;
  g.beginPath();
  g.arc(cx, cy, R, 0, TAU);
  g.stroke();
  g.strokeStyle = C.amarillo;
  g.lineWidth = 14;
  g.lineCap = "round";
  g.beginPath();
  g.arc(cx, cy, R, -PI / 2, -PI / 2 + TAU * prog);
  g.stroke();
  // Destello en el latido único
  const fl = pulso(t, K.latido, 0.7);
  if (fl > 0) {
    g.strokeStyle = C.acento;
    g.lineWidth = 6 + 10 * fl;
    g.globalAlpha = a * fl * 0.75;
    g.beginPath();
    g.arc(cx, cy, R + 28 * fl, 0, TAU);
    g.stroke();
  }
  g.restore();
}

// Burbujas y ondas de superficie al subir (escena 6)
function burbujas(t) {
  const a = win(t, K.l6, K.l7 - 0.1, 0.2);
  if (a <= 0.01) return;
  const u = t - K.l6;
  g.save();
  g.globalAlpha = a * 0.7;
  for (let i = 0; i < 14; i++) {
    const bx = 180 + azar(i * 3 + 1) * 720;
    const by = 1040 - ((u * (140 + azar(i * 5) * 120) + azar(i * 7) * 400) % 400);
    const br = 8 + azar(i * 11) * 14;
    if (by > 665) {
      g.strokeStyle = C.crema;
      g.lineWidth = 4;
      g.beginPath();
      g.arc(bx, by, br, 0, TAU);
      g.stroke();
    }
  }
  g.restore();
}

// Arco medidor 2 -> 37 LPM (escena 7)
function medidor(t) {
  const a = win(t, K.l7 - 0.05, K.l8 - 0.1, 0.22);
  if (a <= 0.01) return;
  const cx = 540, cy = 885, R = 250;
  const a0 = PI * 0.85, a1 = PI * 2.15;
  const prog = eio(paso(t, K.l7 + 0.15, 2.2));
  const ang = lerp(a0, a1, prog);
  g.save();
  g.globalAlpha = a;
  // Pista del arco
  g.strokeStyle = C.tinta2;
  g.lineWidth = 34;
  g.lineCap = "round";
  g.beginPath();
  g.arc(cx, cy, R, a0, a1);
  g.stroke();
  // Zona límite biológica al final del arco
  g.strokeStyle = "rgba(255,107,94,0.35)";
  g.beginPath();
  g.arc(cx, cy, R, lerp(a0, a1, 0.72), a1);
  g.stroke();
  // Progreso activo
  g.strokeStyle = mezcla(C.amarillo, C.acento, prog);
  g.beginPath();
  g.arc(cx, cy, R, a0, ang);
  g.stroke();
  // Etiquetas numéricas del arco (parte del objeto)
  cifra("2", cx + (R + 48) * Math.cos(a0), cy + (R + 48) * Math.sin(a0), 38, C.cremaO, a);
  cifra("37", cx + (R + 48) * Math.cos(a1), cy + (R + 48) * Math.sin(a1), 38, C.acento, a);
  g.restore();
}

// ---------------------------------------------------------------- cuadro principal
function dibujar(t) {
  const pl = PL(t);
  placa(pl.top, pl.col, pl.wav, t);

  const P = estado(t);
  const ecgSpeed = (t * 0.45) % 1;
  ecg(P.x, P.y, P.ecgAmp, ecgSpeed, 0.75 * (1 - P.golf) * (1 - P.dark), C.cremaO);

  bascula(t);
  marcasProfundidad(t);
  burbujas(t);
  ballena(P, t);
  corazon(P, t);
  cronometro30(t);
  medidor(t);

  // Rótulos en huecos propios, sin solapamiento
  const fin = K.end - 0.65;
  if (t < K.l1) {
    rotulo("t-human", t, 0, K.l1 - 0.15, { cero: true });
  } else {
    rotulo("t-human", t, fin, K.end + 1);
  }

  rotulo("t-2lpm", t, K.dos - 0.15, K.l2 - 0.15);
  rotulo("t-180kg", t, K.kg180 - 0.1, K.l3 - 0.15);
  rotulo("t-golf", t, K.carrito - 0.1, K.l3 - 0.15);
  rotulo("t-2019", t, K.a2019 - 0.1, K.l4 - 0.15);
  rotulo("t-prof", t, K.m180 - 0.1, K.l5 - 0.15);
  rotulo("t-30s", t, K.latido - 0.1, K.l6 - 0.15);
  rotulo("t-37lpm", t, K.lpm37 - 0.15, K.l7 - 0.15);
  rotulo("t-lim", t, K.l7 + 0.1, K.l8 - 0.15);

  // Contador final +40 LATIDOS (termina antes de que vuelva t-human en fin)
  const pc = clamp01((t - (K.l8 + 0.25)) / (K.v40 + 0.2 - (K.l8 + 0.25)));
  const nLat = Math.round(40 * eo(pc));
  const elCnt = document.getElementById("cnt");
  const txtCnt = `+${nLat} LATIDOS`;
  if (elCnt.textContent !== txtCnt) elCnt.textContent = txtCnt;
  rotulo("cnt", t, K.l8 + 0.1, fin - 0.22);
}
