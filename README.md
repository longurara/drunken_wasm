# drunken_wasm

WebAssembly / WebGPU port of **PUKEY GODDESS SHOT TRICK** (Drunken Goddess Reflux).

Ported by Hikari ([@longurara](https://github.com/longurara)).

## What is in this repository

- `UEWASM/` — the WASM runtime used by the port (lifted x86-64 → WebAssembly, WebGPU backend, HLE shims for
  XAudio2 / Media Foundation, save and file-system shims). Tracked as a gitlink to its own repository.
- `scripts/` — build scripts (`uewbuild`, `rebuild-fast.js`, `patch-exe.js`, …) and the automated-play /
  frame-capture / profiling harnesses used to bring the port up (`run-play*.ps1`, `cap-*.ps1`, `run-perf*.ps1`).
- `PORTING-NOTES.md` — full progress log (audio, RAM, save data, graphics fixes such as the black-portrait
  post-process workaround, perf profiling).
- `play-pukey.bat` / `play-pukey-low.bat` — one-click launchers (local web server + browser).
- `run-recomp.bat` / `run-uewbuild.bat` — full rebuild entry points.

Game data and build output are **not** in this repository: `builds/`, `game-patched/` and the original game
folder are ignored (`.gitignore`) and stay local.

## Running

1. Build (or place) the web build in `builds/PUKEY_GODDESS_SHOT_TRICK/web`.
2. Run `play-pukey.bat` (default quality) or `play-pukey-low.bat` (weak GPUs / Chromebooks:
   `?res=960x540&gpumb=256&lowq=1`).
3. The launcher starts a local server on `http://localhost:8080/` and opens the browser.

Useful URL switches: `?lowq=1` / `?lowq=med` (scalability), `?res=WxH` (render size), `?perf=1` (per-5 s
thread/frame profile), `?audiodebug=1`, `?memdebug=1`.
