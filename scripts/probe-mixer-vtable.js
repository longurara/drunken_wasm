const fs = require('fs');
const gen = 'D:/02_Projects/drunken-web/builds/PUKEY_GODDESS_SHOT_TRICK/gen/';
const fns = ['F_23c9a70','F_23ca030','F_23c8160','F_23c9c50','F_23c81c0','F_23c8db0','F_23c8bd0','F_23c8c10','F_23c8c00','F_23c9580','F_23c8ad0','F_154b750','F_16058c0'];
const files = ['funcs_0163.c','funcs_0070.c','funcs_0031.c'];
for (const f of files) {
  let s = fs.readFileSync(gen + f, 'latin1');
  let changed = false;
  if (!s.includes('unsigned sched_current_id(void);')) {
    const a = '#include "rt.h"';
    const i = s.indexOf(a);
    if (i >= 0) { s = s.slice(0, i + a.length) + '\nunsigned sched_current_id(void);' + s.slice(i + a.length); changed = true; }
  }
  for (const fn of fns) {
    if (!s.includes('void ' + fn + '(CPU* __restrict c) {')) continue;
    if (s.includes('PROBE ' + fn)) continue;
    const di = s.indexOf('void ' + fn + '(CPU* __restrict c) {');
    const lab = s.indexOf('\nL_', di);
    const labEnd = s.indexOf('\n', lab + 1);
    s = s.slice(0, labEnd) + '\n    host_log("[AUDIOPROBE] ' + fn + ' thr=%u", sched_current_id());' + s.slice(labEnd);
    changed = true;
    console.log('probed', fn, 'in', f);
  }
  if (changed) fs.writeFileSync(gen + f, s, 'latin1');
}
