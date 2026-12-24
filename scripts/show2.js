// print a function: node show2.js F_name [lines]
const fs = require('fs');
const GEN = 'D:/02_Projects/drunken-web/builds/PUKEY_GODDESS_SHOT_TRICK/gen/';
const name = process.argv[2], cnt = +(process.argv[3] || 60);
const sig = 'void ' + name + '(CPU* __restrict c) {';
for (const f of fs.readdirSync(GEN)) {
  if (!/^funcs_\d+\.c$/.test(f)) continue;
  const s = fs.readFileSync(GEN + f, 'latin1');
  const idx = s.indexOf(sig);
  if (idx < 0) continue;
  const L = s.split('\n');
  const start = s.slice(0, idx).split('\n').length - 1;
  let end = start + 1;
  while (end < L.length && !/^void F_|^static /.test(L[end])) end++;
  console.log(`// ${name} ${f}:${start + 1}..${end} (${end - start} lines)`);
  console.log(L.slice(start, Math.min(end, start + cnt)).map(l => l.length > 210 ? l.slice(0, 210) : l).join('\n'));
  break;
}
