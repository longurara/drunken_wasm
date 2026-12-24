// Finds pointers to a target RVA in image.bin and tries to identify the containing MSVC vtable via RTTI.
const fs = require('fs');
const path = require('path');
const imgPath = process.argv[2];
const target = parseInt(process.argv[3], 16);
const buf = fs.readFileSync(imgPath);
const needle = Buffer.alloc(8);
needle.writeBigUInt64LE(BigInt(target));
const hits = [];
let pos = 0;
while ((pos = buf.indexOf(needle, pos)) !== -1) { hits.push(pos); pos += 1; }
console.log('image', imgPath, 'size', buf.length, 'target', target.toString(16), 'hits', hits.length);
function cstr(off) {
  if (off < 0 || off >= buf.length) return null;
  let e = off; while (e < buf.length && e < off + 256 && buf[e] !== 0) e++;
  const s = buf.toString('latin1', off, e);
  return /^[\x20-\x7e]+$/.test(s) ? s : null;
}
for (const h of hits.slice(0, 40)) {
  // find vtable start: walk back over consecutive pointers into image
  let start = h;
  while (start >= 8) {
    const v = buf.readBigUInt64LE(start - 8);
    if (v < 0x1000 || v >= BigInt(buf.length)) break;
    start -= 8;
    if (h - start > 0x800) break;
  }
  const slotIdx = (h - start) / 8;
  let info = '';
  // MSVC RTTI: [vtable-8] = COL ptr (RVA); COL: sig(0) off(4) cd(8) pType(12) pClass(16) pSelf(20) for x64 (32-bit fields)
  const col = start >= 8 ? buf.readBigUInt64LE(start - 8) : 0;
  if (col > 0 && col + 24 <= BigInt(buf.length)) {
    const c = Number(col);
    const sig = buf.readUInt32LE(c);
    if (sig === 1) {
      const pType = buf.readUInt32LE(c + 12);
      const td = cstr(pType + 16);
      const pClass = buf.readUInt32LE(c + 16);
      let cls = null;
      if (pClass + 24 < buf.length) {
        // TypeDescriptor at pClass: sig(0) props(4) pTypeArray(8)? ClassHierarchyDescriptor: sig, attrs, numBase, pBaseArray
        const td2 = buf.readUInt32LE(pClass + 16);
        cls = cstr(td2 + 16) || cstr(td2 + 20);
      }
      info = ` vtable@${start.toString(16)} slot=${slotIdx} col=${c.toString(16)} type=${td} class=${cls}`;
    }
  }
  console.log(`hit@${h.toString(16)}${info}`);
}
// also print candidate class descriptors that reference the COL type descriptors near hits
for (const h of hits.slice(0, 10)) {
  let start = h;
  while (start >= 8) {
    const v = buf.readBigUInt64LE(start - 8);
    if (v < 0x1000 || v >= BigInt(buf.length)) break;
    start -= 8;
  }
  // dump vtable entries
  const count = 0;
  let line = '';
  for (let i = 0; i < 40; i++) {
    const idx = start + i * 8;
    if (idx + 8 > buf.length) break;
    const v = buf.readBigUInt64LE(idx);
    if (v < 0x1000 || v >= BigInt(buf.length)) break;
    line += `${idx.toString(16)}:+${(i * 8).toString(16)}=${v.toString(16)} `;
  }
  console.log('vtable dump', start.toString(16), line);
}
