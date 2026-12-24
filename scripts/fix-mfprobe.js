const fs = require('fs');
const p = 'D:/02_Projects/drunken-web/builds/PUKEY_GODDESS_SHOT_TRICK/gen/funcs_0638.c';
let L = fs.readFileSync(p, 'latin1').split('\n');
for (const key of ['[probe] MF probe F_586f790 enter', '[probe] MF register F_586b6f0 enter']) {
  const i = L.findIndex(l => l.includes(key));
  if (i < 0) continue;
  const line = L[i];
  L.splice(i, 1);
  const j = L.findIndex((l, k) => k >= i && l.includes('uint8_t* const mem_ = MEM;'));
  if (j < 0) { console.log('decl not found for', key); continue; }
  L.splice(j + 1, 0, line.replace(/r0_|R\(/g, (m) => m)); // after declarations so R() locals exist
  console.log('moved', key);
}
fs.writeFileSync(p, L.join('\n'), 'latin1');
