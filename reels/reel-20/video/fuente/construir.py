"""Reel 20: el corazón de la ballena azul (undatoenunminuto, acento coral).
Un corazón vectorial plano + onda ECG que se transforma escena a escena.
Escenas en escenas.js; base en reels/serie-dato."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "serie-dato"))
from dato import Dato

R = Dato(Path(__file__).parent, "coral")
w = R.wt
K = {f"l{i}": R.ls(i) for i in range(9)} | {f"e{i}": R.le(i) for i in range(9)} | {
    "v60": w(0, "60"), "v100": w(0, "100"),
    "dos": w(1, "2", ["dos"]), "seg60": w(1, "60"),
    "ballena": w(2, "ballena"), "kg180": w(2, "180"), "carrito": w(2, "carrito"), "golf": w(2, "golf"),
    "a2019": w(3, "2019"), "medirlo": w(3, "medirlo"), "ventosa": w(3, "ventosa"),
    "sumerge": w(4, "sumerge"), "m180": w(4, "180"), "cae": w(4, "cae"),
    "latido": w(5, "latido"), "s30": w(5, "30"), "oscuridad": w(5, "oscuridad"),
    "subir": w(6, "subir"), "superficie": w(6, "superficie"), "dispara": w(6, "dispara"), "lpm37": w(6, "37"),
    "d2": w(7, "2"), "d37": w(7, "37"), "limite": w(7, "limite"),
    "mientras": w(8, "mientras"), "v40": w(8, "40"), "veces": w(8, "veces"),
}

TEXTOS = """
<div class="big" id="t-human" style="top:1095px;font-size:92px">60–100 <span class="am">LPM</span></div>
<div class="big" id="t-2lpm" style="top:1095px;font-size:112px"><span class="am">2</span> LPM</div>
<div class="big" id="t-180kg" style="top:528px;font-size:96px"><span class="am">180</span> KG</div>
<div class="big" id="t-golf" style="top:1105px;font-size:62px">CARRITO DE <span class="am">GOLF</span></div>
<div class="big" id="t-2019" style="top:1095px;font-size:74px"><span class="am">2019</span> · SENSOR</div>
<div class="big" id="t-prof" style="top:528px;font-size:96px">+<span class="am">180</span> M</div>
<div class="big" id="t-30s" style="top:1100px;font-size:62px"><span class="am">1</span> LATIDO / <span class="am">30</span> S</div>
<div class="big" id="t-37lpm" style="top:1095px;font-size:110px"><span class="am">37</span> LPM</div>
<div class="big" id="t-lim" style="top:1100px;font-size:86px"><span class="am">2</span> → <span class="am">37</span> LPM</div>
<div class="big" id="cnt" style="top:1095px;font-size:78px;color:#FFC83D">+0 LATIDOS</div>
"""

CAPS = [
    "Tu corazón late entre 60 y 100 veces por minuto mientras ves este vídeo.",
    "Pero existe un animal cuyo corazón puede latir solo 2 veces en 60 segundos.",
    "Es la ballena azul, y su corazón pesa unos 180 kilos, del tamaño de un carrito de golf.",
    "En 2019, unos científicos lograron medirlo por primera vez en libertad con una ventosa.",
    "Cuando se sumerge a más de 180 metros de profundidad, su pulso cae en picado.",
    "Llega a un latido cada 30 segundos para ahorrar oxígeno en la oscuridad del océano.",
    "Pero al subir a la superficie a respirar, se dispara hasta 37 latidos por minuto.",
    "De 2 a 37 latidos, rozando el límite biológico de su enorme cuerpo.",
    "Y mientras veías esto, el tuyo ya ha latido más de 40 veces.",
]

HL = {
    "corazón", "60", "100", "2", "dos", "segundos", "ballena", "azul",
    "180", "kilos", "carrito", "golf", "2019", "ventosa", "metros",
    "profundidad", "picado", "latido", "30", "oscuridad", "superficie",
    "37", "latidos", "límite", "biológico", "40", "veces",
}

ESC = (R.fuente / "escenas.js").read_text(encoding="utf-8")
R.entregar(R.mundo(TEXTOS, ESC, K, t_sobran=K["v40"]), CAPS, HL)
