// scan image.bin for mov r32, 0x7FFFFFFF (B8+rd, with optional REX.B) followed within 64 bytes by bsr/bsf
const fs = require('fs');
const f = process.argv[2];
const d = fs.readFileSync(f);
const BASE = 0x400000;
const REG = ['eax', 'ecx', 'edx', 'ebx', 'esp', 'ebp', 'esi', 'edi'];
for (let i = 0; i + 8 < d.length; i++) {
  let reg = null, len = 0, rex = 0;
  if (d[i] >= 0xb8 && d[i] <= 0xbf && d.readInt32LE(i + 1) === 0x7fffffff) { reg = REG[d[i] - 0xb8]; len = 5; }
  else if (d[i] === 0x41 && d[i + 1] >= 0xb8 && d[i + 1] <= 0xbf && d.readInt32LE(i + 2) === 0x7fffffff) { reg = 'r' + (8 + d[i + 1] - 0xb8) + 'd'; len = 6; }
  if (!reg) continue;
  let found = -1, kind = '';
  for (let k = i + len; k < i + len + 64 && k + 2 < d.length; k++) {
    if (d[k] === 0x0f && d[k + 1] === 0xbd) { found = k - i; kind = 'bsr'; break; }
    if (d[k] === 0x0f && d[k + 1] === 0xbc) { found = k - i; kind = 'bsf'; break; }
  }
  if (found >= 0) console.log('0x' + (BASE + i).toString(16), reg, kind + '+' + found);
}
