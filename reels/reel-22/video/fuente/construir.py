"""Reel 22: Por qué las ventanas de avión son redondas (undatoenunminuto, acento azul, 3D).
Ventanilla 3D paramétrica (óvalo <-> cuadrada), fuselaje presurizado, flujo de tensión y despiece de 3 capas.
Escenas en escenas.js; base en reels/serie-dato."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "serie-dato"))
from dato import Dato

R = Dato(Path(__file__).parent, "azul", usar_3d=True)
w = R.wt
K = {f"l{i}": R.ls(i) for i in range(9)} | {f"e{i}": R.le(i) for i in range(9)} | {
    "ventanilla": w(0, "ventanilla"),
    "esquina": w(0, "esquina"),
    "a1952": w(1, "1952"),
    "comet": w(1, "Haviland"),
    "cuadradas": w(1, "cuadradas"),
    "a1954": w(2, "1954"),
    "partieron": w(2, "partieron"),
    "mediterraneo": w(2, "Mediterráneo"),
    "presuriza": w(3, "presuriza"),
    "globo": w(3, "globo"),
    "relaja": w(3, "relaja"),
    "esquinas": w(4, "esquinas"),
    "tension": w(4, "tensión"),
    "vertices": w(4, "vértices"),
    "microgrietas": w(5, "microgrietas"),
    "cedia": w(5, "cedía"),
    "redondear": w(6, "redondear"),
    "fluye": w(6, "fluye"),
    "suave": w(6, "suave"),
    "agujerito": w(7, "agujerito"),
    "capas": w(7, "capas"),
    "presion": w(7, "presión"),
    "curva": w(8, "curva"),
    "agujero": w(8, "agujero"),
    "nubes": w(8, "nubes"),
    "seguridad": w(8, "seguridad"),
}

TEXTOS = """
<div class="big" id="t-cero" style="top:535px;font-size:66px">CERO <span class="am">ESQUINAS</span></div>
<div class="big" id="t-1952" style="top:535px;font-size:52px"><span class="am">1952</span> · CASI CUADRADAS</div>
<div class="tag" id="t-1954" style="left:140px;top:545px;width:800px;text-align:center;font-size:46px"><span class="am">1954</span> · MEDITERRÁNEO</div>
<div class="big" id="t-pres" style="top:535px;font-size:54px">PRESIÓN DE <span class="am">CABINA</span></div>
<div class="big" id="t-tens" style="top:535px;font-size:52px"><span class="am">TENSIÓN</span> EN ESQUINAS</div>
<div class="tag" id="t-fatiga" style="left:140px;top:545px;width:800px;text-align:center;font-size:46px">FATIGA DEL <span class="am">METAL</span></div>
<div class="big" id="t-flujo" style="top:535px;font-size:62px">FLUJO <span class="am">UNIFORME</span></div>
<div class="big" id="t-capas" style="top:535px;font-size:58px"><span class="am">3 CAPAS</span> + PURGA</div>
<div class="tag" id="t-purga" style="font-size:34px;background:rgba(16,20,43,0.88);padding:8px 16px;border-radius:10px;border:2px solid #FFC83D">AGUJERO DE <span class="am">PURGA</span></div>
<div class="tag" id="t-cierre" style="left:140px;top:545px;width:800px;text-align:center;font-size:46px">DISEÑO QUE <span class="am">SALVA</span></div>
"""

CAPS = [
    "La próxima vez que mires por la ventanilla de un avión, fíjate en que no tiene ni una sola esquina.",
    "En 1952 empezó a volar el primer avión comercial a reacción, el de Havilland Comet, y tenía ventanas casi cuadradas.",
    "En 1954 dos de aquellos aviones se partieron en pleno vuelo sobre el Mediterráneo por un fallo invisible.",
    "Al volar tan alto la cabina se presuriza como un globo en cada despegue y se relaja al aterrizar.",
    "En una abertura con esquinas cerradas, la tensión del aluminio se multiplica justo en esos vértices.",
    "Con cada vuelo nacían microgrietas en esos puntos críticos hasta que el fuselaje cedía por completo.",
    "Al redondear las ventanas, la fuerza fluye de forma suave por toda la curva sin acumularse en ningún punto.",
    "Y si te fijas abajo verás un agujerito diminuto entre tres capas acrílicas para equilibrar la presión y evitar que se empañe.",
    "Así que esa curva suave y ese pequeño agujero son los que te permiten ver las nubes con total seguridad.",
]

HL = {
    "ventanilla", "esquina", "1952", "comet", "cuadradas", "1954",
    "mediterráneo", "fallo", "presuriza", "globo", "tensión", "aluminio",
    "vértices", "microgrietas", "fuselaje", "redondear", "suave",
    "agujerito", "tres", "capas", "acrílicas", "presión", "curva",
    "nubes", "seguridad",
}

ESC = (R.fuente / "escenas.js").read_text(encoding="utf-8")
R.entregar(R.mundo3d(TEXTOS, ESC, K, t_sobran=K["l8"]), CAPS, HL)
