// xref helper over the lifted game image: node xref.js <hexva> [<hexva> ...]
// direct rel32 call/jmp/lea refs, qword pointer refs, and the lifted function that contains each ref
const fs = require('fs');
const path = require('path');
const BASE = 0x400000;
const IMG = 'D:/02_Projects/drunken-web/builds/PUKEY_GODDESS_SHOT_TRICK/image.bin';
const META = 'D:/02_Projects/drunken-web/builds/PUKEY_GODDESS_SHOT_TRICK/gen/meta.c';
const d = fs.readFileSync(IMG);

let funcs = null;
function loadMeta() {
  if (funcs) return funcs;
  funcs = [];
  const re = /\{(0x[0-9a-f]+)ull,\s*(F_[0-9a-f]+)\}/g;
  const s = fs.readFileSync(META, 'utf8');
  let m;
  while ((m = re.exec(s))) funcs.push([Number(m[1]), m[2]]);
  funcs.sort((a, b) => a[0] - b[0]);
  return funcs;
}
function fnAt(va) {
  const f = loadMeta();
  let lo = 0, hi = f.length - 1, ans = -1;
  while (lo <= hi) { const mid = (lo + hi) >> 1; if (f[mid][0] <= va) { ans = mid; lo = mid + 1; } else hi = mid - 1; }
  return ans >= 0 ? f[ans][1] + '+0x' + (va - f[ans][0]).toString(16) : '?';
}
function refs(target) {
  const out = { call: [], jmp: [], lea: [], qword: [], dword: [] };
  const lim = d.length - 8;
  for (let p = 0; p < lim; p++) {
    const b = d[p];
    if (b === 0xe8 || b === 0xe9) {
      const rel = d.readInt32LE(p + 1);
      if ((BASE + p + 5 + rel) >>> 0 === target) out[b === 0xe8 ? 'call' : 'jmp'].push(BASE + p);
    }
  }
  for (let p = 0; p < lim; p++) {
    if (d[p] === 0x8d && (d[p + 1] & 0xc7) === 0x05) {
      const rel = d.readInt32LE(p + 2);
      if ((BASE + p + 6 + rel) >>> 0 === target) out.lea.push(BASE + p);
    }
  }
  const pat = Buffer.alloc(8); pat.writeBigUInt64LE(BigInt(target));
  let p = 0, n = 0;
  while ((p = d.indexOf(pat, p)) !== -1) { if (n++ < 20) out.qword.push(BASE + p); p++; }
  const pat4 = Buffer.alloc(4); pat4.writeUInt32LE(target >>> 0);
  p = 0; n = 0;
  while ((p = d.indexOf(pat4, p)) !== -1) { if (n++ < 20) out.dword.push(BASE + p); p++; }
  return out;
}
for (const a of process.argv.slice(2)) {
  const target = Number(a.startsWith('0x') ? a : '0x' + a);
  const r = refs(target);
  console.log('=== 0x' + target.toString(16) + ' (' + fnAt(target) + ')');
  for (const k of ['call', 'jmp', 'lea']) for (const va of r[k]) console.log('  ' + k.padEnd(5), '0x' + va.toString(16), 'in', fnAt(va));
  for (const va of r.qword.slice(0, 10)) console.log('  qword 0x' + va.toString(16), 'in', fnAt(va));
  for (const va of r.dword.slice(0, 10)) console.log('  dword 0x' + va.toString(16), 'in', fnAt(va));
}
