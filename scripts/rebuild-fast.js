// Fast iteration build: recompiles changed gen C files + runtime with uewbuild (incremental) and re-splits game.wasm.
// Usage: node scripts/rebuild-fast.js
const fs = require('fs');
const cp = require('child_process');
const path = require('path');

const ROOT = 'D:/02_Projects/drunken-web';
const OUT = ROOT + '/builds/PUKEY_GODDESS_SHOT_TRICK';
const RUNTIME = ROOT + '/UEWASM/runtime';
const EMSDK = 'C:/Users/Hikari/emsdk';
const UEWBUILD = ROOT + '/UEWASM/rustlift/target/release/uewbuild.exe';
const WEB = OUT + '/web';
const PART = 24 << 20;

const env = {
  ...process.env,
  EMSDK,
  EM_CONFIG: EMSDK + '/.emscripten',
  EMSDK_PYTHON: EMSDK + '/python/3.13.3_64bit/python.exe',
  PATH: [EMSDK, EMSDK + '/upstream/emscripten', EMSDK + '/node/24.19.0_64bit', process.env.PATH].join(';'),
};

const job = {
  out: OUT,
  runtime: RUNTIME,
  emcc: EMSDK + '/upstream/emscripten/emcc.exe',
  opt: '-O2',
  simd: true,
  renderer: 'webgpu',
  threads: process.env.UEW_THREADS || 'coop',
  cache_mb: 682,
  gpu_mb: 512,
  env: {
    EMSDK,
    EM_CONFIG: EMSDK + '/.emscripten',
    EMSDK_PYTHON: EMSDK + '/python/3.13.3_64bit/python.exe',
    PATH: env.PATH,
  },
  mem64: true,
  mem64_defines: ['UEW_MEM64'],
  mem_mb: +(process.env.UEW_MEM_MB || 4096),
  lto: false,
  extra_cflags: [],
  debug_panel: true,
  names: false,
  wasm_opt: false,
  web_name: 'web',
  game_files: true,
  backend_script: '',
  node_fs: false,
  embed: false,
  compile_jobs: 20,
  budget_mb: 5400,
};
const jobPath = ROOT + '/scripts/uewbuild-compile.json';
fs.writeFileSync(jobPath, JSON.stringify(job, null, 1));

const t0 = Date.now();
const r = cp.spawnSync(UEWBUILD, ['compile', jobPath], { env, stdio: 'inherit' });
if (r.status !== 0) { console.error('uewbuild failed', r.status); process.exit(r.status || 1); }
console.log(`compile+link done in ${((Date.now() - t0) / 1000).toFixed(1)} s`);

const wasmPath = WEB + '/game.wasm';
if (fs.existsSync(wasmPath)) {
  const data = fs.readFileSync(wasmPath);
  for (const f of fs.readdirSync(WEB)) if (/^game\.wasm\.\d+$/.test(f)) fs.unlinkSync(path.join(WEB, f));
  const parts = [];
  for (let i = 0, off = 0; off < data.length; i++, off += PART) {
    const name = 'game.wasm.' + i;
    fs.writeFileSync(path.join(WEB, name), data.subarray(off, Math.min(off + PART, data.length)));
    parts.push(name);
  }
  fs.unlinkSync(wasmPath);
  const idxPath = WEB + '/index.html';
  let html = fs.readFileSync(idxPath, 'utf8');
  html = html.replace(/const parts = \[[^\]]*\];/, 'const parts = ' + JSON.stringify(parts).replace(/,/g, ',') + ';');
  fs.writeFileSync(idxPath, html);
  console.log('split into', parts.length, 'parts, wasm', (data.length / 1048576).toFixed(1), 'MB');
} else {
  console.error('no game.wasm produced');
  process.exit(1);
}
