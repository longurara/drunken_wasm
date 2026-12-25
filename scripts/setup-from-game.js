#!/usr/bin/env node
"use strict";
// One-command build setup for a downloaded copy of PUKEY_GODDESS_SHOT_TRICK.
//
//   node scripts/setup-from-game.js <game folder> [options]
//   setup-from-game.bat <game folder> [options]        (or drag the game folder onto setup-from-game.bat)
//
// Steps:
//   1. initializes the UEWASM submodule if it is missing (git clone without --recursive)
//   2. checks the downloaded game folder (the one with Engine\ and PUKEY_GODDESS_SHOT_TRICK\)
//   3. hardlinks the game into game-patched\PUKEY_GODDESS_SHOT_TRICK and applies the allocator patch to the exe
//   4. copies the prebuilt Rust tools from UEWASM\tools (or rebuilds them with cargo with --rebuild-tools)
//   5. finds the Emscripten SDK (EMSDK env, %USERPROFILE%\emsdk or --emsdk) and installs it with
//      `uewasm-cli install-emsdk` if missing (about 2.5 GB, one time)
//   6. runs `uewasm-cli recomp` (lift x86-64 -> C -> WebAssembly, compile, link, pack) into
//      builds\PUKEY_GODDESS_SHOT_TRICK\web  (about 8-10 minutes the first time)
//   7. with --lite, also builds the wasm32 "lite" variant into builds\PUKEY_GODDESS_SHOT_TRICK\web32
//
// Options:
//   --emsdk <dir>       Emscripten SDK root to use (default: EMSDK env, %USERPROFILE%\emsdk, <repo>\emsdk)
//   --lite              also build the wasm32 lite variant (first time needs another full C compile, ~8-10 min)
//   --rebuild-tools     build the Rust tools with cargo instead of using the prebuilt ones in UEWASM\tools
//   --force-mirror      recreate game-patched\PUKEY_GODDESS_SHOT_TRICK from the game folder
//   --check             only check paths/prerequisites and print the plan (nothing is changed)
//   --prepare-only      prepare game-patched and the tools, then stop before compiling
//   --help              show this help

const fs = require("fs");
const path = require("path");
const os = require("os");
const cp = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const UEWASM = path.join(ROOT, "UEWASM");
const RUST = path.join(UEWASM, "rustlift");
const OUT = path.join(ROOT, "builds", "PUKEY_GODDESS_SHOT_TRICK");
const PATCHED = path.join(ROOT, "game-patched", "PUKEY_GODDESS_SHOT_TRICK");
const TOOLS_SRC = path.join(UEWASM, "tools");
const TOOL_BIN = path.join(RUST, "target", "release");
const TOOL_NAMES = ["uewasm-cli", "uewlift", "uewrecomp", "uewbuild", "uewpack", "uewserve"];
const EXE_REL = "PUKEY_GODDESS_SHOT_TRICK/Binaries/Win64/PUKEY_GODDESS_SHOT_TRICK-Win64-Shipping.exe";

function log(msg) { console.log("[setup] " + msg); }
function die(msg) { throw new Error(msg); }

function parseArgs(argv) {
  const opt = { emsdk: null, lite: false, rebuildTools: false, forceMirror: false, check: false, prepareOnly: false, help: false, game: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--lite") opt.lite = true;
    else if (a === "--rebuild-tools") opt.rebuildTools = true;
    else if (a === "--force-mirror") opt.forceMirror = true;
    else if (a === "--check") opt.check = true;
    else if (a === "--prepare-only") opt.prepareOnly = true;
    else if (a === "--help" || a === "-h") opt.help = true;
    else if (a === "--emsdk") { opt.emsdk = argv[++i]; if (!opt.emsdk) die("--emsdk needs a folder"); }
    else if (a.startsWith("--emsdk=")) opt.emsdk = a.slice(8);
    else if (a.startsWith("--")) die("unknown option: " + a);
    else if (!opt.game) opt.game = a;
  }
  return opt;
}

function usage() {
  const lines = fs.readFileSync(__filename, "utf8").split(/\r?\n/);
  const start = lines.findIndex(l => l.startsWith("// One-command"));
  const end = lines.findIndex((l, i) => i > start && l.startsWith("const fs"));
  for (const line of lines.slice(start, end > start ? end : start + 31)) console.log(line.replace(/^\/\/ ?/, ""));
}

function whichSync(name) {
  const exts = process.platform === "win32" ? [".exe", ".cmd", ".bat", ""] : [""];
  const dirs = (process.env.PATH || "").split(path.delimiter);
  for (const d of dirs) {
    if (!d) continue;
    for (const e of exts) {
      const p = path.join(d, name + e);
      try { if (fs.statSync(p).isFile()) return p; } catch (_) {}
    }
  }
  return null;
}

function run(cmd, args, opts) {
  opts = opts || {};
  const r = cp.spawnSync(cmd, args, {
    cwd: opts.cwd || ROOT,
    env: opts.env || process.env,
    stdio: opts.quiet ? "pipe" : "inherit",
    encoding: "utf8",
  });
  return { status: r.status, out: opts.quiet ? ((r.stdout || "") + (r.stderr || "")) : "", error: r.error };
}

function ensureUewasm() {
  if (fs.existsSync(path.join(RUST, "Cargo.toml"))) return;
  const git = whichSync("git");
  if (!git) die("UEWASM runtime is missing and git was not found. Clone the repository with:\n  git clone --recursive https://github.com/longurara/drunken_wasm.git");
  log("UEWASM submodule is missing - running: git submodule update --init --recursive");
  const r = run(git, ["submodule", "update", "--init", "--recursive"]);
  if (r.status !== 0 || !fs.existsSync(path.join(RUST, "Cargo.toml"))) {
    die("could not initialize the UEWASM submodule. Clone with --recursive:\n  git clone --recursive https://github.com/longurara/drunken_wasm.git");
  }
}

function isGameRoot(dir) {
  try { return fs.statSync(path.join(dir, "Engine")).isDirectory() && fs.statSync(path.join(dir, EXE_REL)).isFile(); } catch (_) { return false; }
}

function findGameDir(input) {
  if (!input) die("no game folder given");
  let p = String(input).trim().replace(/^"|"$/g, "");
  if (!p) die("no game folder given");
  p = path.resolve(p);
  let st;
  try { st = fs.statSync(p); } catch (_) { die("game folder not found: " + p); }
  if (st.isFile()) p = path.dirname(p);
  const cands = [p];
  if (path.basename(p).toLowerCase() === "pukey_goddess_shot_trick") cands.push(path.dirname(p));
  try { for (const d of fs.readdirSync(p, { withFileTypes: true })) if (d.isDirectory()) cands.push(path.join(p, d.name)); } catch (_) {}
  for (const c of cands) if (isGameRoot(c)) return c;
  die("this does not look like the downloaded PUKEY_GODDESS_SHOT_TRICK game folder:\n  " + p +
    "\nIt must contain:\n  Engine\\\n  PUKEY_GODDESS_SHOT_TRICK\\Binaries\\Win64\\PUKEY_GODDESS_SHOT_TRICK-Win64-Shipping.exe\n" +
    "Point the setup at the folder that contains Engine\\ (the one with the game launcher .exe), not at the inner data folder.");
}

function mirrorDir(src, rel, stats) {
  const sdir = path.join(src, rel);
  fs.mkdirSync(path.join(PATCHED, rel), { recursive: true });
  for (const ent of fs.readdirSync(sdir, { withFileTypes: true })) {
    const r = rel ? path.join(rel, ent.name) : ent.name;
    const s = path.join(sdir, ent.name);
    const d = path.join(PATCHED, r);
    if (ent.isDirectory()) { mirrorDir(src, r, stats); continue; }
    if (!ent.isFile()) continue;
    if (r.replace(/\\/g, "/").toLowerCase() === EXE_REL.toLowerCase()) { stats.skippedExe++; continue; }
    let existing = false;
    try {
      const ds = fs.statSync(d), ss = fs.statSync(s);
      if (ds.isFile() && ds.size === ss.size) { stats.existing++; continue; }
      fs.unlinkSync(d);
    } catch (_) {}
    if (existing) continue;
    try { fs.linkSync(s, d); stats.linked++; }
    catch (_) { fs.copyFileSync(s, d); stats.copied++; }
  }
}

function prepareGame(gameDir, forceMirror) {
  if (forceMirror) fs.rmSync(PATCHED, { recursive: true, force: true });
  fs.mkdirSync(PATCHED, { recursive: true });
  const stats = { linked: 0, copied: 0, existing: 0, skippedExe: 0 };
  const t0 = Date.now();
  for (const ent of fs.readdirSync(gameDir, { withFileTypes: true })) {
    if (ent.isDirectory()) mirrorDir(gameDir, ent.name, stats);
    else if (ent.isFile()) {
      const d = path.join(PATCHED, ent.name);
      if (!fs.existsSync(d)) { try { fs.linkSync(path.join(gameDir, ent.name), d); stats.linked++; } catch (_) { fs.copyFileSync(path.join(gameDir, ent.name), d); stats.copied++; } }
      else stats.existing++;
    }
  }
  // the patched exe must be a fresh file, never a hardlink to the original
  const dstExe = path.join(PATCHED, EXE_REL);
  if (fs.existsSync(dstExe)) fs.unlinkSync(dstExe);
  log(`mirrored game files into game-patched (${stats.linked} hardlinked, ${stats.copied} copied, ${stats.existing} already there)`);
  const r = run(process.execPath, [path.join(ROOT, "scripts", "patch-exe.js"), gameDir, PATCHED]);
  if (r.status !== 0 || !fs.existsSync(dstExe)) die("failed to patch the game executable (is this the right game version?)");
  log(`patched executable ready: game-patched\\PUKEY_GODDESS_SHOT_TRICK (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
}

function findCargo() {
  const c = whichSync("cargo");
  if (c) return c;
  for (const p of [path.join(os.homedir(), ".cargo", "bin", "cargo.exe"), "C:\\Program Files\\Rust stable\\bin\\cargo.exe"]) {
    try { if (fs.statSync(p).isFile()) return p; } catch (_) {}
  }
  return null;
}

function buildToolsWithCargo() {
  const cargo = findCargo();
  if (!cargo) {
    die("cargo was not found, so the Rust tools cannot be rebuilt.\nInstall Rust from https://rustup.rs (or omit --rebuild-tools to use the prebuilt tools in UEWASM\\tools).");
  }
  const extra = [];
  for (const d of [path.join(os.homedir(), ".cargo", "bin"), "C:\\msys64\\clang64\\bin", "C:\\msys64\\usr\\bin", "C:\\msys64\\mingw64\\bin"]) {
    try { if (fs.statSync(d).isDirectory()) extra.push(d); } catch (_) {}
  }
  const env = { ...process.env, PATH: extra.concat([process.env.PATH || ""]).join(path.delimiter) };
  log("building the Rust tools with cargo (first build can take a few minutes) ...");
  const r = run(cargo, ["build", "--release", "--manifest-path", path.join(RUST, "Cargo.toml")], { env });
  if (r.status !== 0) {
    die("cargo build failed. The Rust tools need a Rust toolchain plus a working C linker:\n" +
      "  - default MSVC toolchain: Visual Studio Build Tools (Desktop development with C++)\n" +
      "  - x86_64-pc-windows-gnullvm toolchain: MSYS2 clang64 in PATH (C:\\msys64\\clang64\\bin)\n" +
      "Or omit --rebuild-tools and use the prebuilt tools from UEWASM\\tools.");
  }
}

function prepareTools(rebuild) {
  fs.mkdirSync(TOOL_BIN, { recursive: true });
  if (rebuild) { buildToolsWithCargo(); }
  else {
    const have = TOOL_NAMES.filter(n => fs.existsSync(path.join(TOOL_BIN, n + ".exe")));
    const missing = TOOL_NAMES.filter(n => !have.includes(n));
    let copied = 0, needBuild = false;
    for (const n of missing) {
      const src = path.join(TOOLS_SRC, n + ".exe");
      if (fs.existsSync(src)) { fs.copyFileSync(src, path.join(TOOL_BIN, n + ".exe")); copied++; }
      else needBuild = true;
    }
    if (needBuild) buildToolsWithCargo();
    if (copied) log(`copied ${copied} prebuilt tools from UEWASM\\tools into UEWASM\\rustlift\\target\\release`);
  }
  for (const n of TOOL_NAMES) {
    if (!fs.existsSync(path.join(TOOL_BIN, n + ".exe"))) die("tool missing after setup: " + path.join(TOOL_BIN, n + ".exe"));
  }
  log("Rust tools ready: " + path.relative(ROOT, TOOL_BIN));
}

function emsdkValid(dir) {
  if (!dir) return false;
  return fs.existsSync(path.join(dir, "upstream", "emscripten", "emcc.exe")) ||
         fs.existsSync(path.join(dir, "upstream", "emscripten", "emcc.bat"));
}

function findEmsdk(opt) {
  const cands = [opt.emsdk, process.env.UEWASM_EMSDK, process.env.EMSDK, path.join(os.homedir(), "emsdk"), path.join(ROOT, "emsdk")];
  for (const c of cands) if (c && emsdkValid(path.resolve(c))) return path.resolve(c);
  return null;
}

function ensureEmsdk(opt, cli) {
  let d = findEmsdk(opt);
  if (d) return d;
  if (opt.check) return null;
  const dir = path.join(os.homedir(), "emsdk");
  log("Emscripten SDK not found - installing it into " + dir + " with `uewasm-cli install-emsdk` (about 2.5 GB, one time) ...");
  const r = run(cli, ["install-emsdk", dir]);
  if (r.status !== 0) {
    die("could not install the Emscripten SDK automatically.\nInstall it manually (https://emscripten.org/docs/getting_started/downloads.html) and re-run with --emsdk <emsdk folder>.");
  }
  if (!emsdkValid(dir)) die("Emscripten SDK still not found at " + dir + " after install-emsdk; pass its folder with --emsdk <dir>.");
  return dir;
}

function dirStats(dir) {
  let bytes = 0, count = 0;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) { const s = dirStats(p); bytes += s.bytes; count += s.count; }
    else if (ent.isFile()) { bytes += fs.statSync(p).size; count++; }
  }
  return { bytes, count };
}

(function main() {
  const opt = parseArgs(process.argv.slice(2));
  if (opt.help) { usage(); return; }
  log("PUKEY_GODDESS_SHOT_TRICK web port setup (Windows x64)");
  if (process.platform !== "win32") die("this setup builds a Windows game port; run it on Windows x64.");

  const gameInput = opt.game || process.env.UEW_GAME;
  const gameDir = findGameDir(gameInput);
  log("game folder: " + gameDir);
  ensureUewasm();
  log("UEWASM runtime: " + UEWASM);

  const prebuilt = TOOL_NAMES.every(n => fs.existsSync(path.join(TOOL_BIN, n + ".exe")) || fs.existsSync(path.join(TOOLS_SRC, n + ".exe")));
  const cliPath = fs.existsSync(path.join(TOOL_BIN, "uewasm-cli.exe")) ? path.join(TOOL_BIN, "uewasm-cli.exe") : path.join(TOOLS_SRC, "uewasm-cli.exe");
  let emsdk = findEmsdk(opt);

  if (opt.check) {
    log("game folder check: OK (Engine\\ and the game executable found)");
    log("tools: " + (prebuilt ? "prebuilt tools available in UEWASM\\tools" + (opt.rebuildTools ? " (will rebuild with cargo)" : "") : "will be built with cargo"));
    log("Emscripten SDK: " + (emsdk ? emsdk : "not found (will be installed automatically with uewasm-cli install-emsdk)"));
    log("planned output: " + path.relative(ROOT, OUT) + "\\web" + (opt.lite ? " and " + path.relative(ROOT, OUT) + "\\web32 (--lite)" : ""));
    log("check OK - run without --check to build.");
    return;
  }

  prepareTools(opt.rebuildTools);
  emsdk = ensureEmsdk(opt, path.join(TOOL_BIN, "uewasm-cli.exe"));
  log("Emscripten SDK: " + emsdk);

  prepareGame(gameDir, opt.forceMirror);
  if (opt.prepareOnly) {
    log("--prepare-only: game-patched and tools are ready; run again without --prepare-only to compile.");
    return;
  }

  const cli = path.join(TOOL_BIN, "uewasm-cli.exe");
  log("compiling the game (lift x86-64 -> C -> WebAssembly + link + pack), this usually takes about 8-10 minutes the first time ...");
  const t0 = Date.now();
  const r = run(cli, ["recomp", PATCHED, "-o", OUT, "-y", "--mem64", "--mem-mb", "4096", "--mem-limit-gb", "6", "--progress", "--emsdk", emsdk]);
  if (r.status !== 0) die("compilation failed (uewasm-cli recomp exit code " + r.status + "). See the output above.");
  const web = path.join(OUT, "web");
  if (!fs.existsSync(path.join(web, "index.html"))) die("build finished but " + path.join(web, "index.html") + " is missing");
  const ws = dirStats(web);
  log(`build ready in ${path.relative(ROOT, web)} (${ws.count} files, ${(ws.bytes / 1048576).toFixed(1)} MB) in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  log("play locally: play-pukey.bat (or play-pukey-low.bat for weak GPUs / Chromebooks)");
  log("publish online: deploy-cloudflare.bat (Cloudflare Worker + R2)");

  if (opt.lite) {
    log("building the lite wasm32 variant (web32) ...");
    const lr = run(process.execPath, [path.join(ROOT, "scripts", "build-lite.js"), "--emsdk", emsdk]);
    if (lr.status !== 0) die("the main build is ready, but the lite wasm32 build failed (see above).");
    const web32 = path.join(OUT, "web32");
    if (fs.existsSync(path.join(web32, "index.html"))) log("lite build ready in " + path.relative(ROOT, web32) + " (publish with deploy-cloudflare-lite.bat)");
  }
})();
