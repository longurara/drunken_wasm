const fs = require('fs');
const p = 'D:/02_Projects/drunken-web/builds/PUKEY_GODDESS_SHOT_TRICK/gen/funcs_0675.c';
let s = fs.readFileSync(p, 'latin1');
if (s.includes('Error msg:')) { console.log('already'); process.exit(0); }
const blk = '\r\n    { uint64_t q_ = R(8); if (q_ >= 0x10000 && q_ < 0xF0000000ull) { char b_[300]; int n_ = 0; for (int k_ = 0; k_ < 140; k_++) { uint16_t ch_ = (uint16_t)LD16(q_ + 2ull * k_); if (!ch_) break; b_[n_++] = (ch_ >= 32 && ch_ < 127) ? (char)ch_ : (char)(ch_ & 0x7f); } b_[n_] = 0; host_log("[probe] Error msg: %s", b_); } }';
const i = s.indexOf('L_5d99484:');
if (i < 0) { console.log('label not found'); process.exit(1); }
const j = i + 'L_5d99484:'.length;
s = s.slice(0, j) + blk + s.slice(j);
fs.writeFileSync(p, s, 'latin1');
console.log('patched error msg probe at', i);
