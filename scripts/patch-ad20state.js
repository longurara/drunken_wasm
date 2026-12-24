const fs = require('fs');
const p = 'D:/02_Projects/drunken-web/builds/PUKEY_GODDESS_SHOT_TRICK/gen/funcs_0482.c';
let s = fs.readFileSync(p, 'latin1');
const a = 'host_log("[AUDIOPROBE] F_485ad20");';
if (!s.includes('AD20ST')) {
  const ins = '{ static int ac_; if (ac_++ < 4 || (ac_ % 200) == 0) host_log("[AD20ST] #%d b259=%u st68=%u p1d0=%u plat=%llx thr=%u", ac_, (unsigned)LD8(R(1)+0x259), (unsigned)LD32(R(1)+0x68), (unsigned)LD32(R(1)+0x1d0), (unsigned long long)LD64(R(1)+0x250), sched_current_id()); }';
  const i = s.indexOf(a);
  if (i < 0) { console.log('not found'); process.exit(1); }
  s = s.slice(0, i) + ins + '\n    ' + s.slice(i);
  fs.writeFileSync(p, s, 'latin1');
  console.log('patched AD20ST');
} else console.log('already');
