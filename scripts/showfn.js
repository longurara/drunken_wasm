// show a lifted function from gen: node showfn.js F_5d8f460 [lines] [startOffsetLines]
const fs = require('fs');
const path = require('path');
const GEN = 'D:/02_Projects/drunken-web/builds/PUKEY_GODDESS_SHOT_TRICK/gen';
const IDX = 'D:/02_Projects/drunken-web/scripts/.fnindex.json';
let idx = null;
if (fs.existsSync(IDX)) { try { idx = JSON.parse(fs.readFileSync(IDX, 'utf8')); } catch (_) { idx = null; } }
if (!idx) {
  idx = {};
  for (const f of fs.readdirSync(GEN)) {
    if (!/^funcs_\d+\.c$/.test(f)) continue;
    const s = fs.readFileSync(path.join(GEN, f), 'latin1');
    const re = /^void (F_[0-9a-f]+)\(CPU\* __restrict c\) \{/gm;
    let m;
    while ((m = re.exec(s))) {
      const line = s.slice(0, m.index).split('\n').length;
      idx[m[1]] = [f, line];
    }
  }
  fs.writeFileSync(IDX, JSON.stringify(idx));
}
const name = process.argv[2];
const lines = +(process.argv[3] || 60);
const start = +(process.argv[4] || 0);
if (!idx[name]) { console.log('not found', name); process.exit(1); }
const [file, line] = idx[name];
const c = fs.readFileSync(path.join(GEN, file), 'latin1').split('\n');
let end = line;
while (end < c.length && !/^void F_|^static /.test(c[end])) end++;
console.log(`// ${file}:${line}..${end} (${end - line + 1} lines) ${name}`);
for (let i = line - 1 + start; i < Math.min(end, line - 1 + start + lines); i++) console.log(c[i].slice(0, 260));
