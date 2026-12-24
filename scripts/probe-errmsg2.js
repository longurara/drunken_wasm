const fs = require('fs');
const p = 'D:/02_Projects/drunken-web/builds/PUKEY_GODDESS_SHOT_TRICK/gen/funcs_0675.c';
let s = fs.readFileSync(p, 'latin1');
const oldS = '{ uint64_t q_ = R(8); if (q_ >= 0x10000 && q_ < 0xF0000000ull) {';
const newS = '{ uint64_t q_ = R(8); host_log("[probe] errmsg R8=%llx", (unsigned long long)q_); if (q_ >= 0x10000 && q_ < 0xF0000000ull) {';
if (!s.includes(oldS)) { console.log('not found'); process.exit(1); }
s = s.replace(oldS, newS);
fs.writeFileSync(p, s, 'latin1');
console.log('patched errmsg R8 log');
