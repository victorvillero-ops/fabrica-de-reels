"""Reel 21: los anillos de Saturno (undatoenunminuto, acento turquesa).
Saturno 3D procedural + anillos + hielo + arcos magnéticos + piscina (Three.js r149).
Escenas en escenas.js; base en reels/serie-dato."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "serie-dato"))
from dato import Dato

R = Dato(Path(__file__).parent, "turquesa", usar_3d=True)
w = R.wt
K = {f"l{i}": R.ls(i) for i in range(9)} | {f"e{i}": R.le(i) for i in range(9)} | {
    "perfil": w(0, "perfil"), "desaparecen": w(0, "desaparecen"),
    "extremo": w(1, "extremo"), "km282": w(1, "280", ["282", "doscientos"]), "doble": w(1, "doble"),
    "m10": w(2, "10", ["diez"]), "edificio": w(2, "edificio"),
    "folio": w(3, "folio"),
    "hielo": w(4, "hielo"),
    "deshaciendo": w(5, "deshaciendo"),
    "magnetico": w(6, "magnético"), "lluvia": w(6, "lluvia"),
    "piscina": w(7, "piscina"), "m100": w(7, "100", ["cien"]),
    "nacio": w(8, "nació"), "caducidad": w(8, "caducidad"),
}

TEXTOS = """
<div class="big" id="t-inv" style="top:532px;font-size:80px">CASI <span class="am">INVISIBLES</span></div>
<div class="big" id="t-282" style="top:532px;font-size:90px"><span class="am">282.000</span> KM</div>
<div class="tag" id="t-2x" style="left:240px;top:1170px;width:600px;text-align:center;font-size:44px;color:#3FD6B8;background:rgba(16,20,43,0.88);padding:8px 18px;border-radius:12px;border:2px solid #3FD6B8;box-sizing:border-box">&gt; 2× EL PLANETA</div>
<div class="tag" id="t-planeta" style="font-size:36px;color:#FFF3D6;background:rgba(16,20,43,0.85);padding:6px 14px;border-radius:10px;border:2px solid #FFC83D">120.500 KM</div>
<div class="big" id="t-10m" style="top:532px;font-size:80px">SOLO <span class="am">10</span> METROS</div>
<div class="tag" id="t-3p" style="font-size:38px;color:#3FD6B8;background:rgba(16,20,43,0.85);padding:6px 14px;border-radius:10px;border:2px solid #3FD6B8">3 PLANTAS</div>
<div class="big" id="t-folio" style="top:532px;font-size:58px">MÁS FINO QUE <span class="am">UN FOLIO</span></div>
<div class="tag" id="t-a4" style="font-size:36px;color:#FFF3D6;background:rgba(16,20,43,0.85);padding:6px 14px;border-radius:10px;border:2px solid #FFF3D6">DIN A4</div>
<div class="big" id="t-hielo" style="top:532px;font-size:80px"><span class="am">HIELO</span> DE AGUA</div>
<div class="big" id="t-desh" style="top:532px;font-size:60px">SE ESTÁN <span class="am">DESHACIENDO</span></div>
<div class="big" id="t-lluvia" style="top:532px;font-size:70px"><span class="am">LLUVIA</span> DE ANILLOS</div>
<div class="big" id="t-100m" style="top:532px;font-size:56px">&lt; <span class="am">100 MILLONES</span> DE AÑOS</div>
<div class="big" id="cnt" style="left:290px;width:500px;top:1150px;font-size:54px;color:#3FD6B8;background:rgba(16,20,43,0.88);padding:10px 20px;border-radius:14px;border:2px solid #3FD6B8;box-sizing:border-box">&lt; 100 M AÑOS</div>
<div class="big" id="t-4000" style="top:532px;font-size:68px">+<span class="am">4.000 M</span> DE AÑOS</div>
"""

CAPS = [
    "Si ves los anillos de Saturno totalmente de perfil, casi desaparecen delante de tus ojos.",
    "De extremo a extremo alcanzan unos 282.000 kilómetros, más del doble que el diámetro del propio planeta.",
    "Pero en sus anillos principales su grosor típico es de apenas 10 metros, como un edificio de tres plantas.",
    "Su proporción es tan extrema que a escala de un folio sería miles de veces más fina que el papel.",
    "Además, casi todo ese disco gigantesco está formado por miles de millones de fragmentos de hielo de agua.",
    "Y aunque parezcan eternos, los anillos de Saturno se están deshaciendo hoy mismo sobre el planeta.",
    "Su gravedad y su campo magnético arrastran ese hielo hacia abajo en forma de lluvia constante.",
    "Pierden tanta agua que llenarían una piscina olímpica cada media hora, y a este ritmo desaparecerían en menos de 100 millones de años.",
    "Disfrútalos mientras duren, porque Saturno nació hace más de 4.000 millones de años y sus anillos tienen fecha de caducidad.",
]

HL = {
    "saturno", "perfil", "desaparecen", "282.000", "kilómetros", "doble",
    "10", "metros", "edificio", "folio", "papel", "hielo", "agua",
    "deshaciendo", "gravedad", "magnético", "lluvia", "piscina",
    "olímpica", "100", "millones", "4.000", "caducidad",
}

ESC = (R.fuente / "escenas.js").read_text(encoding="utf-8")
R.entregar(R.mundo3d(TEXTOS, ESC, K, t_sobran=K["l8"]), CAPS, HL)
