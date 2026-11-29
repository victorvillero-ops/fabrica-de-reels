"""Preflight checks every agent runs before handing work on. Exit code 0 = OK, 1 = something must be fixed.

  python preflight.py voz    reels/reel-NN            # Eco, after joining the voice (and before, for the autotest)
  python preflight.py video  reels/reel-NN [paso]     # Hefesto, after construir.py and before rendering
  python preflight.py cierre reels/reel-NN <final.mp4> # finalizar.py runs it; Argos audits its numbers

voz    - Parakeet autotest (prueba_transcripcion.wav must come back with the right text), the script passes
         revisar_guion_voz.py, every line has a take that passed (informe.jsonl, non-empty transcription),
         voz-final.wav / tiempos.json / palabras.json exist and match, and the copies in video/ are identical.
video  - measures every .tag and .big in compositions/mundo.html in headless Chrome, frame by frame
         (medir_etiquetas.mjs). Fails on text under 24 px, boxes >10 px into the caption band (y 300-490),
         below y 1248, outside the frame, or two visible boxes overlapping 30x30 px or more; text of 24-31 px
         and near-touches are printed as warnings.
cierre - 1080x1920, duration = tiempos.json total, -15.5..-13.5 LUFS, true peak <= -1 dBTP,
         phone copy (<name>-movil.mp4) under 30 MB with the same loudness.
Run with PYTHONIOENCODING=utf-8. Any Python works (no VoiceStudio packages needed).
"""
import difflib, json, re, subprocess, sys, unicodedata
from pathlib import Path

HERE = Path(__file__).resolve().parent
TJS = HERE / "transcribe.js"
PRUEBA_WAV = HERE / "prueba_transcripcion.wav"
PRUEBA_TXT = "Lucía empieza GTA seis en la cárcel, por intentar atracar una tienda de préstamos."
LUFS_MIN, LUFS_MAX, TP_MAX, MOVIL_MB = -15.5, -13.5, -1.0, 30


def _words(s):
    s = unicodedata.normalize("NFD", s.lower())
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    s = re.sub(r"\b6\b", "seis", s)
    return re.sub(r"[^a-z0-9 ]", " ", s).split()


def autotest_transcripcion(tjs=TJS):
    """Transcribes a known take with Parakeet. Returns (ok, message). Takes ~5-10 s."""
    tjs = Path(tjs).resolve()
    if not tjs.exists():
        return False, f"AUTOTEST FALLA: no existe {tjs}"
    raw = Path(PRUEBA_WAV).with_suffix(".f32")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(PRUEBA_WAV), "-ac", "1", "-ar", "16000", "-f", "f32le",
                    str(raw)], check=True)
    r = subprocess.run(["node", str(tjs), str(raw)], capture_output=True, text=True, encoding="utf-8",
                       errors="replace", cwd=str(HERE.parent))
    raw.unlink(missing_ok=True)
    m = re.search(r"TEXTO: (.*)", r.stdout)
    if not m or not m.group(1).strip():
        return False, f"AUTOTEST FALLA: Parakeet no devolvió texto.\n{(r.stderr or r.stdout)[-600:]}"
    sc = difflib.SequenceMatcher(None, _words(PRUEBA_TXT), _words(m.group(1))).ratio()
    if sc < 0.9:
        return False, f"AUTOTEST FALLA: texto {sc:.2f} < 0.90 · oído: {m.group(1).strip()}"
    return True, f"Autotest de transcripción OK ({sc:.2f})"


class Informe:
    def __init__(self, fase):
        self.fase, self.err, self.ok = fase, [], []

    def check(self, cond, bien, mal):
        (self.ok if cond else self.err).append(bien if cond else mal)
        return cond

    def fin(self):
        print(f"\n== preflight {self.fase} ==")
        for x in self.ok:
            print(f"  OK     {x}")
        for x in self.err:
            print(f"  FALLA  {x}")
        print(f"== {'PASA' if not self.err else f'NO PASA ({len(self.err)} fallos)'} ==")
        return 0 if not self.err else 1


def fase_voz(reel):
    inf, voz, vid = Informe("voz"), reel / "voz", reel / "video"
    ok, msg = autotest_transcripcion()
    inf.check(ok, msg, msg)
    frases = voz / "frases.txt"
    if not inf.check(frases.exists(), "frases.txt existe", f"falta {frases}"):
        return inf.fin()
    lines = [l.strip() for l in frases.read_text(encoding="utf-8").splitlines() if l.strip()]
    r = subprocess.run([sys.executable, str(HERE / "revisar_guion_voz.py"), str(frases)], capture_output=True,
                       text=True, encoding="utf-8", errors="replace", env={**__import__("os").environ, "PYTHONIOENCODING": "utf-8"})
    last = (r.stdout.strip().splitlines() or ["?"])[-1]
    inf.check(r.returncode == 0, f"guion: {last}", f"revisar_guion_voz.py: {last}")
    rep = voz / "frases" / "informe.jsonl"
    recs = {}
    if rep.exists():
        for l in rep.read_text(encoding="utf-8").splitlines():
            if l.strip():
                d = json.loads(l)
                recs[d["i"]] = d          # the last record of a line wins (regenerations append)
    malas = [i for i in range(len(lines)) if i not in recs or not recs[i].get("pass") or not recs[i].get("heard")]
    faltan = [i for i in range(len(lines)) if not (voz / "frases" / f"f{i:03d}.wav").exists()]
    inf.check(not malas and not faltan, f"{len(lines)} líneas con toma aprobada y transcripción no vacía",
              f"líneas sin toma aprobada: {malas or '-'} · sin fNNN.wav: {faltan or '-'}")
    tj, pj, wav = voz / "tiempos.json", voz / "palabras.json", voz / "voz-final.wav"
    if inf.check(tj.exists() and pj.exists() and wav.exists(), "voz-final.wav, tiempos.json y palabras.json existen",
                 "falta voz-final.wav, tiempos.json o palabras.json"):
        t = json.loads(tj.read_text(encoding="utf-8"))
        inf.check(len(t.get("lines", [])) == len(lines), f"tiempos.json: {len(lines)} líneas, total {t.get('total')} s",
                  f"tiempos.json tiene {len(t.get('lines', []))} líneas y el guion {len(lines)}")
        p = json.loads(pj.read_text(encoding="utf-8"))
        n = len(p) if isinstance(p, list) else sum(len(s.get("words", [])) for s in p.get("segments", []))
        inf.check(n > 0, f"palabras.json: {n} palabras", "palabras.json está vacío")
        for src, dst in ((wav, vid / "assets" / "audio" / "voz.wav"), (tj, vid / "fuente" / "tiempos.json"),
                         (pj, vid / "fuente" / "palabras.json")):
            inf.check(dst.exists() and dst.read_bytes() == src.read_bytes(), f"copia al vídeo al día: {dst.name}",
                      f"{dst.relative_to(reel)} falta o no coincide con voz/{src.name}")
    return inf.fin()


def fase_video(reel, paso=0.2):
    inf = Informe("video")
    mundo = reel / "video" / "compositions" / "mundo.html"
    if not inf.check(mundo.exists(), "mundo.html existe", f"falta {mundo} (ejecuta construir.py)"):
        return inf.fin()
    r = subprocess.run(["node", str(HERE / "medir_etiquetas.mjs"), str(mundo), str(paso)], capture_output=True,
                       text=True, encoding="utf-8", errors="replace")
    try:
        d = json.loads(r.stdout)
    except json.JSONDecodeError:
        inf.check(False, "", f"medir_etiquetas.mjs no terminó: {(r.stderr or r.stdout)[-800:]}")
        return inf.fin()
    print(f"Medidos {d['frames']} fotogramas (cada {paso} s) y {d['elementos']} elementos .tag/.big")
    graves = [h for h in d["hallazgos"] if h["grave"]]
    inf.check(not graves, "etiquetas: nada < 24 px, sin solapes, fuera de la banda, del borde y de la zona inferior",
              f"{len(graves)} problemas graves de etiquetas (abajo)")
    for h in sorted(d["hallazgos"], key=lambda h: (not h["grave"], h["t0"])):
        print(f"  {'FALLA' if h['grave'] else 'aviso'}  {h['t0']:.1f}–{h['t1']:.1f} s  {h['tipo']}: {h['detalle']}")
    if len(graves) < len(d["hallazgos"]):
        print("  (los avisos no bloquean: texto de 24–31 px o roces de menos de 30 px; corrígelos si cuesta menos que un render)")
    return inf.fin()


def _loud(mp4):
    out = subprocess.run(["ffmpeg", "-nostats", "-i", str(mp4), "-af", "ebur128=peak=true", "-f", "null", "-"],
                         capture_output=True, text=True, encoding="utf-8", errors="replace").stderr
    i = re.findall(r"I:\s+(-?[\d.]+) LUFS", out)
    p = re.findall(r"Peak:\s+(-?[\d.]+|-inf) dBFS", out)
    return float(i[-1]), float(p[-1])


def _probe(mp4):
    out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
                          "stream=width,height:format=duration", "-of", "json", str(mp4)],
                         capture_output=True, text=True).stdout
    d = json.loads(out)
    return d["streams"][0]["width"], d["streams"][0]["height"], float(d["format"]["duration"])


def fase_cierre(reel, mp4):
    inf = Informe("cierre")
    mp4 = Path(mp4)
    if not mp4.is_absolute():
        mp4 = (reel / mp4) if (reel / mp4).exists() else mp4.resolve()
    if not inf.check(mp4.exists(), f"{mp4.name} existe", f"falta {mp4}"):
        return inf.fin()
    total = json.loads((reel / "video" / "fuente" / "tiempos.json").read_text(encoding="utf-8"))["total"]
    movil = mp4.with_name(mp4.stem + "-movil.mp4")
    for f in (mp4, movil):
        if f == movil and not inf.check(f.exists(), f"{f.name} existe", f"falta {f.name}"):
            continue
        w, h, dur = _probe(f)
        lufs, tp = _loud(f)
        mb = f.stat().st_size / 1e6
        inf.check((w, h) == (1080, 1920), f"{f.name}: {w}x{h}", f"{f.name}: {w}x{h} (debe ser 1080x1920)")
        inf.check(abs(dur - total) < 0.3, f"{f.name}: {dur:.2f} s (voz {total:.2f} s)",
                  f"{f.name}: dura {dur:.2f} s y la voz {total:.2f} s")
        inf.check(LUFS_MIN <= lufs <= LUFS_MAX and tp <= TP_MAX, f"{f.name}: {lufs:.1f} LUFS, pico real {tp:.1f} dBTP",
                  f"{f.name}: {lufs:.1f} LUFS, pico {tp:.1f} dBTP (objetivo {LUFS_MIN}..{LUFS_MAX} LUFS, ≤ {TP_MAX} dBTP)")
        if f == movil:
            inf.check(mb < MOVIL_MB, f"{f.name}: {mb:.1f} MB", f"{f.name}: {mb:.1f} MB (debe ser < {MOVIL_MB} MB)")
        else:
            print(f"{f.name}: {mb:.1f} MB")
    return inf.fin()


if __name__ == "__main__":
    if len(sys.argv) < 3 or sys.argv[1] not in ("voz", "video", "cierre", "autotest"):
        print(__doc__)
        sys.exit(2)
    fase, reel = sys.argv[1], Path(sys.argv[2]).resolve()
    if fase == "autotest":
        ok, msg = autotest_transcripcion()
        print(msg)
        sys.exit(0 if ok else 1)
    if fase == "voz":
        sys.exit(fase_voz(reel))
    if fase == "video":
        sys.exit(fase_video(reel, float(sys.argv[3]) if len(sys.argv) > 3 else 0.2))
    if len(sys.argv) < 4:
        sys.exit("cierre necesita el MP4 final")
    sys.exit(fase_cierre(reel, sys.argv[3]))
