# Base visual de «undatoenunminuto» (reels 17, 18, 19…)

Lo común vive aquí; lo propio de cada reel, en `reel-NN/video/fuente/` (`construir.py` + `escenas.js`). No se toca `reels/serie/`
(solo se hereda `Reel`). Cambiar algo aquí afecta a todos los reels al reconstruir. Nunca se editan a mano `index.html` ni `compositions/`.

| Fichero | Qué es |
|---|---|
| `dato.py` | `Dato(fuente, acento, usar_3d=False)`: CSS, captions, barra, sonido, index (`violeta` añadido) |
| `ayudas.js` | dibujo en canvas 2D y helpers, todo función pura de `t` |
| `ayudas3d.js` | escena 3D Three.js r149 (`fondo3d`, `renderer`, `scene`, `cam`, `LIGHTS`, `camAt`, `pin3d`, `mat`, `riseIn`, `shadowDisc`) |
| `medir_captions.mjs` | mide cada grupo de caption (tamaño, banda, duración) |
| `fuentes/archivo-black-400.woff2` | Archivo Black (OFL), la misma que HyperFrames trae incluida; va incrustada en base64 |
| `hyperframes.json` | se copia al proyecto si falta |

## construir.py mínimo

```python
sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "serie-dato"))
from dato import Dato
R = Dato(Path(__file__).parent, "azul")            # coral (17) · azul (18) · turquesa (19)
w = R.wt
K = {"l0": R.ls(0), "unas": w(0, "uñas"), ...}     # tiempos; K.end lo añade la base
TEXTOS = '<div class="big" id="t-x" style="top:560px;font-size:150px">CASI <span class="am">4 cm</span></div>'
R.entregar(R.mundo(TEXTOS, (R.fuente / "escenas.js").read_text(encoding="utf-8"), K, t_sobran=w(8, "...")), CAPS, HL)
```

- `R.mundo(textos, escenas_js, K, t_sobran, css="")`: `escenas_js` define `function dibujar(t)`; `fondo(t)` y `barra(t)` los pinta la base.
- `R.mundo3d(textos, escenas_js, K, t_sobran, css="")` (con `Dato(fuente, acento, usar_3d=True)`): carga Three.js r149 en `index.html`, separa fondo 2D (`#fondo`), WebGL (`#gl`, recortado bajo la banda de captions) y HUD/barra (`#lienzo`); `escenas_js` define `dibujar(t)` (y opcionalmente `dibujarFondo(t)`). Usa `camAt`, `pin3d`, `mat`, `riseIn`, `shadowDisc`, `LIGHTS` de `ayudas3d.js`.
- `R.entregar(html, CAPS, HL)`: pone `cues.json` tal cual, escribe los tres HTML. `CAPS`: una línea por frase; `HL`: palabras en amarillo.
- `R.sobran`: segundos que faltan hasta 60 (entero hacia abajo). «TE SOBRAN N s» se omite si N < 1. La marca k se enciende en el segundo k.
- Captions: el grupo entra entero (palabra no dicha, apagada; dicha, crema o amarilla). No acaba en artículo ni preposición; si duraría < 0,5 s se une al vecino.

## ayudas.js

`g` contexto 1080×1920 · `C` paleta (`tinta tinta2 tinta3 crema cremaO amarillo amarilloO acento`) · `clamp01 lerp eo eio eb` (curvas) ·
`paso(t,a,d,curva)` 0→1 · `win(t,a,b,f)` ventana · `pulso(t,a,d)` ida y vuelta · `golpe(t,a)` sacudida · `azar(n)` fijo ·
`mezcla(c1,c2,u)` `oscuro(c,u)` · `entre(a,b,u)` y `poses([[t,pose,d,curva],…])(t)` **transforman** un objeto (pose = números y colores `#rrggbb`) ·
`rr` `bloque` (tecla con canto) `disco` `cifra` (texto-objeto) · `rotulo(id,t,a,b,{cero,dx,dy})` muestra un `.big/.tag` ·
`cortina(t,t0,d,color)` transición diagonal (solo si no se puede transformar).

## Ritmo y animación (aprobado por el usuario con el reel 26, 2026-12)

Es el nivel por defecto de los próximos reels. Ejemplo vivo: `reels/reel-26/video/fuente/` (`construir.py` + `escenas.js`).

- **Un objeto protagonista** grande que se transforma (pose, zoom, corte, capas) y sigue en pantalla entre escenas.
- **Un evento visual nuevo cada ~0,7 s** (nunca más de 1,5 s sin uno): chip, anillo que pulsa, símbolo, objeto que entra o cambio de pose.
- **Un concepto = un color fijo + un chip** en mayúsculas (texto tinta, línea guía al detalle). Solo la paleta de `dato.py`.
- **7–8 escenas** de 3–10 s con cambio de fondo, unidas por `cortina()` diagonal violeta/azul de ~0,24 s con whoosh.
- Subtítulo palabra por palabra con la palabra clave en color.
- Guion: pregunta cotidiana → «lo raro es que…» → 4–5 pasos del mecanismo → pregunta binaria → «Síguenos para más videos educativos.» (~110 palabras, ~43 s).
- Cierre: «+ Seguir» que el protagonista pulsa → «Siguiendo», anillo y partículas, y vuelta a la pose del fotograma 0.
- Sin música; whoosh en cada cortina y pop en cada chip.

**Voz:** Clon MK1, seeds `21,14,3,8,29` (`EXTRA=35,47,56,64,77`). Revisar los huecos entre frases en `voz-final.wav`
(en el reel 26 una toma traía un golpe tras 0,3 s de silencio; se silencia con `TAIL_MUTE` en `reels/reel-26/voz/unir_frases.py`).

## Reglas

1. Objeto desde y ≈ 510 hasta **sangre en 1920**; nada importante bajo 1248; nada del objeto por encima de 505 (banda 300–480).
2. Todo rótulo es `.big`, `.tag` o `#cnt` (preflight los mide) y va en un **hueco propio** (pantalla, papel, zona reservada), no sobre el objeto.
   `cifra()` solo para texto que forma parte del objeto (cifras de teclas, marcas de una regla).
3. Fotograma 0 = pose final del vídeo (bucle). La animación de reposo empieza tras 0,2 s y acaba antes del final.
4. Los DOM quedan por encima del canvas: termina un `rotulo` antes de que otro objeto ocupe su hueco.
5. Objetos que entran por la izquierda/derecha: `eo`, no `eb` (el rebote los saca del cuadro); bloques a sangre: alto de sobra (≥ 1500).
6. Comprobar: `check`, `preflight.py video`, `node reels/serie-dato/medir_captions.mjs <subtitulos.html>` y mirar capturas (inicio, medio, fin y cambios de escena).
7. Rótulos hasta ~850 px de ancho (avisos de zona segura de TikTok/Shorts).
