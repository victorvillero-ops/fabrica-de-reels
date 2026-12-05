"""Base común de «undatoenunminuto» (reels 17, 18, 19…): identidad, barra del minuto, captions, sonido e index.
Cada reel aporta en su construir.py los tiempos K, los textos (.big/.tag) y su escenas.js. Ver LEEME.md.
Reutiliza Reel de reels/serie/serie.py (tiempos, wt, sfx) sin modificarlo: nada del mundo GTA entra aquí."""
import base64, json, re, subprocess, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "serie"))
from serie import Reel   # noqa: E402

TINTA, TINTA2, CREMA, AMARILLO = "#10142B", "#1E2550", "#FFF3D6", "#FFC83D"
ACENTOS = {"coral": "#FF6B5E", "azul": "#7FB8FF", "turquesa": "#3FD6B8", "violeta": "#B388FF"}   # 17, 18, 19, 21…
COLGANTES = set('el la los las un una de del a al en y o con por que se lo su como más es'.split())
APAGADA = "#9AA0C8"   # palabra de caption que aún no se ha dicho
_F = base64.b64encode((HERE / "fuentes" / "archivo-black-400.woff2").read_bytes()).decode()
FUENTE = ("@font-face { font-family:'Archivo Black'; font-weight:400; font-style:normal; "
          f"src:url(data:font/woff2;base64,{_F}) format('woff2'); }}")
AYUDAS = (HERE / "ayudas.js").read_text(encoding="utf-8")
AYUDAS3D = (HERE / "ayudas3d.js").read_text(encoding="utf-8")

CSS = f"""
  {FUENTE}
  #root {{ position:absolute; inset:0; overflow:hidden; background:{TINTA}; }}
  #lienzo {{ position:absolute; left:0; top:0; width:1080px; height:1920px; }}
  .big {{ position:absolute; left:0; width:1080px; text-align:center; opacity:0; white-space:nowrap;
         font-family:'Archivo Black', sans-serif; font-weight:400; line-height:1; letter-spacing:-0.02em; color:{CREMA}; }}
  .tag {{ position:absolute; opacity:0; white-space:nowrap; font-family:'Archivo Black', sans-serif; font-weight:400;
         font-size:44px; line-height:1; color:{CREMA}; }}
  .am {{ color:{AMARILLO}; }}
"""


class Dato(Reel):
    """Reel con la identidad «undatoenunminuto». acento: 'coral' | 'azul' | 'turquesa' | 'violeta' (o un #hex)."""

    def __init__(self, fuente, acento, usar_3d=False):
        super().__init__(Path(fuente))
        self.acento = ACENTOS.get(acento, acento)
        self.usar_3d = usar_3d
        self._corregir_palabras()

    # ---- tiempos
    def _corregir_palabras(self):
        """Whisper adelanta a veces una palabra a la pausa anterior: se lleva al final de ese silencio."""
        wav = self.out / "assets" / "audio" / "voz.wav"
        err = subprocess.run(["ffmpeg", "-nostats", "-i", str(wav), "-af", "silencedetect=n=-35dB:d=0.2", "-f", "null", "-"],
                             capture_output=True, text=True).stderr
        ss = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", err)]
        se = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", err)]
        for w in self.words:
            for a, b in zip(ss, se):
                if a - 0.02 <= w["s"] < b - 0.03:
                    w["s"] = round(b, 3); w["e"] = max(w["e"], w["s"] + 0.12); break

    @property
    def sobran(self):
        """Segundos que faltan hasta 60 con la duración real (0 = no se enseña el rótulo)."""
        return max(0, int(60 - self.total))

    def cues(self):
        """Coloca el sonido de voz/cues.json tal cual (Eco decide; aquí no se elige nada)."""
        d = json.loads((self.fuente.parents[1] / "voz" / "cues.json").read_text(encoding="utf-8"))
        for c in d["cues"]:
            self.sfx(c["t"], Path(c["file"]).name, c["vol"])

    # ---- composición principal
    def mundo(self, textos, escenas_js, K, t_sobran, css=""):
        """textos: HTML de los .big/.tag; escenas_js: debe definir dibujar(t); t_sobran: cuándo salta «TE SOBRAN N s»."""
        K = {**K, "end": self.total}
        cfg = {"acento": self.acento, "n": self.sobran, "tSobran": round(t_sobran, 3), "total": self.total}
        sobran = (f'<div class="tag" id="sobran" style="left:110px;top:170px;width:860px;text-align:center;font-size:56px;color:{self.acento}">'
                  f'TE SOBRAN {self.sobran} s</div>') if self.sobran >= 1 else ""
        return f"""<template>
<style>{CSS}{css}</style>
<div id="root" data-composition-id="mundo" data-width="1080" data-height="1920" data-duration="{self.total}">
<canvas id="lienzo" data-layout-allow-overflow width="1080" height="1920"></canvas>
{textos}
{sobran}
</div>
<script>
(function () {{
  document.fonts.load('400 120px "Archivo Black"', "0123456789").then(function () {{
    const tl = gsap.timeline({{ paused: true }});
    const K = {json.dumps(K)}, CFG = {json.dumps(cfg)};
{AYUDAS}
{escenas_js}
    function cuadro(t) {{ g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; fondo(t); dibujar(t);
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; barra(t); }}
    const reloj = {{ t: 0 }};
    tl.to(reloj, {{ t: CFG.total, duration: CFG.total, ease: "none", onUpdate: () => cuadro(reloj.t) }}, 0);
    cuadro(0);
    window.__timelines["mundo"] = tl;
  }});
}})();
</script>
</template>
"""

    def mundo3d(self, textos, escenas_js, K, t_sobran, css=""):
        """Composición 3D (Three.js r149): fondo 2D (#fondo), WebGL (#gl) y HUD/barra (#lienzo)."""
        K = {**K, "end": self.total}
        cfg = {"acento": self.acento, "n": self.sobran, "tSobran": round(t_sobran, 3), "total": self.total}
        sobran = (f'<div class="tag" id="sobran" style="left:110px;top:170px;width:860px;text-align:center;font-size:56px;color:{self.acento}">'
                  f'TE SOBRAN {self.sobran} s</div>') if self.sobran >= 1 else ""
        return f"""<template>
<style>{CSS}.big, .tag {{ z-index:10; }}{css}</style>
<div id="root" data-composition-id="mundo" data-width="1080" data-height="1920" data-duration="{self.total}">
<canvas id="fondo" width="1080" height="1920" style="position:absolute;left:0;top:0;width:1080px;height:1920px;z-index:1;"></canvas>
<canvas id="gl" data-layout-allow-overflow width="1080" height="1920" style="position:absolute;left:0;top:0;width:1080px;height:1920px;z-index:2;clip-path:inset(505px 0 0 0);"></canvas>
<canvas id="lienzo" data-layout-allow-overflow width="1080" height="1920" style="position:absolute;left:0;top:0;width:1080px;height:1920px;z-index:3;pointer-events:none;"></canvas>
{textos}
{sobran}
</div>
<script>
(function () {{
  document.fonts.load('400 120px "Archivo Black"', "0123456789").then(function () {{
    const tl = gsap.timeline({{ paused: true }});
    const K = {json.dumps(K)}, CFG = {json.dumps(cfg)};
{AYUDAS}
{AYUDAS3D}
{escenas_js}
    function cuadro(t) {{
      gf.setTransform(1, 0, 0, 1, 0, 0); gf.globalAlpha = 1;
      fondo3d(t);
      if (typeof dibujarFondo === "function") dibujarFondo(t);
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
      g.clearRect(0, 0, 1080, 1920);
      dibujar(t);
      renderer.render(scene, cam);
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
      barra(t);
    }}
    const reloj = {{ t: 0 }};
    tl.to(reloj, {{ t: CFG.total, duration: CFG.total, ease: "none", onUpdate: () => cuadro(reloj.t) }}, 0);
    cuadro(0);
    window.__timelines["mundo"] = tl;
  }});
}})();
</script>
</template>
"""

    # ---- captions
    def grupos(self, caps, max_letras=24):
        """Grupos de 1-3 palabras con su ventana. Cada grupo se ve entero desde que entra (las palabras aún no
        dichas, apagadas); avisa si un grupo dura < 0,5 s o su última palabra queda encendida < 0,2 s."""
        out = []
        for i, text in enumerate(caps):
            toks, chs, cur = text.split(), [], []
            for k in toks:
                if cur and len(" ".join(cur + [k])) > max_letras:
                    chs.append(cur); cur = []
                cur.append(k)
                if k[-1] in ".?:" or (k[-1] == "," and len(cur) >= 2):
                    chs.append(cur); cur = []
                elif len(cur) >= 3:   # no se acaba un grupo en artículo o preposición
                    n = len(cur)
                    while n > 1 and cur[n - 1].lower() in COLGANTES:
                        n -= 1
                    if n == 1 and cur[0].lower() in COLGANTES:
                        continue
                    chs.append(cur[:n]); cur = cur[n:]
            if cur:
                chs.append(cur)
            j = 1   # una palabra suelta corta se une a la anterior si cabe
            while j < len(chs):
                if len(chs[j]) == 1 and len(" ".join(chs[j - 1] + chs[j])) <= max_letras + 4 and chs[j - 1][-1][-1] not in ".?:,":
                    chs[j - 1] += chs.pop(j)
                else:
                    j += 1
            a, b = self.ls(i), self.le(i)
            lo = self.le(i - 1) - 0.15 if i else 0
            hi = min(b + 0.2, self.ls(i + 1) - 0.1) if i + 1 < len(self.lines) else b + 0.2
            lw = [w for w in self.words if lo <= w["s"] <= hi]
            tt = self._token_times(toks, lw); p = 0
            for ch in chs:
                ts = [max(a, x[0]) for x in tt[p:p + len(ch)]]
                if p == 0:
                    ts[0] = a
                for q in range(1, len(ts)):
                    ts[q] = max(ts[q], ts[q - 1] + 0.06)
                out.append({"i": i, "ch": ch, "ts": ts, "fin": max(ts[-1] + 0.3, tt[p + len(ch) - 1][1])})
                p += len(ch)
        k = 0   # un grupo que duraría < 0,5 s se une al vecino de su misma frase
        while k < len(out):
            g0, sig = out[k], (out[k + 1]["ts"][0] if k + 1 < len(out) else self.total)
            vec = [v for v in (k - 1, k + 1) if 0 <= v < len(out) and out[v]["i"] == g0["i"]]
            vec = [v for v in vec if len(" ".join(g0["ch"] + out[v]["ch"])) <= max_letras + 4]
            vec.sort(key=lambda v: (out[min(v, k)]["ch"][-1][-1] in ".?:,", len(" ".join(out[v]["ch"]))))
            if sig - g0["ts"][0] < 0.58 and vec:
                a0, b0 = out[min(vec[0], k)], out[max(vec[0], k)]
                a0["ch"] += b0["ch"]; a0["ts"] += b0["ts"]; a0["fin"] = b0["fin"]; out.remove(b0); k = max(0, k - 1)
            else:
                k += 1
        for k, gr in enumerate(out):
            gr["ini"] = 0.0 if k == 0 else max(out[k - 1]["ts"][-1] + 0.2, gr["ts"][0] - 0.08)
        for k, gr in enumerate(out):
            sig = out[k + 1]["ini"] if k + 1 < len(out) else self.total - 0.05
            gr["out"] = sig if sig - gr["fin"] < 0.6 else gr["fin"] + 0.35
            d, u = gr["out"] - gr["ini"], gr["out"] - gr["ts"][-1]
            if d < 0.5 or u < 0.19:
                print(f"AVISO caption corto: {' '.join(gr['ch'])!r} {d:.2f} s en pantalla, última palabra {u:.2f} s")
        return out

    def subs(self, caps, hl):
        html, js = [], []
        hl = {self.norm(h) for h in hl}
        for k, gr in enumerate(self.grupos(caps)):
            ws = []
            for j, w in enumerate(gr["ch"]):
                col = AMARILLO if self.norm(w) in hl else CREMA
                ws.append(f'<span class="w" id="su-{k}-{j}" style="color:{APAGADA}">{w}</span>')
                js.append(f'tl.set("#su-{k}-{j}", {{ color: "{col}" }}, {round(max(0, gr["ts"][j] - 0.04) if k + j else 0, 3)});')
            if k:
                js.append(f'tl.fromTo("#sp-{k}", {{ scale: 0.86 }}, {{ scale: 1, duration: 0.14, ease: "back.out(2)" }}, {round(gr["ini"], 3)});')
            html.append(f'<div class="grp clip" id="su-{k}" data-start="{round(gr["ini"], 3)}" '
                        f'data-duration="{round(gr["out"] - gr["ini"], 3)}" data-track-index="0"><p id="sp-{k}">{" ".join(ws)}</p></div>')
        return f"""<template>
<style>
  {FUENTE}
  #root {{ position:absolute; inset:0; pointer-events:none; }}
  .grp {{ position:absolute; left:0; top:300px; width:1080px; height:180px; display:flex; align-items:center; justify-content:center; }}
  .grp p {{ margin:0; width:850px; text-align:center; font-family:'Archivo Black', sans-serif; font-weight:400; font-size:70px;
           line-height:1.16; text-transform:uppercase; letter-spacing:-0.015em; text-wrap:balance; }}
  .w {{ display:inline-block; margin:0 4px; }}
</style>
<div id="root" data-composition-id="subtitulos" data-width="1080" data-height="1920" data-duration="{self.total}">
{chr(10).join(html)}
</div>
<script>
(function () {{
const tl = gsap.timeline({{ paused: true }});
{chr(10).join(js)}
window.__timelines["subtitulos"] = tl;
}})();
</script>
</template>
"""

    # ---- index: el de la serie, sin música, sin three.js salvo usar_3d=True y con el fondo tinta
    def index(self, music_vol=0):
        h = super().index(0)
        h = "\n".join(l for l in h.split("\n") if 'id="musica"' not in l and (self.usar_3d or "three" not in l))
        return h.replace("#1B0B3A", TINTA)

    def entregar(self, mundo_html, caps, hl):
        self.cues()
        if not (self.out / "hyperframes.json").exists():
            (self.out / "hyperframes.json").write_text((HERE / "hyperframes.json").read_text(encoding="utf-8"), encoding="utf-8")
        if not (self.out / "meta.json").exists():
            n = self.out.parent.name
            (self.out / "meta.json").write_text(json.dumps({"id": n, "name": n}), encoding="utf-8")
        self.write(mundo_html, self.subs(caps, hl))
        print(f"barra: {60 - self.sobran} marcas en el vídeo, sobran {self.sobran}")
