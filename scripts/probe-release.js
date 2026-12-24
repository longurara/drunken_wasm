const fs = require('fs');
const p = 'D:/02_Projects/drunken-web/builds/PUKEY_GODDESS_SHOT_TRICK/gen/funcs_0637.c';
let L = fs.readFileSync(p, 'latin1').split('\n');
let n = 0;
for (let i = 0; i < L.length; i++) {
  if (L[i].includes('0x58358c3ull') && !L[i - 1].includes('F_5834ff0 release ptr')) {
    L.splice(i, 0, '    { uint64_t rp_ = LD64(R(4)+0x58ull); uint64_t vt_ = rp_ ? LD64(rp_) : 0; host_log("[probe] F_5834ff0 release ptr=%llx vt=%llx dtor=%llx ref=%d", (unsigned long long)rp_, (unsigned long long)vt_, (unsigned long long)(vt_ ? LD64(vt_+8ull) : 0), rp_ ? (int)LD32(rp_+8ull) : 0); }');
    n++; i++; break;
  }
}
fs.writeFileSync(p, L.join('\n'), 'latin1');
console.log('inserted', n);
