const fs = require('fs');
const gen = 'D:/02_Projects/drunken-web/builds/PUKEY_GODDESS_SHOT_TRICK/gen/';
const img = fs.readFileSync('D:/02_Projects/drunken-web/builds/PUKEY_GODDESS_SHOT_TRICK/image.bin');
const rd = (a) => img.readBigUInt64LE(a - 0x400000);
const vts = [0x7951e88, 0x7952028, 0x7952038];
const fns = new Set();
for (const vt of vts) for (let i = 0; i < 48; i++) {
  const q = Number(rd(vt + 8 * i));
  if (q < 0x400000 || q > 0x20000000) break;
  if (q >= 0x4857000 && q <= 0x4861000) fns.add(q.toString(16));
}
const meta = fs.readFileSync(gen + 'meta.c', 'utf8');
const re = /\{(0x[0-9a-f]+)ull,\s*(F_[0-9a-f]+)\}/g; let m; const addrToName = {};
while ((m = re.exec(meta))) addrToName[Number(m[1]).toString(16)] = m[2];
console.log('targets', [...fns].map(a => addrToName[a] || a).join(' '));
const cache = new Map();
for (const a of fns) {
  const fn = addrToName[a]; if (!fn) continue;
  let file = null, s = null;
  for (const f of fs.readdirSync(gen)) {
    if (!/^funcs_.*\.c$/.test(f)) continue;
    if (!cache.has(f)) cache.set(f, fs.readFileSync(gen + f, 'latin1'));
    if (cache.get(f).includes('void ' + fn + '(CPU* __restrict c) {')) { file = f; s = cache.get(f); break; }
  }
  if (!file) continue;
  if (s.includes('PROBE ' + fn)) continue;
  if (!s.includes('void host_log(const char* fmt, ...);')) {
    const inc = '#include "rt.h"'; const ii = s.indexOf(inc);
    if (ii >= 0) s = s.slice(0, ii + inc.length) + '\nvoid host_log(const char* fmt, ...);' + s.slice(ii + inc.length);
  }
  if (!s.includes('unsigned sched_current_id(void);')) {
    const inc = '#include "rt.h"'; const ii = s.indexOf(inc);
    if (ii >= 0) s = s.slice(0, ii + inc.length) + '\nunsigned sched_current_id(void);' + s.slice(ii + inc.length);
  }
  const di = s.indexOf('void ' + fn + '(CPU* __restrict c) {');
  const lab = s.indexOf('\nL_', di);
  const labEnd = s.indexOf('\n', lab + 1);
  s = s.slice(0, labEnd) + '\n    host_log("[APVAL] ' + fn + ' thr=%u r1=%llx r2=%llx", sched_current_id(), (unsigned long long)R(1), (unsigned long long)R(2));' + s.slice(labEnd);
  cache.set(file, s);
  fs.writeFileSync(gen + file, s, 'latin1');
  console.log('probed', fn, file);
}
