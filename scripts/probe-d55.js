const fs = require('fs');
const p = 'D:/02_Projects/drunken-web/builds/PUKEY_GODDESS_SHOT_TRICK/gen/funcs_0680.c';
const L = fs.readFileSync(p, 'latin1').split('\n');
let n = 0;
for (let i = 0; i < L.length; i++) {
  if (L[i].trim() === 'L_5eb2d55:' && !(L[i + 1] || '').includes('L_5eb2d55: T=')) {
    L.splice(i + 1, 0, '    host_log("[probe] L_5eb2d55: T=%llx b1f8=%d R3=%llx b248=%d", (unsigned long long)LD64(R(4)+0x58ull), (int)LD8(LD64(R(4)+0x58ull)+0x1f8ull), (unsigned long long)R(3), (int)LD8(LD64(R(4)+0x58ull)+0x248ull));');
    n++; break;
  }
}
fs.writeFileSync(p, L.join('\n'), 'latin1');
console.log('inserted', n);
