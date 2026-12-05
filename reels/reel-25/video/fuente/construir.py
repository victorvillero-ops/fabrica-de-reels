"""Reel 25: El golpe del camarón mantis (undatoenunminuto, acento turquesa, 3D).
Camarón mantis pavo real 3D procedural + resorte en silla de montar + burbuja de cavitación + doble onda + cristal.
Escenas en escenas.js; base en reels/serie-dato."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "serie-dato"))
from dato import Dato

R = Dato(Path(__file__).parent, "turquesa", usar_3d=True)
w = R.wt
K = {f"l{i}": R.ls(i) for i in range(9)} | {f"e{i}": R.le(i) for i in range(9)} | {
    "mano": w(0, "mano"),
    "golpea": w(0, "golpea"),
    "calibre": w(0, "calibre"),
    "v22": w(0, "22", ["veintidós"]),
    "camaron": w(1, "camarón"),
    "v80": w(1, "80", ["ochenta"]),
    "g10k": w(2, "10.000", ["10", "diez"]),
    "gravedad": w(2, "gravedad"),
    "ms3": w(2, "3", ["tres"]),
    "resorte": w(3, "resorte"),
    "pestillo": w(3, "pestillo"),
    "suelta": w(3, "suelta"),
    "hierve": w(4, "hierve"),
    "cavitacion": w(4, "cavitación"),
    "implosionar": w(5, "implosionar"),
    "segunda": w(5, "segunda"),
    "choque": w(5, "choque"),
    "colapso": w(6, "colapso"),
    "microscopico": w(6, "microscópico"),
    "miles": w(6, "miles"),
    "caparazones": w(7, "caparazones"),
    "rompe": w(7, "rompe"),
    "cristales": w(7, "cristales"),
    "cm10": w(8, "10", ["diez"]),
    "explosivo": w(8, "explosivo"),
}

TAG_STYLE = (
    "left:190px;top:1155px;width:700px;text-align:center;font-size:42px;"
    "color:#3FD6B8;background:rgba(16,20,43,0.88);padding:8px 18px;"
    "border-radius:12px;border:2px solid #3FD6B8;box-sizing:border-box"
)

TEXTOS = f"""
<div class="big" id="t-cal22" style="top:535px;font-size:74px">CALIBRE <span class="am">22</span></div>
<div class="big" id="t-80" style="top:535px;font-size:76px">&gt; <span class="am">80</span> KM/H</div>
<div class="big" id="t-10k" style="top:535px;font-size:62px"><span class="am">10.000 G</span> · &lt; 3 MS</div>
<div class="tag" id="t-resorte" style="{TAG_STYLE}">RESORTE Y <span class="am">PESTILLO</span></div>
<div class="big" id="t-hierve" style="top:535px;font-size:66px">AGUA QUE <span class="am">HIERVE</span></div>
<div class="tag" id="t-cavit" style="{TAG_STYLE}">BURBUJA DE <span class="am">CAVITACIÓN</span></div>
<div class="tag" id="t-onda2" style="{TAG_STYLE}"><span class="am">2.ª ONDA</span> DE CHOQUE</div>
<div class="tag" id="t-grados" style="{TAG_STYLE}"><span class="am">MILES</span> DE GRADOS</div>
<div class="big" id="t-cristal" style="top:535px;font-size:66px">ROMPE <span class="am">CRISTALES</span></div>
<div class="tag" id="t-cierre" style="{TAG_STYLE}"><span class="am">10–18 CM</span> · EXPLOSIVO</div>
"""

CAPS = [
    "Un crustáceo del tamaño de tu mano golpea con la aceleración de una bala del calibre 22.",
    "El camarón mantis pavo real supera los 80 kilómetros por hora bajo el agua.",
    "Alcanza 10.000 veces la gravedad en menos de 3 milisegundos.",
    "Carga un resorte en silla de montar hasta que un pestillo suelta el golpe.",
    "La presión cae tanto que el agua hierve en burbujas de cavitación.",
    "Al implosionar, esas burbujas desatan una segunda onda de choque.",
    "Ese colapso concentra energía extrema en un punto microscópico de miles de grados.",
    "Con ese doble impacto parte caparazones y hasta rompe cristales de acuario.",
    "Un cazador de 10 a 18 centímetros con el puñetazo más explosivo del océano.",
]

HL = {
    "mano", "bala", "calibre", "22", "camarón", "mantis", "80", "kilómetros",
    "10.000", "gravedad", "3", "milisegundos", "resorte", "silla", "pestillo",
    "hierve", "burbujas", "cavitación", "implosionar", "segunda", "onda",
    "choque", "colapso", "microscópico", "miles", "grados", "doble",
    "caparazones", "rompe", "cristales", "10", "18", "centímetros", "explosivo",
}

ESC = (R.fuente / "escenas.js").read_text(encoding="utf-8")
R.entregar(R.mundo3d(TEXTOS, ESC, K, t_sobran=K["l8"]), CAPS, HL)
