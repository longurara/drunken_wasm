const fs = require('fs');
const p = 'D:/02_Projects/drunken-web/builds/PUKEY_GODDESS_SHOT_TRICK/gen/funcs_0482.c';
let s = fs.readFileSync(p, 'latin1');
const fns = ['F_485ad20', 'F_485b890', 'F_485ba50', 'F_485f450', 'F_485f5c0', 'F_485fa70', 'F_4860180', 'F_4859f50'];
for (const fn of fns) {
  if (s.includes('PROBE ' + fn)) continue;
  const def = 'void ' + fn + '(CPU* __restrict c) {';
  const di = s.indexOf(def);
  if (di < 0) { console.log('not found', fn); continue; }
  const lab = s.indexOf('\nL_', di);
  const labEnd = s.indexOf('\n', lab + 1);
  s = s.slice(0, labEnd) + '\n    host_log("[AUDIOPROBE] ' + fn + '");' + s.slice(labEnd);
  console.log('probed', fn);
}
fs.writeFileSync(p, s, 'latin1');
// also F_23c8450 + F_23c8920 in funcs_0163.c
const p2 = 'D:/02_Projects/drunken-web/builds/PUKEY_GODDESS_SHOT_TRICK/gen/funcs_0163.c';
let t = fs.readFileSync(p2, 'latin1');
for (const fn of ['F_23c8450', 'F_23c8920']) {
  if (t.includes('PROBE ' + fn)) continue;
  const def = 'void ' + fn + '(CPU* __restrict c) {';
  const di = t.indexOf(def);
  if (di < 0) { console.log('not found', fn); continue; }
  const lab = t.indexOf('\nL_', di);
  const labEnd = t.indexOf('\n', lab + 1);
  t = t.slice(0, labEnd) + '\n    host_log("[AUDIOPROBE] ' + fn + '");' + t.slice(labEnd);
  console.log('probed', fn);
}
fs.writeFileSync(p2, t, 'latin1');
