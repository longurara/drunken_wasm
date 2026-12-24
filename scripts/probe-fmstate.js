const fs = require('fs');
const gen = 'D:/02_Projects/drunken-web/builds/PUKEY_GODDESS_SHOT_TRICK/gen/';
// 1) gate existing APVAL probes to 3 calls each
let p482 = fs.readFileSync(gen + 'funcs_0482.c', 'latin1');
p482 = p482.replace(/host_log\("\[APVAL\] (F_[0-9a-f]+) thr=%u", sched_current_id\(\)\);/g, '{ static int pc_; if (pc_++ < 3) host_log("[APVAL] $1 thr=%u", sched_current_id()); }');
fs.writeFileSync(gen + 'funcs_0482.c', p482, 'latin1');
// 2) probe FMixerDevice functions (funcs_0163.c) with counters
const fns = ['F_23c9cb0','F_23c9e70','F_23c9430','F_23c97f0','F_23c9190','F_23ca210','F_23c8200','F_23c8b40','F_23ca1d0','F_23ca1a0','F_23c8c10','F_23c8bd0','F_23c9580'];
let p163 = fs.readFileSync(gen + 'funcs_0163.c', 'latin1');
for (const fn of fns) {
  if (p163.includes('APFM ' + fn)) continue;
  const def = 'void ' + fn + '(CPU* __restrict c) {';
  const di = p163.indexOf(def);
  if (di < 0) { console.log('not found', fn); continue; }
  const lab = p163.indexOf('\nL_', di);
  const labEnd = p163.indexOf('\n', lab + 1);
  p163 = p163.slice(0, labEnd) + '\n    { static int pc_; if (pc_++ < 4) host_log("[APFM] ' + fn + ' thr=%u", sched_current_id()); }' + p163.slice(labEnd);
  console.log('probed', fn);
}
fs.writeFileSync(gen + 'funcs_0163.c', p163, 'latin1');
console.log('gated APVAL:', (p482.match(/pc_/g) || []).length);
