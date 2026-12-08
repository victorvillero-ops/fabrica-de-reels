"""From built project to deliverables in one command (Hefesto runs it; Argos audits its output).

  python finalizar.py reels/reel-NN <nombre>        e.g.  reels/reel-11 reel-11-gta6-jason-lucia
  options (env):  WORKERS=2 (render workers; retries with 1 if a worker fails)  SIN_CONSTRUIR=1 (skip construir.py)

1. construir.py -> HyperFrames check (must say "Check passed") -> preflight video (stops on serious label problems)
2. render -q delivery -w WORKERS  ->  <reel>/<nombre>-raw.mp4   (retry with -w 1 on a worker failure)
3. two-pass loudnorm to -14.5 LUFS / -1.5 dBTP, video stream copied  ->  <reel>/<nombre>.mp4
4. phone copy  ->  <reel>/<nombre>-movil.mp4  (crf 25, 4.5 Mbit/s cap, under 30 MB)
5. frames of the final MP4 at the start and middle of every line  ->  <reel>/capturas/ + hoja-contactos.jpg
6. preflight cierre (size, duration, loudness, true peak, phone size)
Captures still have to be LOOKED AT (labels pointing at off-screen objects, ugly frames): the script only measures.
Audio is measured, not heard.
"""
import json, os, re, shutil, subprocess, sys, time
from pathlib import Path

HERE = Path(__file__).resolve().parent
_HF_CLAUDE = HERE.parents[2] / ".claude/skills/hyperframes/scripts/plugin-cli.mjs"
_HF_AGENTS = HERE.parents[2] / ".agents/skills/hyperframes/scripts/plugin-cli.mjs"
HF = _HF_CLAUDE if _HF_CLAUDE.exists() else _HF_AGENTS


def usar_ffmpeg_con_h264():
    """Pone delante en PATH un ffmpeg con libx264 si el primero no lo tiene (el de ~/.raea/bin no lo trae)."""
    def sirve(exe):
        if not exe:
            return False
        r = subprocess.run([exe, "-hide_banner", "-encoders"], capture_output=True, text=True, errors="replace")
        return "libx264" in r.stdout

    actual = os.environ.get("HYPERFRAMES_FFMPEG_PATH") or shutil.which("ffmpeg")
    if not sirve(actual):
        paquetes = Path(os.environ.get("LOCALAPPDATA", "")) / "Microsoft/WinGet/Packages"
        actual = next((str(p) for p in sorted(paquetes.glob("Gyan.FFmpeg*/*/bin/ffmpeg.exe"), reverse=True)
                       if sirve(str(p))), None)
        if not actual:
            sys.exit("FALLA: no hay ffmpeg con libx264 (winget install --id Gyan.FFmpeg -e).")
        print(f"ffmpeg con H.264: {actual}")
    # os.environ (no solo ENV): en Windows el ejecutable "ffmpeg" se busca con el PATH de este proceso
    os.environ["PATH"] = str(Path(actual).parent) + os.pathsep + os.environ["PATH"]
    os.environ["HYPERFRAMES_FFMPEG_PATH"] = actual


usar_ffmpeg_con_h264()
ENV = {**os.environ, "PYTHONIOENCODING": "utf-8", "DO_NOT_TRACK": "1"}


def run(cmd, cwd=None, check=True, quiet=False, todo=False):
    r = subprocess.run(cmd, cwd=cwd, env=ENV, capture_output=True, text=True, encoding="utf-8", errors="replace")
    out = (r.stdout or "") + (r.stderr or "")
    if not quiet:
        print("\n".join(out.strip().splitlines()[-6:]))
    if check and r.returncode != 0:
        sys.exit(f"FALLA: {' '.join(map(str, cmd))[:200]}")
    return r.returncode, out


def paso(n, txt):
    print(f"\n[{n}/6] {txt}", flush=True)


def loudnorm(src, dst, i=-14.5, tp=-1.5):
    _, out = run(["ffmpeg", "-nostats", "-i", str(src), "-af", f"loudnorm=I={i}:TP={tp}:LRA=11:print_format=json",
                  "-f", "null", "-"], quiet=True)
    d = json.loads(re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", out).group(0))
    af = (f"loudnorm=I={i}:TP={tp}:LRA=11:measured_I={d['input_i']}:measured_TP={d['input_tp']}:"
          f"measured_LRA={d['input_lra']}:measured_thresh={d['input_thresh']}:offset={d['target_offset']}:linear=true")
    run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(src), "-c:v", "copy", "-af", af, "-ar", "48000",
         "-c:a", "aac", "-b:a", "320k", "-movflags", "+faststart", str(dst)], quiet=True)
    print(f"sonoridad del render: {d['input_i']} LUFS, pico {d['input_tp']} dBTP -> normalizado a {i} LUFS / {tp} dBTP")


def main():
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    reel, nombre = Path(sys.argv[1]).resolve(), sys.argv[2].removesuffix(".mp4")
    video, t0 = reel / "video", time.time()
    raw, final, movil = reel / f"{nombre}-raw.mp4", reel / f"{nombre}.mp4", reel / f"{nombre}-movil.mp4"

    paso(1, "construir, check y preflight de vídeo")
    if os.environ.get("SIN_CONSTRUIR") != "1":
        run([sys.executable, "fuente/construir.py"], cwd=video)
    _, out = run(["node", str(HF), "check"], cwd=video, check=False)
    if "Check passed" not in out:
        sys.exit("FALLA: el check de HyperFrames no pasa; corrige y vuelve a ejecutar.")
    code, _ = run([sys.executable, str(HERE / "preflight.py"), "video", str(reel)], check=False, todo=True)
    if code:
        sys.exit("FALLA: preflight de vídeo con problemas graves (arriba).")

    paso(2, "render")
    workers = os.environ.get("WORKERS", "2")
    for w in (workers, "1") if workers != "1" else ("1",):
        t = time.time()
        code, out = run(["node", str(HF), "render", "-q", "delivery", "-w", w, "-o", str(raw)], cwd=video, check=False)
        if code == 0 and raw.exists() and "Capture failed" not in out:
            print(f"render con {w} workers: {time.time() - t:.0f} s")
            break
        print(f"el render con {w} workers falló; reintento con 1" if w != "1" else "")
    else:
        sys.exit("FALLA: el render no terminó (ni con 1 worker).")

    paso(3, "sonoridad")
    loudnorm(raw, final)
    raw.unlink()

    paso(4, "copia para el móvil")
    run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(final), "-c:v", "libx264", "-crf", "25", "-maxrate", "4.5M",
         "-bufsize", "9M", "-preset", "slow", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", str(movil)], quiet=True)
    print(f"{movil.name}: {movil.stat().st_size / 1e6:.1f} MB")

    paso(5, "capturas del MP4 final")
    cap = reel / "capturas"
    cap.mkdir(exist_ok=True)
    for old in cap.glob("*.png"):
        old.unlink()
    lines = json.loads((video / "fuente" / "tiempos.json").read_text(encoding="utf-8"))["lines"]
    ts = sorted({round(x, 2) for l in lines for x in (l["start"] + 0.5, (l["start"] + l["end"]) / 2, l["end"] - 0.1)})
    for k, t in enumerate(ts):
        run(["ffmpeg", "-y", "-loglevel", "error", "-ss", f"{t}", "-i", str(final), "-frames:v", "1",
             str(cap / f"c{k:02d}.png")], quiet=True)
    (cap / "tiempos.txt").write_text("\n".join(f"c{k:02d}.png  t={t:.2f} s" for k, t in enumerate(ts)), encoding="utf-8")
    cols = 6
    run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(cap / "c%02d.png"),
         "-vf", f"scale=270:480,tile={cols}x{-(-len(ts) // cols)}:padding=6:color=0x1B0B3A", "-frames:v", "1",
         "-q:v", "3", str(cap / "hoja-contactos.jpg")], check=False, quiet=True)
    print(f"{len(ts)} capturas en {cap} (tiempos.txt) + hoja-contactos.jpg (míralas: el script solo mide)")

    paso(6, "preflight de cierre")
    code, _ = run([sys.executable, str(HERE / "preflight.py"), "cierre", str(reel), str(final)], check=False, todo=True)
    print(f"\nTotal: {(time.time() - t0) / 60:.1f} min · {final}")
    sys.exit(code)


main()
