const fs = require('fs');
const p = 'D:/02_Projects/drunken-web/builds/PUKEY_GODDESS_SHOT_TRICK/gen/funcs_0638.c';
let L = fs.readFileSync(p, 'latin1').split('\n');
const subs = [
  ['0x586f7cdull', 'mf.dll'],
  ['0x586f7deull', 'mfplat.dll'],
  ['0x586f7efull', 'msmpeg2vdec.dll'],
  ['0x586f800ull', 'MSAudDecMFT.dll'],
];
for (const [sub, name] of subs) {
  let done = false;
  for (let i = 0; i < L.length && !done; i++) {
    if (L[i].includes(sub) && L[i].includes('F_171a990(c);')) {
      L.splice(i + 1, 0, `    host_log("[probe] F_171a990(${name}) -> %d", (int)(R(0) & 0xff));`);
      done = true;
    }
  }
  if (!done) console.log('not found', sub);
}
fs.writeFileSync(p, L.join('\n'), 'latin1');
console.log('patched');
