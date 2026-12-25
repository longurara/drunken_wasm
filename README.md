# drunken_wasm

WebAssembly / WebGPU port of **PUKEY GODDESS SHOT TRICK** (Drunken Goddess Reflux).

Ported by Hikari ([@longurara](https://github.com/longurara)).

## What is in this repository

- `UEWASM/` — the WASM runtime and Rust tools used by the port (lifted x86-64 → WebAssembly, WebGPU backend, HLE
  shims for XAudio2 / Media Foundation, save and file-system shims). Tracked as a git submodule pointing to
  https://github.com/longurara/UEWASM; prebuilt Windows x64 tools are in `UEWASM/tools/`.
- `scripts/` — build scripts (`setup-from-game.js`, `build-lite.js`, `rebuild-fast.js`, `patch-exe.js`, …) and
  the automated-play / frame-capture / profiling harnesses used to bring the port up (`run-play*.ps1`, `cap-*.ps1`,
  `run-perf*.ps1`).
- `PORTING-NOTES.md` — full progress log (audio, RAM, save data, graphics fixes such as the black-portrait
  post-process workaround, perf profiling).
- `setup-from-game.bat` — one-command build setup for a downloaded copy of the game (see below).
- `play-pukey.bat` / `play-pukey-low.bat` — one-click launchers (local web server + browser).
- `deploy-cloudflare.bat` / `deploy-cloudflare-lite.bat` / `scripts/cloudflare.js` — deploy the shell to a
  Cloudflare Worker (static assets) and the heavy files to a public Cloudflare R2 bucket (see *Online / Cloudflare*
  below); `scripts/build-lite.js` builds the wasm32 "lite" variant for weak machines / older browsers.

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
5. runs `uewasm-cli recomp` (lift x86-64 → C → WebAssembly, compile, link, pack) and writes the ready-to-play build
   to `builds\PUKEY_GODDESS_SHOT_TRICK\web` — about 8–10 minutes on a 20-thread desktop;
6. after it finishes, run `play-pukey.bat` (or `play-pukey-low.bat`), or `deploy-cloudflare.bat` to publish it.

Options: `--lite` also builds the wasm32 lite variant (`web32`, first time needs another full compile of the lifted
C, ~10 minutes), `--emsdk <dir>`, `--rebuild-tools`, `--force-mirror`, `--prepare-only`, `--check`.
`setup-from-game.js <game folder>` does the same from Node if you prefer; `run-recomp.bat` is kept as an alias.

## Running

1. Build the web build in `builds/PUKEY_GODDESS_SHOT_TRICK/web` (see above) or place an existing build there.
2. Run `play-pukey.bat` (default quality) or `play-pukey-low.bat` (weak GPUs / Chromebooks:
   `?res=960x540&gpumb=256&lowq=1`).
3. The launcher starts a local server on `http://localhost:8080/` and opens the browser.

Useful URL switches: `?lowq=1` / `?lowq=med` (scalability), `?res=WxH` (render size), `?perf=1` (per-5 s
thread/frame profile), `?perfidle=1` (idle-wait breakdown), `?gputime=1` (JS WebGPU-call timing), `?passlimit=N`,
`?cvars=Name=Value,...` (extra UE console variables in virtual `Engine.ini` `[SystemSettings]`; note some cvars such
as `r.ShadowQuality=0` change visuals and speed things up — off by default, all visual effects stay on), `?audiodebug=1`,
`?memdebug=1`.

## Mobile / touch controls

On iOS and Android (iPhone, iPad, Android phones/tablets) the page automatically turns on a touch overlay;
desktop and touch-screen laptops do not get it (no overlay on Windows touchscreens). While walking in the 3D bar:
left 42% of the screen is a floating stick (drag = WASD), dragging elsewhere turns the view, a short tap = click /
interact, the round buttons are **E** (interact) and **Esc** (menu). In menus/dialogues a finger acts as the mouse.
In portrait a "rotate to landscape" screen is shown.

- `?touch=1` forces the controls on (for testing on a desktop), `?touch=0` turns them off.
- `?touchalpha=80` overlay opacity %, `?touchsize=1.2` control size, `?touchlook=100` look sensitivity %.
- `?touchdebug=1` logs touch events/joystick to the console.

## Two builds: main (memory64) and lite (memory32)

The game needs ~2.8–3.7 GB of guest memory plus the runtime heap, so the main build uses 64-bit WebAssembly memory
(`memory64`, ~4.5 GB wasm memory). That needs a browser with Memory64 and WebGPU:

| Build | Wasm | Browser requirements | Heavy files | URL |
| --- | --- | --- | --- | --- |
| Main | wasm64 (`memory64`), guest 4096 MB | Chrome/Edge 133+, Firefox 134+, Safari 27.3+ (iOS 27.3+), WebGPU | R2 `wasm/` + `data/` | [redacted-url] |
| Lite | wasm32 (`memory32`), guest 3584 MB, max wasm 4 GB | any browser with WebGPU: Chrome/Edge 113+, Firefox 141+, Safari 26+ / iOS 26+ | R2 `wasm32/` + shared `data/` | [redacted-url] |

The web page checks WebGPU and (for the main build) Memory64 before downloading the wasm; if something is missing it
shows a readable full-screen error instead of a black page (the main page offers a button to the lite build when
WebGPU is present but Memory64 is not). Both builds still need ~3.9–4.5 GB of wasm linear memory, so phones/tablets
with little RAM (especially Safari iOS, which limits a tab's memory) can still be killed by the OS even when the
browser supports WebGPU. On iOS the lite build needs iOS 26+ (WebGPU) and enough RAM; the main build needs iOS 27.3+.

Build / deploy the lite variant:

- `node scripts/build-lite.js [--emsdk <dir>] [--mem-mb N]` — compiles `gen/` with wasm32 and guest memory
  3584 MB into `builds/PUKEY_GODDESS_SHOT_TRICK/web32` (data files are shared with the main build; the main build
  must already exist; `setup-from-game.bat <folder> --lite` runs it automatically).
- `node scripts/cloudflare.js all --lite` (or `deploy-cloudflare-lite.bat`) — uploads only the new `wasm32/` parts
  to the existing R2 bucket and deploys the `pukey-goddess-lite` Worker.

## Online / Cloudflare (Worker + R2)

`deploy-cloudflare.bat` (or `node scripts/cloudflare.js all`) publishes the port:

1. Creates the R2 bucket `pukey-goddess-data` (override with `--bucket`), enables its public `r2.dev` URL, sets a
   CORS policy (GET/HEAD, `Range`, any origin) and uploads the heavy files: `wasm/game.wasm.N` and `data/*`.
   Unchanged files are skipped using `deploy/r2-upload.json` (`--force` re-uploads everything). The R2 URL is
   saved in `deploy/cloudflare-r2.json`.
2. Writes `deploy/cloudflare/` with `index.html` (wasm part URLs and `Module.uewDataUrl` pointing at R2, with a
   build tag on the wasm URLs so rebuilds never mix cached parts), `game.js`, `favicon.ico`, `_headers`
   (COOP/COEP for cross-origin isolation), and deploys it as the Worker `pukey-goddess-shot-trick` with static
   assets (override the name with `--name`). Wrangler prints the live `https://<name>.<account>.workers.dev` URL
   (currently `[redacted-url]`). Static asset requests are free and
   unlimited on Workers; the 25 MiB per-file limit fits our largest wasm part (24 MiB).

Requirements: Node.js, `npx wrangler login` once (the .bat does it for you the first time), and R2 enabled on the
Cloudflare account (free tier: 10 GB storage, no egress fees; the data is ~1.7 GB). Steps:

- `node scripts/cloudflare.js r2` — only set up R2 and upload the heavy files.
- `node scripts/cloudflare.js site` — only rebuild `deploy/cloudflare` and deploy the Worker.
- `node scripts/cloudflare.js prepare --r2 <url>` — only write `deploy/cloudflare` for a given R2 URL (local tests).
- `node scripts/cloudflare.js all` — both. After a rebuild run it again: only changed files are uploaded.
- add `--lite` to any of the above for the wasm32 build (`web32/`, R2 `wasm32/`, Worker `pukey-goddess-lite`).

Open the `workers.dev` URL on the phone/Chromebook (use `?lowq=1` on weak devices, or
`?res=960x540&gpumb=256&lowq=1`). `r2.dev` URLs are meant for testing; for a production launch connect a custom
domain to the R2 bucket and pass its URL with `--r2 https://...` to the site step.
