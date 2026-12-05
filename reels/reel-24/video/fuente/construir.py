"""Reel 24: Cables submarinos de Internet (undatoenunminuto, acento coral, 3D).
Cable submarino 3D multicapa + nube + globo oceánico + manguera + ancla + desvío de red (Three.js r149).
Escenas en escenas.js; base en reels/serie-dato."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "serie-dato"))
from dato import Dato

R = Dato(Path(__file__).parent, "coral", usar_3d=True)
w = R.wt
K = {f"l{i}": R.ls(i) for i in range(9)} | {f"e{i}": R.le(i) for i in range(9)} | {
    "nube": w(0, "nube"),
    "cielo": w(0, "cielo"),
    "fondo0": w(0, "fondo"),
    "p99": w(1, "99"),
    "cables": w(1, "cables"),
    "m14": w(2, "1", ["1", "millón"]),
    "km": w(2, "kilómetros"),
    "finos": w(3, "finos"),
    "profundo": w(3, "profundo"),
    "m8000": w(4, "8", ["8", "ocho"]),
    "manguera": w(4, "manguera"),
    "fibras": w(5, "fibras"),
    "cobre": w(5, "cobre"),
    "acero": w(5, "acero"),
    "polietileno": w(5, "polietileno"),
    "c100": w(6, "100", ["cien"]),
    "anclas": w(6, "anclas"),
    "tiburones": w(6, "tiburones"),
    "desvia": w(7, "desvía"),
    "ruta": w(7, "ruta"),
    "mensaje": w(8, "mensaje"),
    "mar": w(8, "mar"),
}

_PILL = (
    "background:rgba(16,20,43,0.88);padding:8px 18px;border-radius:12px;"
    "border:2px solid #FF6B5E;box-sizing:border-box;"
)

TEXTOS = f"""
<div class="big" id="t-cielo" style="left:115px;width:850px;top:535px;font-size:60px">NO ESTÁ EN EL <span class="am">CIELO</span></div>
<div class="big" id="t-99" style="left:115px;width:850px;top:535px;font-size:66px"><span class="am">99 %</span> POR EL MAR</div>
<div class="big" id="t-14m" style="left:115px;width:850px;top:535px;font-size:58px">+<span class="am">1,4 MILLONES</span> KM</div>
<div class="tag" id="t-prof" style="left:215px;top:545px;width:650px;text-align:center;font-size:44px;{_PILL}">OCÉANO <span class="am">PROFUNDO</span></div>
<div class="big" id="t-mang" style="left:115px;width:850px;top:535px;font-size:56px">COMO UNA <span class="am">MANGUERA</span></div>
<div class="tag" id="t-cota" style="left:240px;top:1155px;width:600px;text-align:center;font-size:40px;{_PILL}">17–21 MM · <span class="am">8.000 M</span></div>
<div class="big" id="t-capas" style="left:115px;width:850px;top:535px;font-size:54px"><span class="am">FIBRA</span> · COBRE · ACERO</div>
<div class="big" id="t-averias" style="left:115px;width:850px;top:535px;font-size:56px">+<span class="am">100</span> AVERÍAS / AÑO</div>
<div class="tag" id="t-desvio" style="left:215px;top:545px;width:650px;text-align:center;font-size:44px;{_PILL}">DESVÍO <span class="am">AUTOMÁTICO</span></div>
<div class="tag" id="t-cierre" style="left:215px;top:545px;width:650px;text-align:center;font-size:44px;{_PILL}">INTERNET <span class="am">SUBMARINO</span></div>
"""

CAPS = [
    "La nube de internet no está en el cielo, sino en el fondo del océano.",
    "El 99 % del tráfico intercontinental viaja por cables submarinos.",
    "Suman más de 1.400.000 kilómetros en cientos de líneas activas.",
    "Lo increíble es lo finos que son al cruzar el océano profundo.",
    "Hasta 8.000 metros abajo miden lo que una manguera de jardín.",
    "Llevan fibras como un cabello humano, cubiertas de cobre, acero y polietileno.",
    "Sufren más de 100 averías anuales por anclas y pesca, no por tiburones.",
    "Casi nunca lo notas porque la red desvía tus datos por otra ruta.",
    "Así tu próximo mensaje cruzará el planeta por esa manguera en el fondo del mar.",
]

HL = {
    "nube", "cielo", "océano", "99", "cables", "submarinos",
    "1.400.000", "kilómetros", "finos", "profundo", "8.000", "metros",
    "manguera", "fibras", "cabello", "cobre", "acero", "polietileno",
    "100", "averías", "anclas", "pesca", "tiburones", "desvía",
    "ruta", "mensaje", "planeta", "mar",
}

ESC = (R.fuente / "escenas.js").read_text(encoding="utf-8") if (R.fuente / "escenas.js").exists() else ""
R.entregar(R.mundo3d(TEXTOS, ESC, K, t_sobran=K["l8"]), CAPS, HL)
