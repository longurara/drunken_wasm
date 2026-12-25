#!/usr/bin/env node
"use strict";
// One-stop Cloudflare deploy for the web port:
//   - Cloudflare Pages hosts the tiny shell (index.html, game.js, favicon, _headers)
//   - Cloudflare R2 hosts the heavy files (game.wasm parts in wasm/, game data in data/); a public r2.dev bucket
//     serves them with Range support + CORS, so the browser streams 1 MB data blocks straight from R2.
//
// Usage:
//   node scripts/cloudflare.js r2      [--bucket NAME] [--force] [--lite]   create bucket, enable r2.dev + CORS, upload heavy files
//   node scripts/cloudflare.js site    [--r2 URL] [--name WORKER] [--lite]   build deploy/cloudflare and deploy to a Worker
//   node scripts/cloudflare.js all     [--bucket NAME] [--name WORKER] [--force] [--lite]   r2 then site
//   node scripts/cloudflare.js prepare [--r2 URL] [--lite]                  only write deploy/cloudflare (no network)
// --lite deploys the wasm32 build (builds/PUKEY_GODDESS_SHOT_TRICK/web32 -> wasm32/ in R2, Worker pukey-goddess-lite);
// it shares the data/ objects, R2 bucket and CORS with the main build.
//
// Wrangler is called through whatever `npx wrangler` copy is already cached (run `npx wrangler login` once).
// Uploads are skipped when the local file's md5 matches deploy/r2-upload.json (use --force to re-upload everything).

const fs = require("fs");
const path = require("path");
const os = require("os");
const crypto = require("crypto");
const { spawn } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const WEB = path.join(ROOT, "builds", "PUKEY_GODDESS_SHOT_TRICK", "web");
const WEB_LITE = path.join(ROOT, "builds", "PUKEY_GODDESS_SHOT_TRICK", "web32");
const DEPLOY = path.join(ROOT, "deploy");
const SITE = path.join(DEPLOY, "cloudflare");
const SITE_LITE = path.join(DEPLOY, "cloudflare-lite");
const CFG = path.join(DEPLOY, "cloudflare-r2.json");
const MANIFEST = path.join(DEPLOY, "r2-upload.json");
const CORS = path.join(DEPLOY, "r2-cors.json");
const BUCKET_DEFAULT = "pukey-goddess-data";
const WORKER_DEFAULT = "pukey-goddess-shot-trick";
const WORKER_LITE = "pukey-goddess-lite";

const sleep = ms => new Promise(r => setTimeout(r, ms));
const clean = s => String(s).replace(/\x1b\[[0-9;]*m/g, "").replace(/\r/g, "");
const mb = n => (n / 1048576).toFixed(1) + " MB";
const tail = (s, n = 16) => clean(s).trim().split("\n").slice(-n).join("\n");

let wranglerPath;
function findWrangler() {
  if (wranglerPath !== undefined) return wranglerPath;
  const bases = [];
  if (process.env.npm_config_cache) bases.push(process.env.npm_config_cache);
  if (process.platform === "win32" && process.env.LOCALAPPDATA) bases.push(path.join(process.env.LOCALAPPDATA, "npm-cache"));
  bases.push(path.join(os.homedir(), ".npm"));
  for (const base of bases) {
    const npx = path.join(base, "_npx");
    let found = [];
    try {
      for (const d of fs.readdirSync(npx)) {
        const p = path.join(npx, d, "node_modules", "wrangler", "bin", "wrangler.js");
        if (fs.existsSync(p)) found.push(p);
      }
    } catch (e) { continue; }
    if (found.length) {
      found.sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
      wranglerPath = found[0];
      return wranglerPath;
    }
  }
  wranglerPath = null;
  return null;
}

function runWrangler(args) {
  return new Promise(resolve => {
    const env = { ...process.env, WRANGLER_SEND_METRICS: "false", WRANGLER_HIDE_BANNER: "true", NO_COLOR: "1" };
    const wp = findWrangler();
    let child;
    if (wp) {
      child = spawn(process.execPath, [wp, ...args], { cwd: ROOT, env });
    } else if (process.platform === "win32") {
      const line = ["npx.cmd", "--yes", "wrangler@latest", ...args]
        .map(x => (/[\s"&|<>^]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x)).join(" ");
      child = spawn(process.env.ComSpec || "cmd.exe", ["/d", "/s", "/c", line], { cwd: ROOT, env });
    } else {
      child = spawn("npx", ["--yes", "wrangler@latest", ...args], { cwd: ROOT, env });
    }
    let out = "";
    child.stdout.on("data", d => { out += d; });
    child.stderr.on("data", d => { out += d; });
    child.on("error", e => resolve({ code: -1, out: out + "\n" + e.message }));
    child.on("close", code => resolve({ code, out }));
  });
}

function loadCfg() {
  try { return JSON.parse(fs.readFileSync(CFG, "utf8")).url; } catch (e) { return null; }
}

function setupR2(bucket) {
  // (async) create bucket, enable the public r2.dev URL, allow CORS from any origin (the Pages site), return the URL
  return (async () => {
    console.log(`[r2] bucket "${bucket}" ...`);
    const c = await runWrangler(["r2", "bucket", "create", bucket]);
    if (c.code !== 0 && !/already exists|already own/i.test(c.out)) {
      throw new Error("could not create R2 bucket (is R2 enabled on the Cloudflare account?):\n" + tail(c.out));
    }
    const en = await runWrangler(["r2", "bucket", "dev-url", "enable", bucket, "--force"]);
    if (en.code !== 0 && !/already|enabled/i.test(en.out)) {
      throw new Error("could not enable the r2.dev URL:\n" + tail(en.out));
    }
    let url = null;
    const grab = s => { const m = clean(s).match(/https:\/\/[a-z0-9-]+\.r2\.dev/); return m ? m[0] : null; };
    url = grab(en.out);
    for (let i = 0; !url && i < 5; i++) {
      if (i) await sleep(1500);
      const g = await runWrangler(["r2", "bucket", "dev-url", "get", bucket]);
      url = grab(g.out);
    }
    if (!url) throw new Error("could not read the bucket's r2.dev URL (is public access allowed on this account?)");
    console.log(`[r2] public URL: ${url}`);

    fs.mkdirSync(DEPLOY, { recursive: true });
    fs.writeFileSync(CORS, JSON.stringify({
      rules: [{
        allowed: { origins: ["*"], methods: ["GET", "HEAD"], headers: ["Range"] },
        exposeHeaders: ["Content-Range", "Content-Length", "ETag", "Accept-Ranges", "Content-Type"],
        maxAgeSeconds: 86400,
      }],
    }, null, 2));
    const cors = await runWrangler(["r2", "bucket", "cors", "set", bucket, "--file", CORS, "--force"]);
    if (cors.code !== 0) throw new Error("could not set the bucket CORS policy:\n" + tail(cors.out));
    console.log("[r2] CORS policy set (GET/HEAD, Range, any origin)");
    return url;
  })();
}

function uploadList(lite) {
  const items = [];
  const wasmDir = lite ? WEB_LITE : WEB, prefix = lite ? "wasm32/" : "wasm/";
  if (!fs.existsSync(path.join(wasmDir, "game.js"))) throw new Error("no build at " + wasmDir + (lite ? " (run `node scripts/build-lite.js` first)" : " (run the build first)"));
  for (const f of fs.readdirSync(wasmDir)) {
    if (/^game\.wasm(\.\d+)?$/.test(f)) {
      items.push({
        key: prefix + f, src: path.join(wasmDir, f), ct: "application/wasm",
        cc: "public, max-age=31536000, immutable",
      });
    }
  }
  const dataDir = path.join(WEB, "data");
  if (fs.existsSync(dataDir)) {
    for (const f of fs.readdirSync(dataDir)) {
      const p = path.join(dataDir, f);
      if (!fs.statSync(p).isFile()) continue;
      items.push({
        key: "data/" + f, src: p,
        ct: f === "index.txt" ? "text/plain; charset=utf-8" : "application/octet-stream",
        cc: f === "index.txt" ? "public, max-age=60" : "public, max-age=86400",
      });
    }
  }
  items.sort((a, b) => a.key.localeCompare(b.key));
  return items;
}

async function uploadAll(bucket, force, lite) {
  const items = uploadList(lite);
  let man = { bucket, files: {} };
  try {
    const old = JSON.parse(fs.readFileSync(MANIFEST, "utf8"));
    if (old.bucket === bucket && !force) man = old;
  } catch (e) {}
  const todo = [];
  let skip = 0, bytes = 0;
  for (const it of items) {
    it.size = fs.statSync(it.src).size;
    it.md5 = crypto.createHash("md5").update(fs.readFileSync(it.src)).digest("hex");
    if (man.files[it.key] && man.files[it.key].md5 === it.md5) { skip++; continue; }
    todo.push(it); bytes += it.size;
  }
  console.log(`[r2] ${items.length} files (${mb(items.reduce((a, b) => a + b.size, 0))}), ${skip} unchanged, uploading ${todo.length} (${mb(bytes)})`);
  let done = 0, sent = 0, next = 0, failed = false;
  const save = () => fs.writeFileSync(MANIFEST, JSON.stringify(man));
  async function worker() {
    for (;;) {
      const i = next++;
      if (i >= todo.length) return;
      const it = todo[i];
      let ok = false, last = "";
      for (let attempt = 0; attempt < 2 && !ok; attempt++) {
        if (attempt) await sleep(1000);
        const r = await runWrangler(["r2", "object", "put", `${bucket}/${it.key}`, "--file", it.src, "--remote",
          "--content-type", it.ct, "--cache-control", it.cc]);
        if (r.code === 0) ok = true; else last = r.out;
      }
      if (!ok) { failed = true; console.error(`[r2] FAILED ${it.key}:\n${tail(last)}`); return; }
      man.files[it.key] = { md5: it.md5, size: it.size };
      save();
      done++; sent += it.size;
      console.log(`[r2] (${done}/${todo.length}) ${it.key} ${mb(it.size)}  [${mb(sent)}/${mb(bytes)}]`);
    }
  }
  await Promise.all(Array.from({ length: Math.min(3, Math.max(1, todo.length)) }, () => worker()));
  save();
  if (failed) throw new Error("some R2 uploads failed");
  console.log(`[r2] upload complete: ${done} uploaded, ${skip} skipped`);
}

async function checkR2(url) {
  for (let i = 0; i < 8; i++) {
    try {
      const r = await fetch(url + "/data/index.txt", { headers: { Origin: "https://example.pages.dev", Range: "bytes=0-9" } });
      const acao = r.headers.get("access-control-allow-origin");
      const cr = r.headers.get("content-range");
      if (r.status === 206 && acao) {
        console.log(`[r2] check ok: Range -> ${r.status}, CORS ${acao}, ${cr}`);
        return;
      }
      if (i === 0) console.log(`[r2] check waiting: status ${r.status}, CORS ${acao || "-"}, ${cr || "-"}`);
    } catch (e) {
      if (i === 0) console.log("[r2] check: " + e.message);
    }
    await sleep(2500);
  }
  console.log("[r2] WARN: check did not see 206 + CORS yet; a new bucket / CORS policy can take ~30 s to propagate.");
}

function prepareSite(r2, lite) {
  if (!r2) throw new Error("R2 URL unknown (run the r2 step first or pass --r2 URL)");
  r2 = String(r2).replace(/\/+$/, "");
  if (!/^https?:\/\//.test(r2)) throw new Error("bad R2 URL: " + r2);
  const web = lite ? WEB_LITE : WEB, site = lite ? SITE_LITE : SITE;
  if (!fs.existsSync(path.join(web, "index.html"))) throw new Error("no build at " + web + (lite ? " (run `node scripts/build-lite.js` first)" : ""));
  let html = fs.readFileSync(path.join(web, "index.html"), "utf8");
  const numOf = f => (f.includes(".") ? parseInt(f.split(".").pop(), 10) : -1);
  const wasm = fs.readdirSync(web).filter(f => /^game\.wasm(\.\d+)?$/.test(f)).sort((a, b) => numOf(a) - numOf(b));
  if (!wasm.length) throw new Error("no game.wasm parts in " + web);
  // wasm URLs only change when the wasm bytes change (so a JS-only rebuild doesn't re-download 600 MB of parts)
  const wh = crypto.createHash("sha1");
  for (const f of wasm) {
    const p = path.join(web, f);
    wh.update(`${f}:${fs.statSync(p).size}:`);
    wh.update(fs.readFileSync(p));
  }
  const ver = wh.digest("hex").slice(0, 10);
  const prefix = lite ? "wasm32" : "wasm";
  const parts = wasm.map(f => `${r2}/${prefix}/${f}?v=${ver}`);
  if (!/const parts = \[[^\]]*\];/.test(html)) throw new Error("index.html: parts list not found (shell template changed?)");
  html = html.replace(/const parts = \[[^\]]*\];/, () => "const parts = " + JSON.stringify(parts) + ";");
  if (!/var Module = \{\r?\n/.test(html)) throw new Error("index.html: Module block not found (shell template changed?)");
  html = html.replace(/var Module = \{\r?\n/, m => m + `    uewDataUrl: ${JSON.stringify(r2 + "/data/")},\n`);
  if (lite && !/window\.uewMem32\s*=\s*true/.test(html)) {
    // wasm32 build: skip the Memory64 requirement in the preflight, keep the WebGPU one
    const m = /<script>\s*\r?\n\s*\/\/ Hard requirements checked before game\.js/;
    if (!m.test(html)) throw new Error("index.html: preflight block not found");
    html = html.replace(m, x => '<script>window.uewMem32 = true;</script>\n' + x);
  }

  fs.rmSync(site, { recursive: true, force: true });
  fs.mkdirSync(site, { recursive: true });
  fs.writeFileSync(path.join(site, "index.html"), html);
  fs.copyFileSync(path.join(web, "game.js"), path.join(site, "game.js"));
  fs.copyFileSync(path.join(web, "favicon.ico"), path.join(site, "favicon.ico"));
  fs.writeFileSync(path.join(site, "_headers"),
    "/*\n  Cross-Origin-Opener-Policy: same-origin\n  Cross-Origin-Embedder-Policy: require-corp\n");
  fs.writeFileSync(path.join(DEPLOY, lite ? "cloudflare-site-lite.json" : "cloudflare-site.json"),
    JSON.stringify({ r2, ver, parts: parts.length, lite: !!lite }, null, 2));
  console.log(`[site${lite ? "-lite" : ""}] prepared ${path.relative(ROOT, site)}  (${wasm.length} wasm parts, build ${ver}, ${prefix}/ + data ${r2}/data/)`);
  return ver;
}

async function deploySite(worker, lite) {
  const who = await runWrangler(["whoami"]);
  if (who.code !== 0) {
    throw new Error("wrangler is not logged in to Cloudflare. Run this once, then retry:\n  npx wrangler login");
  }
  const site = lite ? SITE_LITE : SITE;
  console.log(`[worker] deploying ${path.relative(ROOT, site)} as Worker "${worker}" (static assets) ...`);
  const d = await runWrangler(["deploy", "--name", worker, "--assets", site, "--compatibility-date", "2026-12-25"]);
  if (d.code !== 0) throw new Error("Worker deploy failed:\n" + tail(d.out));
  const txt = clean(d.out);
  console.log(tail(txt, 14).trim());
  const m = txt.match(/https:\/\/[a-z0-9.-]+\.workers\.dev/i);
  if (m) console.log(`\n[worker] live: ${m[0]}`);
  return m ? m[0] : null;
}

function usage() {
  console.log("usage: node scripts/cloudflare.js <r2|site|all|prepare> [--bucket NAME] [--name WORKER] [--r2 URL] [--force] [--lite]");
}

(async () => {
  const argv = process.argv.slice(2);
  const cmd = argv.shift() || "all";
  const opt = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith("--")) continue;
    const k = a.slice(2);
    const v = argv[i + 1];
    if (v !== undefined && !v.startsWith("--")) { opt[k] = v; i++; } else opt[k] = true;
  }
  if (!["r2", "site", "all", "prepare"].includes(cmd)) { usage(); process.exit(1); }
  const lite = !!opt.lite;
  const bucket = opt.bucket || BUCKET_DEFAULT;
  const worker = opt.name || opt.project || (lite ? WORKER_LITE : WORKER_DEFAULT);
  let r2 = typeof opt.r2 === "string" ? opt.r2 : null;

  if (cmd === "prepare") {
    prepareSite(r2 || loadCfg(), lite);
    return;
  }
  if (cmd === "r2" || cmd === "all") {
    const url = await setupR2(bucket);
    fs.mkdirSync(DEPLOY, { recursive: true });
    fs.writeFileSync(CFG, JSON.stringify({ bucket, url }, null, 2));
    await uploadAll(bucket, !!opt.force, lite);
    await checkR2(url);
    r2 = url;
  }
  if (cmd === "site" || cmd === "all") {
    prepareSite(r2 || loadCfg(), lite);
    await deploySite(worker, lite);
  }
})().catch(e => {
  console.error("\nERROR: " + e.message);
  process.exit(1);
});
