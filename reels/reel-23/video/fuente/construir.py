"""Reel 23: El día y el año en Venus (undatoenunminuto, acento violeta, 3D).
Venus 3D procedural + eje retrógrado + Sol y órbita elíptica + horizonte oeste (Three.js r149).
Escenas en escenas.js; base en reels/serie-dato."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "serie-dato"))
from dato import Dato

R = Dato(Path(__file__).parent, "violeta", usar_3d=True)
# Parakeet dividió "doscientos cuarenta y tres" en "240" + "y" + "3"; se unifica en memoria como "243" (5.74-7.52s)
for _i in range(len(R.words) - 2):
    if R.words[_i]["w"] == "240" and R.words[_i + 1]["w"] == "y" and R.words[_i + 2]["w"] == "3":
        R.words[_i : _i + 3] = [{"w": "243", "s": R.words[_i]["s"], "e": R.words[_i + 2]["e"]}]
        break
w = R.wt
K = {f"l{i}": R.ls(i) for i in range(9)} | {f"e{i}": R.le(i) for i in range(9)} | {
    "venus": w(0, "Venus"),
    "vuelta": w(0, "vuelta"),
    "ano": w(0, "año"),
    "n243": w(1, "243"),
    "dias1": w(1, "días"),
    "orbita": w(2, "órbita"),
    "sol": w(2, "Sol"),
    "n225": w(2, "225", ["doscientos"]),
    "ecuador": w(3, "ecuador"),
    "n65": w(3, "6", ["seis"]),
    "ritmo": w(4, "ritmo"),
    "caminas": w(4, "caminas"),
    "prisa": w(4, "prisa"),
    "reves": w(5, "revés"),
    "sistema": w(5, "Sistema"),
    "cielo": w(6, "cielo"),
    "salir": w(6, "salir"),
    "oeste": w(6, "oeste"),
    "amaneceres": w(7, "amaneceres"),
    "n117": w(7, "117", ["ciento"]),
    "combinarse": w(7, "combinarse"),
    "reloj": w(8, "reloj"),
    "lento": w(8, "lento"),
    "calendario": w(8, "calendario"),
}

TAG_STYLE = (
    "left:220px;top:1155px;width:640px;text-align:center;font-size:36px;color:#FFF3D6;"
    "background:rgba(16,20,43,0.88);padding:8px 18px;border-radius:12px;"
    "border:2px solid #B388FF;box-sizing:border-box"
)

TEXTOS = f"""
<div class="big" id="t-dia-ano" style="left:115px;width:850px;top:535px;font-size:72px">UN DÍA <span class="am">&gt;</span> UN AÑO</div>
<div class="big" id="t-243" style="left:115px;width:850px;top:535px;font-size:70px">GIRO: <span class="am">243 DÍAS</span></div>
<div class="tag" id="t-243-sub" style="{TAG_STYLE}">SOBRE SÍ MISMO</div>
<div class="big" id="t-225" style="left:115px;width:850px;top:535px;font-size:66px">ÓRBITA: <span class="am">225 DÍAS</span></div>
<div class="tag" id="t-225-sub" style="{TAG_STYLE}">MENOS QUE SU DÍA</div>
<div class="big" id="t-65" style="left:115px;width:850px;top:535px;font-size:72px">SOLO <span class="am">6,5 KM/H</span></div>
<div class="big" id="t-camina" style="left:115px;width:850px;top:535px;font-size:62px">RITMO DE <span class="am">CAMINAR</span></div>
<div class="tag" id="t-camina-sub" style="{TAG_STYLE}">6,5 KM/H EN EL ECUADOR</div>
<div class="big" id="t-reves" style="left:115px;width:850px;top:535px;font-size:72px">GIRO <span class="am">AL REVÉS</span></div>
<div class="tag" id="t-reves-sub" style="{TAG_STYLE}">ROTACIÓN RETRÓGRADA</div>
<div class="big" id="t-oeste" style="left:115px;width:850px;top:535px;font-size:60px">SALE POR EL <span class="am">OESTE</span></div>
<div class="tag" id="t-oeste-sub" style="{TAG_STYLE}">OESTE ← AMANECER</div>
<div class="big" id="t-117" style="left:115px;width:850px;top:535px;font-size:54px">AMANECER: <span class="am">117 DÍAS</span></div>
<div class="tag" id="t-117-sub" style="{TAG_STYLE}">GIRO + ÓRBITA</div>
<div class="big" id="t-reloj" style="left:115px;width:850px;top:535px;font-size:64px">RELOJ <span class="am">MÁS LENTO</span></div>
"""

CAPS = [
    "En Venus, dar una vuelta sobre sí mismo dura más que todo un año.",
    "El planeta tarda 243 días terrestres en dar una vuelta sobre sí mismo.",
    "En cambio, completa su órbita alrededor del Sol en unos 225 días.",
    "Gira tan lento que en su ecuador avanza a solo 6,5 kilómetros por hora.",
    "Eso equivale casi al ritmo al que caminas cuando sales con prisa.",
    "Pero lo más raro es que rota al revés que casi todo el sistema solar.",
    "Por eso, si miraras su cielo, verías salir el Sol por el oeste.",
    "Y entre dos amaneceres pasan 117 días terrestres al combinarse giro y órbita.",
    "Un planeta donde el reloj avanza mucho más lento que su propio calendario.",
]

HL = {
    "venus", "vuelta", "año", "243", "días", "órbita", "sol", "225",
    "ecuador", "6,5", "kilómetros", "ritmo", "caminas", "prisa",
    "revés", "sistema", "solar", "cielo", "oeste", "amaneceres",
    "117", "giro", "reloj", "lento", "calendario",
}

ESC = (R.fuente / "escenas.js").read_text(encoding="utf-8")
R.entregar(R.mundo3d(TEXTOS, ESC, K, t_sobran=K["l8"]), CAPS, HL)
