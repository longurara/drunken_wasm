const fs = require('fs');
const p = 'D:/02_Projects/drunken-web/builds/PUKEY_GODDESS_SHOT_TRICK/gen/funcs_0070.c';
let s = fs.readFileSync(p, 'latin1');
if (!s.includes('void host_log(const char* fmt, ...);')) {
  const a = '#include "rt.h"';
  const i = s.indexOf(a);
  if (i >= 0) { s = s.slice(0, i + a.length) + '\nvoid host_log(const char* fmt, ...);' + s.slice(i + a.length); fs.writeFileSync(p, s, 'latin1'); console.log('fixed funcs_0070.c'); }
  else console.log('include not found');
} else console.log('already');
