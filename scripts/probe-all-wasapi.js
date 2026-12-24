const fs = require('fs');
const gen = 'D:/02_Projects/drunken-web/builds/PUKEY_GODDESS_SHOT_TRICK/gen/';
const meta = fs.readFileSync(gen + 'meta.c', 'utf8');
const re = /\{(0x[0-9a-f]+)ull,\s*(F_[0-9a-f]+)\}/g; let m; const want = new Set();
while ((m = re.exec(meta))) { const a = Number(m[1]); if (a >= 0x4859000 && a <= 0x4860600) want.add(m[2]); }
let s = fs.readFileSync(gen + 'funcs_0482.c', 'latin1');
const L = s.split('\n');
let out = [], n = 0, cur = null;
// first pass: find which functions already contain any probe marker (skip inserting duplicate heavy logs)
const fnHasProbe = {};
let curFn = null;
for (const line of L) {
  const f = /^void (F_[0-9a-f]+)\(CPU\* __restrict c\) \{/.exec(line);
  if (f) curFn = f[1];
  if (curFn && /APFM|APVAL|AUDIOPROBE|ALLFUN/.test(line)) fnHasProbe[curFn] = true;
}
curFn = null;
for (let i = 0; i < L.length; i++) {
  const line = L[i];
  const f = /^void (F_[0-9a-f]+)\(CPU\* __restrict c\) \{/.exec(line);
  if (f) curFn = f[1];
  out.push(line);
  if (curFn && want.has(curFn) && !fnHasProbe[curFn] && /^L_[0-9a-f]+:\s*$/.test(line)) {
    out.push('    { static int pc_; if (pc_++ < 2) host_log("[ALLFUN] ' + curFn + ' t=%u", sched_current_id()); }');
    n++; fnHasProbe[curFn] = true; curFn = null;
  }
}
fs.writeFileSync(gen + 'funcs_0482.c', out.join('\n'), 'latin1');
console.log('inserted probes into', n, 'functions');
