const fs = require('fs');
const p = 'D:/02_Projects/drunken-web/builds/PUKEY_GODDESS_SHOT_TRICK/gen/funcs_0675.c';
let s = fs.readFileSync(p, 'latin1');
const i = s.indexOf('errmsg R8=');
if (i < 0) { console.log('no errmsg probe'); process.exit(1); }
const k = s.indexOf('0xF0000000ull', i);
console.log('range const at', k, 'context:', JSON.stringify(s.slice(k - 45, k + 20)));
if (k > 0 && k - i < 600) {
  s = s.slice(0, k) + '0x200000000ull' + s.slice(k + '0xF0000000ull'.length);
  fs.writeFileSync(p, s, 'latin1');
  console.log('patched range');
} else console.log('already or not found');
