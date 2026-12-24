const fs = require('fs');
const gen = 'D:/02_Projects/drunken-web/builds/PUKEY_GODDESS_SHOT_TRICK/gen/';
for (const f of ['funcs_0050.c', 'funcs_0482.c']) {
  const p = gen + f;
  let s = fs.readFileSync(p, 'latin1');
  if (s.includes('void host_log(const char* fmt, ...);')) { console.log('already', f); continue; }
  const a = '#include "rt.h"';
  const i = s.indexOf(a);
  if (i < 0) { console.log('no include', f); continue; }
  s = s.slice(0, i + a.length) + '\nvoid host_log(const char* fmt, ...);' + s.slice(i + a.length);
  fs.writeFileSync(p, s, 'latin1');
  console.log('fixed', f);
}
