# drunken_wasm

WebAssembly / WebGPU port of **PUKEY GODDESS SHOT TRICK** (Drunken Goddess Reflux).

Ported by Hikari ([@longurara](https://github.com/longurara)).

Project page: <https://longurara.github.io/drunken_wasm/>

## What is in this repository

- `UEWASM/` — the WASM runtime and Rust tools used by the port (lifted x86-64 → WebAssembly, WebGPU backend, HLE
  shims for XAudio2 / Media Foundation, save and file-system shims). Tracked as a git submodule pointing to
  https://github.com/longurara/UEWASM; prebuilt Windows x64 tools are in `UEWASM/tools/`.
- `scripts/` — build scripts (`setup-from-game.js`, `rebuild-fast.js`, `patch-exe.js`, …) and the automated-play /
  frame-capture / profiling harnesses used to bring the port up (`run-play*.ps1`, `cap-*.ps1`, `run-perf*.ps1`).
- `PORTING-NOTES.md` — full progress log (audio, RAM, save data, graphics fixes such as the black-portrait
  post-process workaround, perf profiling).
- `setup-from-game.bat` — one-command build setup for a downloaded copy of the game (see below).
- `play-pukey.bat` / `play-pukey-low.bat` — one-click launchers (local web server + browser).
- `deploy-cloudflare.bat` / `scripts/cloudflare.js` — deploy the shell to a Cloudflare Worker (static assets) and
  the heavy files to a public Cloudflare R2 bucket (see *Online / Cloudflare* below).

Game data and build output are **not** in this repository: `builds/`, `game-patched/` and the original game
folder are ignored (`.gitignore`) and stay local.

## Build from a downloaded game (one command)

Requirements: Windows 10/11 x64, Node.js 18 or newer, an internet connection the first time (the Emscripten SDK,
about 2.5 GB, is installed automatically if missing), and a downloaded copy of the game (the folder that contains
`Engine\` and `PUKEY_GODDESS_SHOT_TRICK\`). Rust/cargo is **not** required: prebuilt Windows x64 tools ship in
`UEWASM/tools/`. About 6 GB of free disk space is needed for the SDK and the build.

```bat
git clone --recursive https://github.com/longurara/drunken_wasm.git
cd drunken_wasm
setup-from-game.bat "D:\path\to\PUKEY_GODDESS_SHOT_TRICK"
```

or drag the game folder onto `setup-from-game.bat`. The script:

1. initializes the `UEWASM` submodule if it is missing (for clones made without `--recursive`);
2. checks the game folder, hardlinks it into `game-patched\PUKEY_GODDESS_SHOT_TRICK` (no data duplication) and
   applies the allocator patch to the executable (only the patched exe is a fresh file; the original game folder is
   never modified);
3. copies the prebuilt Rust tools from `UEWASM\tools` into `UEWASM\rustlift\target\release` (`--rebuild-tools`
   builds them with cargo instead);
4. uses the Emscripten SDK from `--emsdk <dir>`, `%EMSDK%` or `%USERPROFILE%\emsdk`, and runs
   `uewasm-cli install-emsdk` if none is found;
5. runs `uewasm-cli recomp` (lift x86-64 → C → WebAssembly, compile, link, pack) as a wasm32 build with 3584 MB
   guest memory and real threads (the game's threads run in parallel on several CPU cores; the page needs
   cross-origin isolation, which the local server, the Cloudflare Worker headers and the bundled `coi-sw.js`
   service worker provide) and writes the ready-to-play build to `builds\PUKEY_GODDESS_SHOT_TRICK\web` — about
   8–12 minutes on a 20-thread desktop;
6. after it finishes, run `play-pukey.bat` (or `play-pukey-low.bat`), or `deploy-cloudflare.bat` to publish it.

Options: `--emsdk <dir>`, `--rebuild-tools`, `--force-mirror`, `--prepare-only`, `--check`.
`setup-from-game.js <game folder>` does the same from Node if you prefer; `run-recomp.bat` is kept as an alias.
For quick runtime/JS changes after a full build, `node scripts/rebuild-fast.js` recompiles only what changed
(incremental, a few seconds) and re-splits `game.wasm`.

## Running

1. Build the web build in `builds/PUKEY_GODDESS_SHOT_TRICK/web` (see above) or place an existing build there.
2. Run `play-pukey.bat` (default quality) or `play-pukey-low.bat` (weak GPUs / Chromebooks:
   `?res=960x540&gpumb=256&lowq=1`).
3. The launcher starts a local server on `http://localhost:8080/` and opens the browser.

Useful URL switches: `?lowq=1` / `?lowq=med` (scalability), `?res=WxH` (render size), `?perf=1` (per-5 s
thread/frame profile), `?framestat=1` (600-frame frame-time percentiles: avg, p50, p90, p99, >20/25/33 ms counts),
`?slowframe=1` (logs each frame over 19.5 ms with its JS WebGPU-call time and rAF tick count), `?gpuwait=1`
(GPU completion percentiles), `?gputime=1` (JS WebGPU-call timing), `?rhitime=1` (per-draw C breakdown),
`?dynprof=1` (per-COM-method time), `?getdatastats=1` (timestamp-query polling), `?gpuprof=1` (per-pass GPU
timestamps), `?deferpipes=0` / `?rtoffpage=0` / `?fastwgsl=0` (turn off the defaults described below for A/B
testing), `?passlimit=N`, `?carriers=N` (real-thread worker threads; `?perf=1` also logs `[pace]` rAF ticks/waiters per
frame and `[block]` non-frame block time per thread), `?cvars=Name=Value,...` (extra UE console
variables in virtual `Engine.ini` `[SystemSettings]`; note some cvars such as `r.ShadowQuality=0` change visuals
and speed things up — off by default, all visual effects stay on), `?audioq=MS` (audio buffer target, default
250 ms; adaptive extra headroom is added while frames are slow or after an underrun), `?audiodebug=1` (audio
queue/underrun log), `?creditdbg=1` (logs when the in-frame title-screen credit is shown/hidden), `?full=1` / `?full=0` (see *Download all game data* below), `?pcache=0` (disable the
persistent data cache) / `?pcache=reset` (clear it first), `?memdebug=1`.

Default performance switches of this port (set in `index.html` as `window.uewDefaults`; any of them can still be
overridden in the URL):

- **real threads**: game threads run on several CPU cores (`--threads real`, 4 carriers; `?rtoffpage=1` also moves
  Unreal's RenderThread off the page's thread);
- **deferred pipeline compilation** (`?deferpipes=1`): when a draw needs a rendering pipeline that the browser is
  still compiling asynchronously, the rest of the frame's WebGPU command stream is recorded and the RHI thread keeps
  encoding — starting the compilation of every later new pipeline in the same frame — instead of blocking at the
  first one; the commands replay at Present once the compiles finish. Long waits (> 300 ms) pause the AudioContext
  with the frozen picture and resume it afterwards, so sound neither runs dry nor plays ahead of the visuals. Scene
  transitions with 35–50 new pipelines freeze for about 0.4–1.4 s instead of 1–4 s;
- **adaptive Present pacing** (`?presentpace=1`): Present waits for the next browser animation frame only when none has
  passed since the previous present (the display is still showing the last frame); a frame that took longer than one
  refresh presents immediately instead of slipping to a second animation frame. This removes the 2-rAF-tick
  quantization of 16–19 ms frames (heavy 800-draw scene at 1280×720: ~52–53 fps before, ~59 fps now; p50 16.6–16.8 ms,
  p90 ~20 ms). `?presentwait=1` restores always waiting, `?presentnowait=1` skips every Present wait (measurement);
- **native WGSL arithmetic** (`?fastwgsl=1`): plain `div`/`sqrt`/`min`/`max`/`saturate`/conversions instead of the
  spec-exact NaN/Inf/denormal guard sequences (identical for normal values on D3D12/Windows; the guards only matter
  for NaN/Inf/out-of-range edge cases). Shaders compile faster and GPU passes get slightly shorter; `?fastwgsl=0`
  restores the guards.

The port credit `Ported by Hikari (@longurara)` is part of the game picture itself (drawn by the wasm runtime, not
an HTML element) and only appears on the title screen, right-aligned directly under the game's own "© Alliance Arts
Inc." line; it is hidden on loading screens, movies, menus, cutscenes and in gameplay.

At the top center of the page there is a **Download all game data (1091 MB)** button. The game normally streams
its data files from the server as scenes need them; on a slow connection that shows up as a pause on scene
transitions. Clicking the button downloads all real game data once and saves it in the browser's persistent cache
(Cache Storage, about 1.1 GB of disk — not RAM; the game reads blocks from disk on demand). After that, later
visits load from the cache: the button shows **Full game data ready** immediately and nothing is downloaded for the
game data (the wasm parts are already cached by the browser as immutable files). The pill is only visible while the game is
loading (and while a full download is still running); once the game has presented its first frame it hides so it
never covers the game screen. The choice is remembered
(`localStorage`); `?full=1` turns it on automatically, `?full=0` turns the button and automatic choice off. Blocks
streamed during normal play are also saved to the same disk cache automatically, so they are not downloaded again
on the next visit. The disk cache is on by default; `?pcache=0` disables it, `?pcache=reset` clears it, and cache
entries from an older data version are deleted automatically when `data/index.txt` changes. If the browser refuses
more storage (quota), the game keeps working from memory / network.

## Mobile / touch controls

On iOS and Android (iPhone, iPad, Android phones/tablets) the page automatically turns on a touch overlay;
desktop and touch-screen laptops do not get it (no overlay on Windows touchscreens). While walking in the 3D bar:
left 42% of the screen is a floating stick (drag = WASD), dragging elsewhere turns the view, a short tap = click /
interact, the round buttons are **E** (interact) and **Esc** (menu). In menus/dialogues a finger acts as the mouse.
In portrait a "rotate to landscape" screen is shown.

- `?touch=1` forces the controls on (for testing on a desktop), `?touch=0` turns them off.
- `?touchalpha=80` overlay opacity %, `?touchsize=1.2` control size, `?touchlook=100` look sensitivity %.
- `?touchdebug=1` logs touch events/joystick to the console.

## One build: wasm32 (32-bit WebAssembly memory)

The port uses a single **wasm32** build (`memory32`, guest 3584 MB, max wasm 4 GB, 22 parts, ~510 MB wasm) with
**real threads** (Web Workers sharing the wasm memory; the page must be cross-origin isolated — COOP/COEP headers
are sent by `play-pukey.bat`/`play-pukey-low.bat` and the Cloudflare Worker `_headers`; on static hosts without
header support the bundled `coi-sw.js` service worker adds them on localhost/https). If isolation is not available
rebuild with `uewasm-cli recomp ... --threads coop` (cooperative threads on one core; slower in heavy scenes). It
does **not** need WebAssembly Memory64, only **WebGPU** and enough RAM for the ~3.9 GB wasm linear memory
(the game's own heap is ~2.8–3.5 GB; phones/tablets with little RAM, especially Safari on iOS, can still be killed
by the OS). Supported browsers: Chrome/Edge 113+, Firefox 141+, Safari 26+ / iOS 26+ with WebGPU enabled.

- Online builds are served by the Cloudflare Worker `pukey-goddess-shot-trick` (static shell + R2 `wasm32/` and
  `data/`); the alias Worker `pukey-goddess-lite`, if deployed, serves the same build. Deployment URLs are printed
  by Wrangler at deploy time and are not recorded in this repository.
- Before downloading the wasm the page checks WebGPU; if something is missing it shows a readable full-screen error
  instead of a black page (`Memory64` check is only used by 64-bit-memory builds, none are shipped).
- The previous wasm64 (Memory64) build was dropped: it required Memory64 (Safari/iOS only from 27.3) and ~4.5 GB
  of wasm memory; its `wasm/` objects were removed from R2 and the scripts/builds only produce wasm32 now.

## Online / Cloudflare (Worker + R2)

`deploy-cloudflare.bat` (or `node scripts/cloudflare.js all`) publishes the port:

1. Creates the R2 bucket `pukey-goddess-data` (override with `--bucket`), enables its public `r2.dev` URL, sets a
   CORS policy (GET/HEAD, `Range`, any origin) and uploads the heavy files: `wasm32/game.wasm.N` and `data/*`.
   Unchanged files are skipped using `deploy/r2-upload.json` (`--force` re-uploads everything). The R2 URL is
   saved in `deploy/cloudflare-r2.json`.
2. Writes `deploy/cloudflare/` with `index.html` (wasm part URLs and `Module.uewDataUrl` pointing at R2, with a
   build tag on the wasm URLs so rebuilds never mix cached parts), `game.js`, `favicon.ico`, `_headers`
   (COOP/COEP for cross-origin isolation), and deploys it as the Worker `pukey-goddess-shot-trick` with static
   assets (override the name with `--name`). Wrangler prints the live `https://<name>.<account>.workers.dev` URL.
   Static asset requests are free and
   unlimited on Workers; the 25 MiB per-file limit fits our largest wasm part (24 MiB).

Requirements: Node.js, `npx wrangler login` once (the .bat does it for you the first time), and R2 enabled on the
Cloudflare account (free tier: 10 GB storage, no egress fees; the data is ~1.7 GB). Steps:

- `node scripts/cloudflare.js r2` — only set up R2 and upload the heavy files.
- `node scripts/cloudflare.js site` — only rebuild `deploy/cloudflare` and deploy the Worker.
- `node scripts/cloudflare.js prepare --r2 <url>` — only write `deploy/cloudflare` for a given R2 URL (local tests).
- `node scripts/cloudflare.js all` — both. After a rebuild run it again: only changed files are uploaded.

Open the `workers.dev` URL on the phone/Chromebook (use `?lowq=1` on weak devices, or
`?res=960x540&gpumb=256&lowq=1`). `r2.dev` URLs are meant for testing; for a production launch connect a custom
domain to the R2 bucket and pass its URL with `--r2 https://...` to the site step.
