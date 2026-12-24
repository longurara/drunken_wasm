// find the largest lifted functions in gen/funcs_*.c
const fs = require('fs');
const path = require('path');
const dir = process.argv[2];
const top = Number(process.argv[3] || 15);
const files = fs.readdirSync(dir).filter(f => /^funcs_\d+\.c$/.test(f));
const rows = [];
for (const f of files) {
  const text = fs.readFileSync(path.join(dir, f), 'latin1');
  // functions start at column 0 with "void F_<hex>(CPU*"
  const re = /^void (F_[0-9a-f]+)\(CPU\* __restrict \w+\)\s*\{/gm;
  let m, prev = null;
  while ((m = re.exec(text)) !== null) {
    if (prev) rows.push({ file: f, name: prev.name, bytes: m.index - prev.index });
    prev = { name: m[1], index: m.index };
  }
  if (prev) rows.push({ file: f, name: prev.name, bytes: text.length - prev.index });
}
rows.sort((a, b) => b.bytes - a.bytes);
for (const r of rows.slice(0, top)) console.log(`${r.file} ${r.name} ${(r.bytes / 1048576).toFixed(2)} MB`);
console.log('total functions', rows.length);
