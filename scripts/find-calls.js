// find rel32 call/jmp sites in a PE's .text whose target equals an RVA
// usage: node find-calls.js <exe> <target-hex-rva> [max]
const fs = require('fs');
const f = process.argv[2];
const target = Number(process.argv[3]);
const max = Number(process.argv[4] || 40);
const fd = fs.openSync(f, 'r');
const hdr = Buffer.alloc(0x1000);
fs.readSync(fd, hdr, 0, 0x1000, 0);
const pe = hdr.readUInt32LE(0x3c);
const nsec = hdr.readUInt16LE(pe + 6), optsz = hdr.readUInt16LE(pe + 20);
const secs = [];
const secOff = pe + 24 + optsz;
for (let i = 0; i < nsec; i++) {
  const o = secOff + i * 40;
  secs.push({ name: hdr.toString('latin1', o, o + 8).replace(/\0.*$/, ''), vs: hdr.readUInt32LE(o + 8), va: hdr.readUInt32LE(o + 12), rs: hdr.readUInt32LE(o + 16), ro: hdr.readUInt32LE(o + 20) });
}
const t = secs.find(s => s.name === '.text');
const data = Buffer.alloc(t.rs);
fs.readSync(fd, data, 0, t.rs, t.ro);
let found = 0;
for (let i = 0; i + 5 <= data.length; i++) {
  if (data[i] !== 0xE8 && data[i] !== 0xE9) continue;
  const rel = data.readInt32LE(i + 1);
  const rva = (t.va + i + 5 + rel) >>> 0;
  if (rva === target) {
    const here = t.va + i;
    console.log('site 0x' + here.toString(16) + ' op=' + (data[i] === 0xE8 ? 'call' : 'jmp'));
    if (++found >= max) break;
  }
}
console.log('found', found);
