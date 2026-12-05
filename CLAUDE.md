# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this workspace is

Not a single app: a Windows 11 workspace for producing **Spanish-language vertical reels** (1080×1920) with AI voices and code-rendered video. The user writes in Spanish; reply in Spanish.

| Path | What it is |
|---|---|
| `reels/reel-NN/` | one reel each: `voz/` (voice), `video/` (HyperFrames project), final `.mp4` files next to them |
| `reels/serie/` | shared code for the GTA 6 series (reels 03–08) and `herramientas/` (voice verification helpers, `preflight.py`, `finalizar.py`) |
| `reels/serie-dato/` | shared builder for the «undatoenunminuto» data-reel series (reels 20–25+): `dato.py` (`Dato`), `ayudas.js` (2D), `ayudas3d.js` (Three.js r149), `medir_captions.mjs` — read `reels/serie-dato/LEEME.md` |
| `investigacion-voz/informe-voicestudio.md` | empirical rules for VoiceStudio Spanish pronunciation, pauses and script formatting |
| `lemo-opuscar/` | separate cloned project with its own `CLAUDE.md` — read that when working inside it |
| `.claude/skills/` | junction to `D:\Skills y Modelos Locales\Skills\` — the active skills (HyperFrames, earshot, real-sound, GSAP core, viral/reel skills…). `.agents/skills/` is an identical junction (see `skills-lock.json`) |
| `.agents/plugins/content-machine/`, `AGENTS.md` | Antigravity mirror of `.claude/agents/` and `CLAUDE.md`; keep both agent sets aligned when updating rules |
| `D:\Skills y Modelos Locales\Skills-aparcadas\` | 16 skills parked on 2026-11-27 to cut startup tokens: web (impeccable, design-taste-frontend, animate, gsap-react, gsap-frameworks, gsap-scrolltrigger, copywriting), Obsidian/second-brain (obsidian-*, json-canvas, second-brain*) and remotion-best-practices. Not deleted: move a folder back into `Skills\` to reactivate it (next session), or read its `SKILL.md` directly for one-off use |
| `historical-assets/<project>/` | archive photos for long-form history videos (YouTube channel, horizontal ≤12 min), made by the `historical-image-researcher` skill (Commons/NARA/LoC, copyright engine). Only `assets-aprobados.json` may reach the edit. Reusable approved assets: `historical-assets/biblioteca/` (always pass `HIR_BIBLIOTECA="D:/Antigravity/CONTENT MACHINE MIGRATED/historical-assets/biblioteca"` to `hir.py biblioteca buscar|exportar|agregar`). Episodes start from `~/lemo-my-styles/expediente-aereo/plantilla-episodio/` with `BRIEF-EPISODIO-TIPO.md`; run each episode in a fresh session (long sessions re-read their whole history every turn). Style for these episodes: the user's Lemo style **Expediente Aéreo** (`~/lemo-my-styles/expediente-aereo/`, approved 2026-11-27) |
| `D:\Skills y Modelos Locales\mapcast\` | animated maps engine (MIT, github.com/21prnv/mapcast) forked on branch `expediente`: dark case-file basemap, routes, points, Spanish labels for Sombra Bélica. Use through the `mapcast` skill (CLI only; its MCP server is not registered). Sample: `historical-assets/mapcast-muestra/` |
| `package.json` | only `matter-js`; no scripts |

External tools live outside the repo: VoiceStudio (CLI `voicestudio`), the voice repository `D:\Skills y Modelos Locales\Voces\` (read its `LEEME - Repositorio de voces.md`), OpenWhispr at `D:\openwhispr-dev` (its Parakeet model is used for transcription checks), yt-dlp, Obsidian, ComfyUI, ffmpeg.

## Agent team (`.claude/agents/`)

The user named the team after Greek mythology and refers to agents by these names:

| Agent | Role |
|---|---|
| `hermes` | research + content strategy: sourced fact table (`voz/datos.md`, two sources per figure), ideas, trends, hooks, reel scripts, captions, calendars; research-only briefs too |
| `eco` | voice and all sound: VoiceStudio voiceovers and clones with verification; chooses music/SFX and delivers a cue list |
| `hefesto` | video production: HyperFrames, GTA series builder, Lemo-Opuscar, onetake, Motion Canvas, Manim; places Eco's sound, never picks it |
| `argos` | the only independent check: fact gate on `datos.md` before the voice, final review of deliverables (audits the makers' measurements instead of redoing them) |
| `prometeo` | finding, reviewing and installing skills/tools (installs only with approval) |
| `talos` | mechanical runner on Haiku: `finalizar.py`, preflight, HyperFrames check/snapshot/render, copying voice files (step 5), accent/word-timing runs, ffprobe/loudness, phone copies. Runs and reports; never edits source or decides fixes |

Typical reel chain: hermes → argos (fact gate) → eco → hefesto (build until `check` + `preflight video` pass) → talos (`finalizar.py`) → argos (final review, looks at the captures). If Talos reports a failure, send it back to Hefesto/Eco; never ask Talos to fix it.

Each agent's frontmatter has a `tools:` whitelist (only what it uses, so it does not load the ~600 connector tools) and `model:` (`sonnet` for hefesto, eco, argos, prometeo; `haiku` for talos; hermes inherits Opus). Hefesto moved to Sonnet on 2026-11-28 (it was ~23 % of the week's tokens on Opus). For design-heavy Hefesto work — a new series look, a new style, the first episode of a format — the orchestrator may pass `model: "opus"` on that one Agent call, or write the visual design itself in the brief; routine reels, fixes and render iterations stay on Sonnet. Haiku was judged unsuitable for the other agents: Argos (independent fact and quality judgement), Eco (deciding which takes to regenerate), Prometeo (security review of code) and Hermes (research and writing) need the stronger models. Keep that when editing agents. **Phase 1 of the 2026-11-27 optimisation**; the full pre-change state is backed up as **SISTEMA MK1** in `D:\El Claudio\Backups\SISTEMA MK1\` (see its `RESTAURAR.md`; git tag `sistema-mk1`).

Parked agents in `.claude/agentes-archivados/` (not loaded; move back into `agents/` to reactivate): `dedalo` (web/UI), `mnemosine` (Obsidian, office documents), the five `impeccable-*` (in `impeccable/`). Reactivating dedalo also needs the web skills back from `Skills-aparcadas`. The impeccable hooks were removed from `.claude/settings.local.json`.

`atenea` (research) was merged into `hermes` on 2026-11-27 after a team review: in all 5 past briefs they ran back to back. Her old definition is kept in `.claude/agentes-archivados/atenea.md` (not loaded). If the user says "Atenea", use `hermes` in research-only mode.

## Reel pipeline (how a reel is made)

1. **Script** → `reels/reel-NN/voz/frases.txt`, one spoken line per row (numbers may be digits; checks expand them to Spanish words). It must pass `reels/serie/herramientas/revisar_guion_voz.py`:
   - no lone lines of 1–3 words;
   - spelled letters separated by "...";
   - foreign words inside a sentence;
   - nothing over 30 words.
   The reasons are in `investigacion-voz/informe-voicestudio.md`.
2. **Voice, line by line** — `reels/serie/herramientas/generar_frases.py frases.txt <voice> frases [transcribe.js]` (the shared generator; older reels keep their own copies). It first runs a Parakeet autotest and stops if the transcription comes back empty (a relative `transcribe.js` path once wasted a whole run):
   - calls `voicestudio speak` with several seeds (`SEEDS`/`EXTRA` env);
   - checks each take for text (Parakeet ≥0.97), accent (≤0.001), speaking rate (±20 %) and stray pauses (`calidad_voz.py`);
   - resumes past existing `frases/fNNN.wav`; `ONLY=… REHACER=1` regenerates lines with untried seeds.
   Then run `revisar_voz.py frases frases.txt`. It measures the accent of short lines with their neighbours, prints what to regenerate and lists the lines to listen to.
3. **Join** — `voz/unir_frases.py` trims silences, places lines with gaps (longer at the line indices in `SCENE_STARTS`), writes `voz-final.wav` and `tiempos.json` (line windows). Edit `SCENE_STARTS` and the tail (`total = t + X`) per reel.
4. **Accent + word timings** — run with VoiceStudio's Python (`$APPDATA/VoiceStudio/runtime/project/.venv/Scripts/python.exe`): `herramientas/acento.py <wavs>` (en-probability must stay ≲0.001) and `herramientas/transcribir_palabras.py voz-final.wav palabras.json`.
5. **Copy into the video project**: `voz-final.wav` → `video/assets/audio/voz.wav`; `tiempos.json` and `palabras.json` → `video/fuente/`.
6. **Build** — `video/fuente/construir.py` generates `index.html`, `compositions/mundo.html` and `compositions/subtitulos.html`. Never hand-edit those generated files; change `construir.py` (or `reels/serie/`) and rebuild.
7. **Check, snapshot, render, verify** (below), then make a phone copy under 30 MB. For the GTA series this is one command: `finalizar.py` (below).

**Preflight** (`reels/serie/herramientas/preflight.py`, exit code 1 = fix before handing on): `voz reels/reel-NN` after step 5 (Eco), `video reels/reel-NN` after step 6 (Hefesto; measures every `.tag`/`.big`/`#cnt` frame by frame in the headless Chrome HyperFrames already downloaded, ~15 s), `cierre reels/reel-NN <final.mp4>` (size, duration, −15.5…−13.5 LUFS, true peak ≤ −1 dBTP, phone copy < 30 MB).

### The GTA series builder (`reels/serie/`)

- `serie.py` → `Reel(fuente)` loads `tiempos.json`/`palabras.json`. `R.ls(i)`/`R.le(i)` = line start/end; `R.wt(i, token, alias, nth)` = time a word is spoken in line *i* (aliases cover how Whisper spelled it, e.g. `"3"` for "tres"); `R.sfx(t, file, vol)` queues a sound; `R.mundo(...)` wraps the three.js world; `R.subs(CAPS, HL)` makes uppercase captions (a `None` caption is skipped); `R.write()` writes all three files and assigns audio lanes.
- `mundo_base.js` (renderer, camera, sunset sky, sea, skyline, palms) and `ayudas.js` (`camAt` camera keys, `pin()` labels projected from 3D, `win()` fade windows, `grow()`) are inlined into every reel's `mundo.html`. Editing them changes every reel on its next rebuild.
- Animation is driven by one GSAP proxy tween that calls `render(clock.t)`; everything must be a pure function of time (HyperFrames seeks frames).
- `pin()` clamps labels to x 200–880, y 690–1230 so they never sit in the caption band (y 300–480) or under platform UI (below ~1248).

## Commands

Run HyperFrames through the skill's CLI, from the reel's `video/` folder:

```bash
HF="/d/Antigravity/CONTENT MACHINE MIGRATED/.claude/skills/hyperframes/scripts/plugin-cli.mjs"
cd reels/reel-05/video
PYTHONIOENCODING=utf-8 python fuente/construir.py        # rebuild generated HTML
node "$HF" check                                          # must end "Check passed" (0 errors)
node "$HF" snapshot --at 9,19,29,39                       # contact sheet in .hyperframes/artifacts/snapshots/<id>/
node "$HF" render -q delivery -w 2 -o "../reel-05-nombre.mp4"  # ~2 min for 45 s; default workers can fail with a write error
```

All of render → loudness → phone copy → captures → checks, in one command (from the workspace root, ~3–4 min):

```bash
PYTHONIOENCODING=utf-8 python reels/serie/herramientas/finalizar.py reels/reel-11 reel-11-gta6-jason-lucia
```

It runs construir.py + check + `preflight video`, renders with 2 workers (retries with 1), normalizes to −14.5 LUFS / −1.5 dBTP in two passes (video stream copied), writes `<nombre>-movil.mp4`, captures of the final MP4 at the start, middle and end of every line in `capturas/` (+ `hoja-contactos.jpg`, `tiempos.txt`) and runs `preflight cierre`. The captures still have to be looked at.

Manual phone copy and loudness:

```bash
ffmpeg -y -i in.mp4 -c:v libx264 -crf 25 -maxrate 4.5M -bufsize 9M -preset slow -c:a aac -b:a 160k -movflags +faststart in-movil.mp4
ffmpeg -nostats -i in.mp4 -af ebur128=peak=true -f null - 2>&1 | grep -E "I:|Peak:"   # reels sit around -14/-15 LUFS
```

SFX come from `earshot make --sound <name> -o file.wav` (reuse the WAVs already in earlier reels' `video/assets/audio/` when they fit).

## Code graph (graphify)

`graphify-out/` holds a knowledge graph of the files the whitelist `.gitignore` shares (agents, `reels/serie/`, each reel's `construir.py`, guides) — not media, renders, skills or `lemo-opuscar/`. Built AST-only with the `graphify` CLI (no LLM, no tokens). Set `GRAPHIFY_NO_CTA=1` to hide its Cloud ad.

- When `graphify-out/graph.json` exists, run `graphify query "<question>"` before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for lines the graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships, `graphify explain "<concept>"` for one concept, and `graphify section "<heading>"` for a Markdown section.
- Read `graphify-out/GRAPH_REPORT.md` only for broad architecture review or when query/path/explain are not enough.
- After modifying code, run `graphify update .` from the workspace root to keep the graph current (free).
- Files outside the graph (scripts `frases.txt`, `datos.md`, timings, captures) are still read directly.
- Do not run `/graphify` semantic extraction on docs/media folders without asking: it dispatches many subagents.

## Expectations the user has stated

- **Verify voices properly**: transcription match *and* accent score per line; the user rejects "Spanglish" voices by ear. VoiceStudio's default seed (42) gives an English accent — always pass `--seed`.
- **After every render, take captures** of the final MP4 and fix any label/graphic overlapping captions or edges, then re-render.
- Send deliverables to the user's phone (copy < 30 MB). Audio is measured, not heard — say so.
- Cloned voices (e.g. "Clon MK1"): only from a voice the user owns or has permission for; keep the real recording as reference (locking replaces it with a generated take and lowers similarity); verify with `herramientas/similitud.py` (SpeechBrain ECAPA vs held-out stretches of the source).
- Telemetry: keep HyperFrames telemetry off and never send feedback/usage reports from tools; run `npx skills` with `DO_NOT_TRACK=1 DISABLE_TELEMETRY=1`.
- Before installing a skill or tool, review its code/licence for paid APIs, network calls and telemetry, and tell the user what it needs.

## Windows gotchas

- Console encoding is cp1252: set `PYTHONIOENCODING=utf-8` when Python prints Spanish/Chinese text, and open files with `encoding="utf-8"`.
- `python3` is the Microsoft Store stub here; use `python` (3.13 default, 3.12 via `py -3.12`).
- Paths contain spaces (`D:\Antigravity\CONTENT MACHINE MIGRATED`, `D:\Skills y Modelos Locales`): always quote them. In heredocs passed to Python, use forward slashes to avoid stray `\r`/escape issues.
- Some tools install to `D:\Skills y Modelos Locales\` by user preference (yt-dlp, Obsidian, MiKTeX, manimgl venv, ClaudeAnimationBase, motion-canvas); prefer that location for new programs.
