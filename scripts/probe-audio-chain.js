const fs = require('fs');
const path = require('path');
const gen = 'D:/02_Projects/drunken-web/builds/PUKEY_GODDESS_SHOT_TRICK/gen/';
const targets = [
  ['F_4855f90', 'StartupModule XAudio2?'],
  ['F_4859ed0', 'StartupModule Wasapi?'],
  ['F_48583f0', 'fn 48583f0 (calls StartAudioMixerThread)'],
  ['F_485c620', 'fn 485c620 (calls StartAudioMixerThread)'],
  ['F_484d260', 'fn 484d260 (calls StartAudioMixerThread)'],
  ['F_484d910', 'fn 484d910 (calls RenderThread)'],
  ['F_485970a', 'fn 485970a (calls RenderThread)'],
  ['F_485f500', 'fn 485f500 (calls RenderThread)'],
  ['F_23c9e80', 'FMixerDevice::StartAudioMixerThread'],
  ['F_4c01b10', 'fn 4c01b10 (calls StartAudioMixerThread)'],
  ['F_40d2890', 'fn 40d2890 (calls AudioMixerRenderThread)'],
];
const files = fs.readdirSync(gen).filter(f => /^funcs_.*\.c$/.test(f));
const fileText = new Map();
function getFile(f) { if (!fileText.has(f)) fileText.set(f, fs.readFileSync(gen + f, 'latin1')); return fileText.get(f); }
for (const [fn, msg] of targets) {
  let foundFile = null;
  for (const [f, s] of fileText) if (s.includes('void ' + fn + '(CPU* __restrict c) {')) { foundFile = f; break; }
  if (!foundFile) { for (const f of files) { const s = fs.readFileSync(gen + f, 'latin1'); if (s.includes('void ' + fn + '(CPU* __restrict c) {')) { foundFile = f; fileText.set(f, s); break; } } }
  if (!foundFile) { console.log('not found', fn); continue; }
  let s = getFile(foundFile);
  if (s.includes('PROBE ' + fn)) { console.log('already', fn); continue; }
  if (!s.includes('void host_log(const char* fmt, ...);')) {
    const a = '#include "rt.h"';
    const i = s.indexOf(a);
    if (i >= 0) s = s.slice(0, i + a.length) + '\nvoid host_log(const char* fmt, ...);' + s.slice(i + a.length);
  }
  const def = 'void ' + fn + '(CPU* __restrict c) {';
  const di = s.indexOf(def);
  const lab = s.indexOf('\nL_', di);
  const labEnd = s.indexOf('\n', lab + 1);
  const ins = '\n    host_log("[AUDIOPROBE] ' + fn + ' ' + msg + '");';
  s = s.slice(0, labEnd) + ins + s.slice(labEnd);
  fileText.set(foundFile, s);
  fs.writeFileSync(gen + foundFile, s, 'latin1');
  console.log('probed', fn, 'in', foundFile);
}
