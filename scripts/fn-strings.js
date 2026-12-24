// list string references inside a lifted function with the label they sit under:
// node fn-strings.js F_58292c0 [file]
const fs = require('fs');
const GEN = 'D:/02_Projects/drunken-web/builds/PUKEY_GODDESS_SHOT_TRICK/gen/';
const IMG = fs.readFileSync('D:/02_Projects/drunken-web/builds/PUKEY_GODDESS_SHOT_TRICK/image.bin');
const BASE = 0x400000;
const name = process.argv[2];
let file = process.argv[3];
if (!file) {
  // find the file that contains the definition
  for (const f of fs.readdirSync(GEN)) {
    if (!/^funcs_\d+\.c$/.test(f)) continue;
    const s = fs.readFileSync(GEN + f, 'latin1');
    if (s.includes('void ' + name + '(CPU* __restrict c) {')) { file = f; break; }
  }
}
if (!file) { console.log('not found', name); process.exit(1); }
const lines = fs.readFileSync(GEN + file, 'latin1').split('\n');
let start = lines.findIndex(l => l.startsWith('void ' + name + '(CPU* __restrict c) {'));
let end = start + 1;
while (end < lines.length && !/^void F_|^static /.test(lines[end])) end++;
function strAt(va) {
  const p = va - BASE;
  if (p < 0 || p + 4 > IMG.length) return '';
  let s = '';
  for (let i = 0; i < 200; i += 2) { const ch = IMG.readUInt16LE(p + i); if (!ch) break; s += (ch >= 32 && ch < 127) ? String.fromCharCode(ch) : '.'; }
  if (/[a-zA-Z]{4}/.test(s)) return s;
  let a = '';
  for (let i = 0; i < 200; i++) { const ch = IMG[p + i]; if (!ch) break; a += (ch >= 32 && ch < 127) ? String.fromCharCode(ch) : '.'; }
  return /[a-zA-Z]{4}/.test(a) ? a : '';
}
console.log(`// ${name} ${file}:${start + 1}..${end} (${end - start} lines)`);
let label = '';
for (let i = start; i < end; i++) {
  const l = lines[i];
  if (/^L_[0-9a-f]+:/.test(l)) label = l.trim();
  const re = /0x([0-9a-f]+)ull/g;
  let m;
  const seen = new Set();
  while ((m = re.exec(l))) {
    const va = parseInt(m[1], 16);
    if (va < 0x7f00000 || va > 0x9000000 || seen.has(va)) continue;
    const s = strAt(va);
    if (s) { console.log(`${i + 1} ${label} 0x${va.toString(16)} ${JSON.stringify(s)}`); seen.add(va); }
  }
}
