// "lite" build for weak machines: wasm32 (no Memory64), guest memory reduced to 3584 MB so the runtime heap and the
// game fit under wasm32's 4 GB linear-memory cap. Uses the same lifted gen/ sources and the same game data; output
// goes to builds/PUKEY_GODDESS_SHOT_TRICK/web32 (the mem64 build in web/ is left untouched).
// Usage: node scripts/build-lite.js [--mem-mb 3584] [--emsdk <dir>]
const fs = require("fs");
const cp = require("child_process");
const path = require("path");
const os = require("os");

function arg(name) {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : null;
}
function die(msg) { console.error("[lite] ERROR: " + msg); process.exit(1); }
function emsdkValid(dir) {
  if (!dir) return false;
  return fs.existsSync(path.join(dir, "upstream", "emscripten", "emcc.exe")) ||
         fs.existsSync(path.join(dir, "upstream", "emscripten", "emcc.bat"));
}
function findEmsdk() {
  const cands = [arg("--emsdk"), process.env.UEWASM_EMSDK, process.env.EMSDK, path.join(os.homedir(), "emsdk"), path.join(ROOT, "emsdk")];
  for (const c of cands) if (c && emsdkValid(path.resolve(c))) return path.resolve(c);
  return null;
}
function findLastDir(dir, testFile) {
  if (!fs.existsSync(dir)) return null;
  const hits = fs.readdirSync(dir).map(n => path.join(dir, n)).filter(p => {
    try { return fs.statSync(p).isDirectory() && (fs.existsSync(path.join(p, testFile)) || fs.existsSync(path.join(p, "bin", testFile))); } catch (_) { return false; }
  }).sort();
  if (!hits.length) return null;
  const last = hits[hits.length - 1];
  return fs.existsSync(path.join(last, "bin", testFile)) ? path.join(last, "bin") : last;
}

const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "builds", "PUKEY_GODDESS_SHOT_TRICK");
const RUNTIME = path.join(ROOT, "UEWASM", "runtime");
const UEWBUILD = path.join(ROOT, "UEWASM", "rustlift", "target", "release", "uewbuild.exe");
const WEB = path.join(OUT, "web");
const WEB32 = path.join(OUT, "web32");
const PART = 24 << 20;
const MEM_MB = arg("--mem-mb") ? +arg("--mem-mb") : +(process.env.UEW_LITE_MEM_MB || 3584);

if (!fs.existsSync(UEWBUILD)) die("uewbuild.exe not found. Run setup-from-game.bat (or --rebuild-tools) first.");
if (!fs.existsSync(path.join(WEB, "index.html"))) die("main build not found in " + WEB + " - run setup-from-game.bat first.");
const emsdk = findEmsdk();
if (!emsdk) die("Emscripten SDK not found. Run setup-from-game.bat first, or pass --emsdk <dir> / set EMSDK.");
const emccExe = path.join(emsdk, "upstream", "emscripten", "emcc.exe");
const emcc = fs.existsSync(emccExe) ? emccExe : path.join(emsdk, "upstream", "emscripten", "emcc.bat");
const nodeDir = findLastDir(path.join(emsdk, "node"), "node.exe");
const pyBin = findLastDir(path.join(emsdk, "python"), "python.exe");

const env = {
  ...process.env,
  EMSDK: emsdk,
  EM_CONFIG: path.join(emsdk, ".emscripten"),
  PATH: [emsdk, path.join(emsdk, "upstream", "emscripten"), nodeDir, process.env.PATH].filter(Boolean).join(path.delimiter),
};
if (pyBin) env.EMSDK_PYTHON = path.join(pyBin, "python.exe");

const metaPath = path.join(OUT, "gen", "meta.c");
if (!fs.existsSync(metaPath)) die("gen/meta.c not found in " + OUT + " - run setup-from-game.bat first.");
const metaOrig = fs.readFileSync(metaPath, "utf8");
const metaStat = fs.statSync(metaPath);
if (!/GUEST_MEM_MB = \d+ull/.test(metaOrig)) die("gen/meta.c: GUEST_MEM_MB not found");

const job = {
  out: OUT,
  runtime: RUNTIME,
  emcc,
  opt: "-O2",
  simd: true,
  renderer: "webgpu",
  threads: "coop",
  cache_mb: 682,
  gpu_mb: 512,
  env: {
    EMSDK: emsdk,
    EM_CONFIG: path.join(emsdk, ".emscripten"),
    EMSDK_PYTHON: env.EMSDK_PYTHON || "",
    PATH: env.PATH,
  },
  mem64: false,
  mem64_defines: [],
  mem_mb: MEM_MB,
  lto: false,
  extra_cflags: [],
  debug_panel: true,
  names: false,
  wasm_opt: false,
  web_name: "web32",
  game_files: true,
  backend_script: "",
  node_fs: false,
  embed: false,
  compile_jobs: 20,
  budget_mb: 5400,
};
const jobPath = path.join(ROOT, "scripts", "uewbuild-lite.json");
fs.writeFileSync(jobPath, JSON.stringify(job, null, 1));

let status = 1;
try {
  fs.writeFileSync(metaPath, metaOrig.replace(/GUEST_MEM_MB = \d+ull/, `GUEST_MEM_MB = ${MEM_MB}ull`));
  console.log(`[lite] compiling wasm32 build: guest memory ${MEM_MB} MB, max wasm memory 4 GB ...`);
  const t0 = Date.now();
  const r = cp.spawnSync(UEWBUILD, ["compile", jobPath], { env, stdio: "inherit" });
  status = r.status || 0;
  console.log(`[lite] compile+link done in ${((Date.now() - t0) / 1000).toFixed(1)} s (exit ${status})`);
  if (status === 0) split();
} finally {
  // restore gen/meta.c (and its timestamps) so the mem64 build stays 4096 MB and incremental
  fs.writeFileSync(metaPath, metaOrig);
  try { fs.utimesSync(metaPath, metaStat.atime, metaStat.mtime); } catch (e) {}
}
process.exit(status);

function split() {
  const wasmPath = path.join(WEB32, "game.wasm");
  if (!fs.existsSync(wasmPath)) { console.error("[lite] no web32/game.wasm produced"); status = 1; return; }
  const data = fs.readFileSync(wasmPath);
  for (const f of fs.readdirSync(WEB32)) if (/^game\.wasm\.\d+$/.test(f)) fs.unlinkSync(path.join(WEB32, f));
  const parts = [];
  for (let i = 0, off = 0; off < data.length; i++, off += PART) {
    const name = "game.wasm." + i;
    fs.writeFileSync(path.join(WEB32, name), data.subarray(off, Math.min(off + PART, data.length)));
    parts.push(name);
  }
  fs.unlinkSync(wasmPath);
  fs.copyFileSync(path.join(WEB, "favicon.ico"), path.join(WEB32, "favicon.ico"));
  fs.copyFileSync(path.join(WEB, "_headers"), path.join(WEB32, "_headers"));

  // shell: same page as the mem64 build, with this build's parts and the memory64 preflight turned off
  let html = fs.readFileSync(path.join(WEB, "index.html"), "utf8");
  if (!/const parts = \[[^\]]*\];/.test(html)) { console.error("[lite] web/index.html: parts list not found"); status = 1; return; }
  html = html.replace(/const parts = \[[^\]]*\];/, () => "const parts = " + JSON.stringify(parts) + ";");
  if (!/window\.uewMem32\s*=\s*true/.test(html)) {
    const m = /<script>\s*\r?\n\s*\/\/ Hard requirements checked before game\.js/;
    if (m.test(html)) html = html.replace(m, x => '<script>window.uewMem32 = true;</script>\n' + x);
    else html = html.replace("<script src=\"game.js\"></script>", '<script>window.uewMem32 = true;</script>\n<script src="game.js"></script>');
  }
  fs.writeFileSync(path.join(WEB32, "index.html"), html);
  console.log(`[lite] web32 ready: ${parts.length} wasm parts, wasm ${(data.length / 1048576).toFixed(1)} MB (${WEB32})`);
}
