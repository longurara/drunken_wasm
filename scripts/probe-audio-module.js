const fs = require('fs');
const gen = 'D:/02_Projects/drunken-web/builds/PUKEY_GODDESS_SHOT_TRICK/gen/';
function addProbe(file, fn, msg) {
  const p = gen + file;
  let s = fs.readFileSync(p, 'latin1');
  const marker = 'void ' + fn + '(CPU* __restrict c) {';
  const i = s.indexOf(marker);
  if (i < 0) { console.log('fn not found', fn); return; }
  if (s.slice(i, i + 1500).includes('AUDIOPROBE')) { console.log('already', fn); return; }
  const eol = s.indexOf('\n', s.indexOf('\n', i) + 1); // end of signature line (may span)
  // insert right after the 'L_...:' label line
  const lab = s.indexOf('\nL_', i);
  const labEnd = s.indexOf('\n', lab + 1);
  const ins = '\n    host_log("[AUDIOPROBE] ' + msg + '");';
  s = s.slice(0, labEnd) + ins + s.slice(labEnd);
  fs.writeFileSync(p, s, 'latin1');
  console.log('probed', fn);
}
addProbe('funcs_0050.c', 'F_14c8d50', 'reg mod? 14c8d50');
addProbe('funcs_0050.c', 'F_14c8da0', 'reg AudioMixerXAudio2');
addProbe('funcs_0050.c', 'F_14c8e50', 'reg 14c8e50');
addProbe('funcs_0050.c', 'F_14c8ea0', 'reg 14c8ea0');
addProbe('funcs_0050.c', 'F_14c8f90', 'reg AudioMixerWasapi');
addProbe('funcs_0482.c', 'F_4858570', 'CreateModule AudioMixerXAudio2');
addProbe('funcs_0482.c', 'F_485d1c0', 'CreateModule AudioMixerWasapi');
