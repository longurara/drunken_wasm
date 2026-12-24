// list direct calls / indirect call lines in a lifted function: node fncalls.js F_name
const fs = require('fs');
const GEN = 'D:/02_Projects/drunken-web/builds/PUKEY_GODDESS_SHOT_TRICK/gen/';
const name = process.argv[2];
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
  console.log(`// ${name} ${f}:${start + 1}..${end}`);
  for (let i = start; i < end; i++) {
    const l = L[i];
    const fn = /(F_[0-9a-f]+)\(c\);/.exec(l);
    const ics = /uint64_t t_ = (LD64\(\(R\(\d\)\+0x[0-9a-f]+ull\)\)|R\(\d\))/.exec(l);
    if (fn || ics) {
      const ret = /ST64\(R\(4\), 0x([0-9a-f]+)ull\)/.exec(l);
      console.log(`${i + 1}: ${fn ? fn[1] : ''} ${ics ? 'IC=' + ics[1] : ''} ${ret ? 'ret=0x' + ret[1] : ''}`);
    }
  }
  break;
}
