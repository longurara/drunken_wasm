const fs = require('fs');
const gen = 'D:/02_Projects/drunken-web/builds/PUKEY_GODDESS_SHOT_TRICK/gen/';
const img = fs.readFileSync('D:/02_Projects/drunken-web/builds/PUKEY_GODDESS_SHOT_TRICK/image.bin');
function u16(addr) {
  if (addr < 0x400000 || addr >= 0x20000000) return null;
  const o = addr - 0x400000; let s = '';
  for (let i = 0; i < 160; i += 2) { const c = img.readUInt16LE(o + i); if (!c) break; if (c < 32 || c > 126) return null; s += String.fromCharCode(c); }
  return s.length >= 4 ? s : null;
}
const meta = fs.readFileSync(gen + 'meta.c', 'utf8');
const re = /\{(0x[0-9a-f]+)ull,\s*(F_[0-9a-f]+)\}/g; let m; const addr = {};
while ((m = re.exec(meta))) addr[m[2]] = Number(m[1]);
const src = fs.readFileSync(gen + 'funcs_0482.c', 'latin1').split('\n');
let cur = null, curAddr = 0, msgs = [];
function flush() {
  if (cur && curAddr >= 0x4858000 && curAddr <= 0x4862000) {
    console.log('0x' + curAddr.toString(16), cur, msgs.length ? ' :: ' + [...new Set(msgs)].slice(0, 4).join(' | ') : '');
  }
  cur = null; msgs = [];
}
for (const line of src) {
  const f = /^void (F_[0-9a-f]+)\(CPU\* __restrict c\) \{/.exec(line);
  if (f) { flush(); cur = f[1]; curAddr = addr[cur] || 0; continue; }
  if (!cur) continue;
  let mm; const r = /0x(795[0-9a-f]{4})ull/g;
  while ((mm = r.exec(line))) { const s = u16(parseInt(mm[1], 16)); if (s) msgs.push(s); }
  const r2 = /0x(7[0-9a-f]{6})ull/g;
  while ((mm = r2.exec(line))) { const s = u16(parseInt(mm[1], 16)); if (s) msgs.push(s); }
}
flush();
