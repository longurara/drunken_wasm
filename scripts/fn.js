// map VAs to lifted function names: node fn.js 0x582d05d 0x5871c44 ...
const fs = require('fs');
const s = fs.readFileSync('D:/02_Projects/drunken-web/builds/PUKEY_GODDESS_SHOT_TRICK/gen/meta.c', 'utf8');
const f = [];
const re = /\{(0x[0-9a-f]+)ull,\s*(F_[0-9a-f]+)\}/g;
let m;
while ((m = re.exec(s))) f.push([Number(m[1]), m[2]]);
f.sort((a, b) => a[0] - b[0]);
for (const a of process.argv.slice(2)) {
  const va = Number(a.startsWith('0x') ? a : '0x' + a);
  let lo = 0, hi = f.length - 1, ans = -1;
  while (lo <= hi) { const mid = (lo + hi) >> 1; if (f[mid][0] <= va) { ans = mid; lo = mid + 1; } else hi = mid - 1; }
  console.log('0x' + va.toString(16), '->', ans >= 0 ? f[ans][1] + '+0x' + (va - f[ans][0]).toString(16) : '?');
}
