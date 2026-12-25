// Fast iteration build: recompiles changed gen C files + runtime with uewbuild (incremental) as a wasm32 build
// (3584 MB guest memory) and re-splits game.wasm into builds/PUKEY_GODDESS_SHOT_TRICK/web.
// Usage: node scripts/rebuild-fast.js [--emsdk <dir>]   (after a full build made by setup-from-game.bat)
// Environment: UEW_OPT (-O2 default), UEW_MEM_MB (3584), UEW_EXTRA_CFLAGS, UEW_TIMES
const fs = require("fs");
const cp = require("child_process");
const path = require("path");
const os = require("os");

function arg(name) {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : null;
}
function die(msg) { console.error("[rebuild-fast] ERROR: " + msg); process.exit(1); }
function emsdkValid(dir) {
  if (!dir) return false;
  return fs.existsSync(path.join(dir, "upstream", "emscripten", "emcc.exe")) ||
         fs.existsSync(path.join(dir, "upstream", "emscripten", "emcc.bat"));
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
const PART = 24 << 20;

const emsdkCands = [arg("--emsdk"), process.env.UEWASM_EMSDK, process.env.EMSDK, path.join(os.homedir(), "emsdk"), path.join(ROOT, "emsdk")];
const emsdk = emsdkCands.filter(c => c && emsdkValid(path.resolve(c))).map(c => path.resolve(c))[0];
if (!emsdk) die("Emscripten SDK not found. Run setup-from-game.bat first, or pass --emsdk <dir> / set EMSDK.");
const emccExe = path.join(emsdk, "upstream", "emscripten", "emcc.exe");
const emcc = fs.existsSync(emccExe) ? emccExe : path.join(emsdk, "upstream", "emscripten", "emcc.bat");
const nodeDir = findLastDir(path.join(emsdk, "node"), "node.exe");
const pyBin = findLastDir(path.join(emsdk, "python"), "python.exe");
if (!fs.existsSync(UEWBUILD)) die("uewbuild.exe not found. Run setup-from-game.bat first.");
if (!fs.existsSync(path.join(OUT, "gen", "meta.c"))) die("gen/meta.c not found. Run setup-from-game.bat first.");
if (!fs.existsSync(path.join(WEB, "index.html"))) die("web/index.html not found. Run setup-from-game.bat first.");

const env = {
  ...process.env,
  EMSDK: emsdk,
  EM_CONFIG: path.join(emsdk, ".emscripten"),
  PATH: [emsdk, path.join(emsdk, "upstream", "emscripten"), nodeDir, process.env.PATH].filter(Boolean).join(path.delimiter),
};
if (pyBin) env.EMSDK_PYTHON = path.join(pyBin, "python.exe");

const job = {
  out: OUT,
  runtime: RUNTIME,
  emcc,
  opt: process.env.UEW_OPT || "-O2",
  simd: true,
  renderer: "webgpu",
  threads: "real",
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
  mem_mb: +(process.env.UEW_MEM_MB || 3584),
  lto: false,
  extra_cflags: (process.env.UEW_EXTRA_CFLAGS || "").split(/\s+/).filter(Boolean),
  debug_panel: true,
  names: false,
  wasm_opt: !!process.env.UEW_WASM_OPT,
  web_name: "web",
  game_files: true,
  backend_script: "",
  node_fs: false,
  embed: false,
  compile_jobs: 20,
  budget_mb: 5400,
  // defaults for this port (a query parameter still overrides them, e.g. ?deferpipes=0)
  query_defaults: { rtoffpage: 1, deferpipes: 1, fastwgsl: 1, presentpace: 1 },
};
// keep the guest memory size in gen/meta.c in sync with the job (wasm32 build, e.g. 3584 MB)
const metaPath = path.join(OUT, "gen", "meta.c");
const metaOrig = fs.readFileSync(metaPath, "utf8");
if (!/GUEST_MEM_MB = \d+ull/.test(metaOrig)) die("gen/meta.c: GUEST_MEM_MB not found");
const metaNext = metaOrig.replace(/GUEST_MEM_MB = \d+ull/, `GUEST_MEM_MB = ${job.mem_mb}ull`);
if (metaNext !== metaOrig) {
  fs.writeFileSync(metaPath, metaNext);
  console.log(`[rebuild-fast] gen/meta.c: GUEST_MEM_MB -> ${job.mem_mb} MB`);
}
const jobPath = path.join(ROOT, "scripts", "uewbuild-fast.json");
fs.writeFileSync(jobPath, JSON.stringify(job, null, 1));

const t0 = Date.now();
const r = cp.spawnSync(UEWBUILD, ["compile", jobPath], { env, stdio: "inherit" });
if (r.status !== 0) { console.error("uewbuild failed", r.status); process.exit(r.status || 1); }
console.log(`compile+link done in ${((Date.now() - t0) / 1000).toFixed(1)} s`);

const wasmPath = path.join(WEB, "game.wasm");
if (fs.existsSync(wasmPath)) {
  const data = fs.readFileSync(wasmPath);
  for (const f of fs.readdirSync(WEB)) if (/^game\.wasm\.\d+$/.test(f)) fs.unlinkSync(path.join(WEB, f));
  const parts = [];
  for (let i = 0, off = 0; off < data.length; i++, off += PART) {
    const name = "game.wasm." + i;
    fs.writeFileSync(path.join(WEB, name), data.subarray(off, Math.min(off + PART, data.length)));
    parts.push(name);
  }
  fs.unlinkSync(wasmPath);
  const idxPath = path.join(WEB, "index.html");
  let html = fs.readFileSync(idxPath, "utf8");
  html = html.replace(/const parts = \[[^\]]*\];/, () => "const parts = " + JSON.stringify(parts) + ";");
  if (!/window\.uewMem32\s*=\s*true/.test(html)) {
    const m = /<script>\s*\r?\n\s*\/\/ Hard requirements checked before game\.js/;
    if (m.test(html)) html = html.replace(m, x => '<script>window.uewMem32 = true;</script>\n' + x);
  }
  fs.writeFileSync(idxPath, html);
  console.log("split into", parts.length, "parts, wasm", (data.length / 1048576).toFixed(1), "MB (wasm32, guest", job.mem_mb, "MB)");
} else {
  console.error("no game.wasm produced");
  process.exit(1);
}
